"""Long-form faceless video renderer (v2): a 130 s-and-up narrated video from a script.json.

The classic styles in ../styles render through headless Chrome shot by shot, which is
great for 25-60 s Shorts. For longer pieces (130 s - 3 min "long Shorts" / micro
documentaries) this renderer instead:

  1. speaks the script line by line (one CUT = one line, exactly like voice.py),
     measuring every line's real audio duration with ffprobe;
  2. groups lines into scenes of ~10 s (chapter + palette + icon per scene);
  3. draws one full-frame slide per line with Pillow (ui-ux-pro-max tokens:
     vibrant block-based, #E11D48 rose / #2563EB blue on deep navy, white text
     at >= 4.5:1 contrast, platform safe zones kept clear);
  4. animates each slide deterministically (slow zoom + fade, a pure function of
     line index/time -- the HyperFrames rule: no unseeded randomness, no timers);
  5. encodes one segment per line with ITS OWN audio, then concatenates, so the
     picture can never drift from the voice no matter how long the video is;
  6. refuses to render a "long" video that comes out under --min-seconds.

It also writes data/lines.json + data/words.json in the classic format, so the
same script can still be rendered by a Chrome style if you want one.

Usage:
  scripts/py scripts/long_video.py <project> [--min-seconds 130] [--tts auto|edge|kokoro|espeak|estimate]
  scripts/py scripts/long_video.py <project> --estimate-only [--target-seconds 150]
  scripts/py scripts/long_video.py --script mylines.json --out renders/long.mp4 --min-seconds 130

Script format (unchanged from the classic styles): see ../examples/long-moon-receding/script.json
Word budget (incl. gaps, ~2.6 words/s):  60 s ~ 160 words | 130 s ~ 340 words | 180 s ~ 470 words
"""
import argparse, asyncio, hashlib, json, math, os, re, shutil, subprocess, sys, unicodedata
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

VERSION = "2.0.0"
SKILL = Path(__file__).resolve().parent.parent
WPS = 2.6            # speaking rate at speed 1.0 (words/second), incl. natural pauses
FADE = 0.4
SR = 24000

# ui-ux-pro-max design system: "Vibrant & Block-based" for entertainment/social.
# Dark-mode adaptation for video: deep navy ground, rose/blue blocks, white ink.
PALETTES = [
    {"name": "rose-navy",   "top": (15, 23, 42),    "bottom": (127, 29, 45),  "accent": (225, 29, 72),  "accent2": (251, 113, 133)},
    {"name": "blue-navy",   "top": (15, 23, 42),    "bottom": (30, 58, 138),  "accent": (37, 99, 235),  "accent2": (147, 197, 253)},
    {"name": "violet-deep", "top": (23, 18, 43),    "bottom": (76, 29, 149),  "accent": (139, 92, 246),  "accent2": (196, 181, 253)},
    {"name": "teal-deep",   "top": (6, 24, 33),     "bottom": (19, 78, 94),   "accent": (13, 148, 136),  "accent2": (94, 234, 212)},
]
INK = (255, 255, 255)
INK_DIM = (203, 213, 225)   # slate-300 on navy: > 7:1 contrast

# keyword -> lucide icon id (better-icons / Iconify). Fetched as SVG, rasterised if a
# rasteriser is available, otherwise a deterministic Pillow glyph is drawn instead.
ICON_KEYWORDS = [
    (r"\bmoon\b", "lucide:moon-star"), (r"\bsun\b|eclipse|solar", "lucide:sun"),
    (r"\bearth\b|planet|globe", "lucide:globe"), (r"\btide", "lucide:waves"),
    (r"\bday\b|days|time|year|clock", "lucide:clock"), (r"\bbrain\b|mind|memory|sleep|dream", "lucide:brain"),
    (r"\bheart\b|blood", "lucide:heart"), (r"\brocket\b|space|orbit|astronaut", "lucide:rocket"),
    (r"\bzap\b|electric|lightning|energy|power", "lucide:zap"), (r"\beye\b|see|look", "lucide:eye"),
    (r"\bshield\b|safe|protect", "lucide:shield"), (r"\bruler\b|measure|distance|centimet", "lucide:ruler"),
    (r"\bfire\b|burn|flame", "lucide:flame"), (r"\bwater\b|ocean|sea|rain", "lucide:droplets"),
    (r"\btree\b|forest|plant", "lucide:tree-pine"), (r"\bmoney\b|rich|coin", "lucide:coins"),
    (r"\bphone\b|screen", "lucide:smartphone"), (r"\bmuscle\b|strong|strength", "lucide:dumbbell"),
    (r"\bghost\b|haunt|mystery|dark|night|shadow", "lucide:ghost"), (r"\bskull\b|death|die", "lucide:skull"),
    (r"\bkey\b|secret|unlock", "lucide:key"), (r"\bmap\b|journey|travel|voyage", "lucide:map"),
    (r"\bwarning\b|danger|careful", "lucide:triangle-alert"), (r"\bcheck\b|true|fact", "lucide:badge-check"),
    (r"\bthermometer\b|hot|cold|heat|freeze", "lucide:thermometer"), (r"\bmagnet\b|gravity|pull", "lucide:magnet"),
    (r"\bcamera\b|photo|film", "lucide:camera"), (r"\bbook\b|story|history|ancient", "lucide:scroll-text"),
    (r"\bsnow\b|ice|frozen|winter", "lucide:snowflake"), (r"\bvolcano\b|erupt|lava", "lucide:mountain"),
]
DEFAULT_ICON = "lucide:sparkles"


def run(cmd, **kw):
    r = subprocess.run(cmd, capture_output=True, text=True, **kw)
    if r.returncode != 0:
        raise RuntimeError(f"command failed: {' '.join(map(str, cmd[:3]))}...\n{r.stderr[-1200:]}")
    return r


def ffprobe_dur(path):
    out = run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]).stdout
    return float(out.strip())


def est_line_seconds(text, speed=1.0):
    """Estimated spoken seconds for one line (same letter-weight idea as estimate.py)."""
    toks = text.split()
    if not toks:
        return 0.5
    letters = [len(re.sub(r"[^A-Za-z0-9]", "", w)) or 1 for w in toks]
    base = len(toks) / (WPS * (speed or 1.0))
    unit = base / sum(l + 2.5 for l in letters)
    t = 0.0
    for w, l in zip(toks, letters):
        t += (l + 2.5) * unit
        if w.endswith(","):
            t += 0.14
        elif re.search(r'[.?!]["\')]*$', w):
            t += 0.25
    return t


def sentence_groups(lines):
    """Group line indexes into whole sentences (a line ending in .?! closes one) -- voice.py's rule."""
    groups, cur = [], []
    for i, ln in enumerate(lines):
        cur.append(i)
        if re.search(r'[.?!]["\')]*$', ln["text"].strip()) or ln.get("break") or i == len(lines) - 1:
            groups.append(cur); cur = []
    return groups


def grouped_scenes(lines, speed, scene_seconds=10.0):
    """Group lines into scenes of roughly scene_seconds for chapter/palette/icon changes."""
    scenes, cur, t = [], [], 0.0
    for i, ln in enumerate(lines):
        d = est_line_seconds(ln["text"], speed) + float(ln.get("gap", 0.35))
        if cur and t + d > scene_seconds and t >= scene_seconds * 0.6:
            scenes.append(cur); cur, t = [], 0.0
        cur.append(i); t += d
    if cur:
        scenes.append(cur)
    return scenes


def words_needed(target_seconds, speed=1.0, gap_per_line=0.35, words_per_line=11):
    """How many words (and roughly how many lines) a target duration needs."""
    lines = max(1, round(target_seconds / (words_per_line / (WPS * speed) + gap_per_line)))
    talk = target_seconds - lines * gap_per_line - 1.3  # lead + outro
    return {"target_seconds": target_seconds, "approx_words": round(talk * WPS * speed),
            "approx_lines": lines, "words_per_second": WPS * speed}


# ---------------------------------------------------------------- TTS backends
def _edge_patch_ssl():
    """edge-tts hard-codes a certifi bundle; behind a corporate/container proxy whose
    CA is in the system bundle (SSL_CERT_FILE), hand it that bundle instead."""
    cafile = os.environ.get("SSL_CERT_FILE")
    if cafile and Path(cafile).exists():
        try:
            import ssl
            import edge_tts.communicate as ec
            ec.SSL_CTX = ssl.create_default_context(cafile=cafile)
        except Exception:
            pass


async def _edge_speak(sentence, voice, out_mp3):
    import edge_tts
    comm = edge_tts.Communicate(sentence, voice, boundary="WordBoundary")
    words = []  # (word, offset_s, duration_s) in 100 ns ticks from the server
    with open(out_mp3, "wb") as f:
        async for msg in comm.stream():
            if msg["type"] == "audio":
                f.write(msg["data"])
            elif msg["type"] in ("WordBoundary", "SentenceBoundary"):
                if msg.get("text"):
                    words.append({"w": msg["text"].strip(), "s": msg["offset"] / 1e7, "e": (msg["offset"] + msg["duration"]) / 1e7})
    return words


def tts_edge(lines, voice, work):
    _edge_patch_ssl()
    import edge_tts  # noqa: F401  (clear ImportError handled by caller)
    voice = voice or "en-US-ChristopherNeural"
    out = {}
    for g in sentence_groups(lines):
        sentence = " ".join(lines[i]["text"] for i in g)
        mp3 = work / f"sent-{g[0]:03d}.mp3"
        words = asyncio.run(_edge_speak(sentence, voice, mp3))
        wav = work / f"sent-{g[0]:03d}.wav"
        run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ac", "1", "-ar", str(SR), str(wav)])
        if len(g) == 1:
            out[g[0]] = (wav, words)
        else:
            # cut the sentence audio at each line's first word (word-boundary times),
            # falling back to letter-weighted proportions if boundaries are missing.
            cuts = [0.0]
            if words:
                pos = 0
                for i in g[:-1]:
                    pos += len([w for w in lines[i]["text"].split() if re.sub(r"[^a-z0-9]", "", w.lower())])
                    cuts.append(words[min(pos, len(words) - 1)]["s"] if pos < len(words) else None)
            if any(c is None for c in cuts) or not words:
                tot = sum(est_line_seconds(lines[i]["text"]) for i in g)
                acc, cuts = 0.0, [0.0]
                for i in g[:-1]:
                    acc += est_line_seconds(lines[i]["text"]) / tot * ffprobe_dur(wav)
                    cuts.append(acc)
            cuts.append(ffprobe_dur(wav))
            cuts = sorted(set(round(c, 3) for c in cuts))
            for j, i in enumerate(g):
                part = work / f"line-{i:03d}.wav"
                run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-ss", str(cuts[j]), "-to", str(cuts[j + 1]),
                     "-ac", "1", "-ar", str(SR), str(part)])
                ws = [w for w in words if cuts[j] - 0.05 <= w["s"] < cuts[j + 1] + 0.05] if words else []
                out[i] = (part, ws)
    return out, f"edge-tts:{voice}"


def tts_kokoro(lines, voice, work, cfg):
    """Reuse the classic voice.py Kokoro helpers (local, free, ~340 MB model)."""
    import importlib.util
    spec = importlib.util.spec_from_file_location("faceless_voice", SKILL / "scripts" / "voice.py")
    vmod = importlib.util.module_from_spec(spec); spec.loader.exec_module(vmod)
    vmod.ensure_models()
    from kokoro_onnx import Kokoro
    voice = voice or cfg.get("voice", "am_michael")
    speed = float(cfg.get("speed", 1.0))
    k = Kokoro(str(vmod.KDIR / "kokoro-v1.0.onnx"), str(vmod.KDIR / "voices-v1.0.bin"))
    lang = "en-gb" if voice.startswith("b") else "en-us"
    import numpy as np
    from scipy.io import wavfile

    def say(text):
        return vmod.trim(np.asarray(k.create(text, voice=voice, speed=speed, lang=lang)[0], dtype=np.float64))

    out = {}
    for g in sentence_groups(lines):
        x = say(" ".join(lines[i]["text"] for i in g))
        if len(g) == 1:
            parts = [(g[0], x, 0.0)]
        else:
            lens = np.array([len(say(lines[i]["text"])) for i in g], dtype=float)
            pauses = vmod.silences(x)
            cuts = [0.0]
            for c in np.cumsum(lens)[:-1] / lens.sum() * len(x) / SR:
                near = [p for p in pauses if abs((p[0] + p[1]) / 2 - c) < 0.4]
                cuts.append(min(near, key=lambda p: abs((p[0] + p[1]) / 2 - c))[1] if near else c)
            cuts.append(len(x) / SR)
            parts = [(g[j], x[int(cuts[j] * SR):int(cuts[j + 1] * SR)], cuts[j]) for j in range(len(g))]
        for i, arr, off in parts:
            p = work / f"line-{i:03d}.wav"
            wavfile.write(p, SR, (arr / (np.abs(arr).max() + 1e-9) * 0.9 * 32767).astype(np.int16) if len(arr) else arr.astype(np.int16))
            out[i] = (p, [])
    return out, f"kokoro:{voice}"


def tts_espeak(lines, voice, work):
    if not shutil.which("espeak-ng"):
        raise RuntimeError("espeak-ng not found (sudo apt install espeak-ng · brew install espeak-ng)")
    out = {}
    for g in sentence_groups(lines):
        wav = work / f"sent-{g[0]:03d}.wav"
        run(["espeak-ng", "-s", "165", "-v", voice or "en-us", "-w", str(wav), " ".join(lines[i]["text"] for i in g)])
        if len(g) == 1:
            out[g[0]] = (wav, [])
        else:
            tot = sum(est_line_seconds(lines[i]["text"]) for i in g)
            dur = ffprobe_dur(wav); cuts = [0.0]; acc = 0.0
            for i in g[:-1]:
                acc += est_line_seconds(lines[i]["text"]) / tot * dur; cuts.append(acc)
            cuts.append(dur)
            for j, i in enumerate(g):
                part = work / f"line-{i:03d}.wav"
                run(["ffmpeg", "-v", "error", "-y", "-i", str(wav), "-ss", str(cuts[j]), "-to", str(cuts[j + 1]),
                     "-ac", "1", "-ar", str(SR), str(part)])
                out[i] = (part, [])
    return out, f"espeak-ng:{voice or 'en-us'}"


def tts_estimate(lines, cfg, work):
    """No voice at all: silent line wavs timed by estimate (captions-only preview)."""
    out = {}
    for i, ln in enumerate(lines):
        p = work / f"line-{i:03d}.wav"
        run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
             "-t", str(round(est_line_seconds(ln["text"], cfg.get("speed", 1.0)), 3)), str(p)])
        out[i] = (p, [])
    return out, "estimate (silent)"


def pick_backend(name, cfg):
    """Return (fn, label). 'auto' prefers the original local Kokoro when it is ready,
    then edge-tts (free, no key), then offline espeak-ng."""
    if name == "kokoro":
        return (lambda lines, voice, work: tts_kokoro(lines, voice, work, cfg)), name
    if name == "edge":
        return (lambda lines, voice, work: tts_edge(lines, voice, work)), name
    if name == "espeak":
        return (lambda lines, voice, work: tts_espeak(lines, voice, work)), name
    if name == "estimate":
        return (lambda lines, voice, work: tts_estimate(lines, cfg, work)), name
    # auto
    home = Path(os.environ.get("FACELESS_HOME", Path.home() / ".faceless-shorts"))
    kokoro_ready = (home / "kokoro" / "kokoro-v1.0.onnx").exists()
    if kokoro_ready:
        try:
            import kokoro_onnx  # noqa: F401
            return (lambda lines, voice, work: tts_kokoro(lines, voice, work, cfg)), "kokoro"
        except Exception:
            pass
    try:
        import edge_tts  # noqa: F401
        return (lambda lines, voice, work: tts_edge(lines, voice, work)), "edge"
    except Exception:
        pass
    return (lambda lines, voice, work: tts_espeak(lines, voice, work)), "espeak"


# ---------------------------------------------------------------- slides (Pillow)
def find_fonts():
    bold = outline = None
    for pat in ("styles/*/example/fonts/Inter-Black.otf", "styles/*/example/fonts/Inter-ExtraBold.otf"):
        hits = sorted(SKILL.glob(pat))
        if hits:
            bold = str(hits[0]); break
    if not bold:
        for cand in ("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
                     "/Library/Fonts/Arial Bold.ttf", "C:/Windows/Fonts/arialbd.ttf"):
            if Path(cand).exists():
                bold = cand; break
    for cand in ("/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",):
        if Path(cand).exists():
            outline = cand; break
    return bold or outline, outline or bold


def wrap(draw, text, font, max_w):
    words, lines, cur = text.split(), [], ""
    for w in words:
        trial = f"{cur} {w}".strip()
        if draw.textlength(trial, font=font) <= max_w or not cur:
            cur = trial
        else:
            lines.append(cur); cur = w
    if cur:
        lines.append(cur)
    return lines


def scene_icon_id(scene_texts):
    joined = " ".join(scene_texts).lower()
    for pat, icon in ICON_KEYWORDS:
        if re.search(pat, joined):
            return icon
    return DEFAULT_ICON


def rasterise_icon(icon_id, cache_dir, size=256):
    """better-icons SVG -> PNG when possible; returns PNG path or None (Pillow glyph fallback)."""
    cache_dir.mkdir(parents=True, exist_ok=True)
    slug = icon_id.replace(":", "-")
    png = cache_dir / f"{slug}-{size}.png"
    if png.exists() and png.stat().st_size > 100:
        return png
    svg = cache_dir / f"{slug}.svg"
    got = False
    if shutil.which("better-icons"):
        r = subprocess.run(["better-icons", "get", icon_id, "--color", "#FFFFFF", "--size", str(size)],
                           capture_output=True, text=True)
        if r.returncode == 0 and "<svg" in r.stdout:
            svg.write_text(r.stdout); got = True
    if not got:  # fall back to the Iconify API the CLI wraps
        try:
            import urllib.request
            prefix, name = icon_id.split(":", 1)
            url = f"https://api.iconify.design/{prefix}/{name}.svg?color=%23ffffff&width={size}&height={size}"
            svg.write_bytes(urllib.request.urlopen(url, timeout=20).read()); got = True
        except Exception:
            return None
    try:
        import cairosvg
        cairosvg.svg2png(bytestring=svg.read_bytes(), write_to=str(png), output_width=size, output_height=size)
        return png if png.exists() else None
    except Exception:
        pass
    if shutil.which("rsvg-convert"):
        subprocess.run(["rsvg-convert", "-w", str(size), "-h", str(size), "-o", str(png), str(svg)], capture_output=True)
        return png if png.exists() else None
    return None


def draw_glyph(draw, cx, cy, r, kind_seed):
    """Deterministic geometric glyph (icon fallback): rings/star/diamond by seed."""
    mode = kind_seed % 3
    if mode == 0:
        draw.ellipse([cx - r, cy - r, cx + r, cy + r], outline=INK, width=10)
        draw.ellipse([cx - r // 3, cy - r // 3, cx + r // 3, cy + r // 3], fill=INK)
    elif mode == 1:
        pts = []
        for k in range(10):
            ang = math.pi * k / 5 - math.pi / 2
            rad = r if k % 2 == 0 else r * 0.45
            pts.append((cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
        draw.polygon(pts, fill=INK)
    else:
        draw.polygon([(cx, cy - r), (cx + r, cy), (cx, cy + r), (cx - r, cy)], outline=INK, width=10)


def draw_slide(path, line, scene_no, scene_count, frac_start, frac_end, title, W, H, fonts, icon_png, mode_seed):
    from PIL import Image, ImageDraw, ImageFont
    bold_path, reg_path = fonts
    pal = PALETTES[scene_no % len(PALETTES)]
    img = Image.new("RGB", (W, H))
    px = img.load()
    for y in range(H):  # vertical gradient (slides are few; clarity over micro-speed)
        t = y / max(H - 1, 1)
        c = tuple(round(pal["top"][i] + (pal["bottom"][i] - pal["top"][i]) * t) for i in range(3))
        for x in range(0, W, 4):
            for dx in range(4):
                if x + dx < W:
                    px[x + dx, y] = c
    d = ImageDraw.Draw(img, "RGBA")
    s = W / 1080.0
    # vibrant block decoration: offset translucent block + ring, seeded by scene (deterministic)
    d.rectangle([W * 0.62, H * 0.06, W * 1.05, H * 0.30], fill=pal["accent"] + (70,))
    d.ellipse([W * 0.70, H * 0.10, W * 0.96, H * 0.10 + W * 0.26], outline=pal["accent2"] + (160,), width=max(4, int(8 * s)))
    margin = int(72 * s)
    safe_top, safe_bottom = int(150 * s), int(260 * s)   # keep platform UI clear (title-safe)
    usable_h = H - safe_top - safe_bottom
    # chapter pill
    pill_font = ImageFont.truetype(bold_path, int(40 * s))
    pill = f"SCENE {scene_no + 1} / {scene_count}"
    tw = d.textlength(pill, font=pill_font)
    d.rounded_rectangle([margin, safe_top, margin + tw + 48 * s, safe_top + 72 * s], radius=int(36 * s), fill=pal["accent"])
    d.text((margin + 24 * s, safe_top + 14 * s), pill, font=pill_font, fill=INK)
    # icon (right of pill row)
    icon_box = int(150 * s)
    ix, iy = W - margin - icon_box, safe_top - int(20 * s)
    d.ellipse([ix - 18 * s, iy - 18 * s, ix + icon_box + 18 * s, iy + icon_box + 18 * s], fill=(255, 255, 255, 36), outline=(255, 255, 255, 90), width=3)
    if icon_png and Path(icon_png).exists():
        icon = Image.open(icon_png).convert("RGBA").resize((icon_box, icon_box))
        img.paste(icon, (int(ix), int(iy)), icon)
    else:
        draw_glyph(d, ix + icon_box // 2, iy + icon_box // 2, icon_box // 2, mode_seed)
    # title (only on scene 1 so later scenes are not cluttered)
    y = safe_top + int(150 * s)
    if scene_no == 0 and title:
        tf = ImageFont.truetype(bold_path, int(54 * s))
        for ln in wrap(d, title.upper(), tf, W - 2 * margin)[:2]:
            d.text((margin, y), ln, font=tf, fill=pal["accent2"]); y += int(66 * s)
        y += int(18 * s)
    # caption headline: caps split on '|', *word = accent (classic caps format)
    cap_font = ImageFont.truetype(bold_path, int(92 * s))
    cap_text = line.get("caps") or line["text"].upper()
    cap_lines = [ln.strip() for ln in cap_text.split("|") if ln.strip()]
    max_cap_h = int(usable_h * 0.52)
    for ln in cap_lines:
        tokens, cur = ln.split(), []
        x = margin
        for tok in tokens:
            accent = tok.startswith("*")
            word = tok.lstrip("*")
            wf = ImageFont.truetype(bold_path, int(92 * s))
            ww = d.textlength(word + " ", font=wf)
            if x + ww > W - margin and x > margin:
                y += int(112 * s); x = margin
            d.text((x, y), word, font=wf, fill=pal["accent2"] if accent else INK)
            x += ww
        y += int(112 * s)
        if y - safe_top > max_cap_h:
            break
    # narration line underneath, smaller and dimmer (still > 4.5:1 on this ground)
    y += int(26 * s)
    nf = ImageFont.truetype(reg_path, int(46 * s))
    for ln in wrap(d, line["text"], nf, W - 2 * margin)[:4]:
        d.text((margin, y), ln, font=nf, fill=INK_DIM); y += int(60 * s)
    # progress bar at the title-safe bottom edge: a pure function of timeline position
    bar_y = H - safe_bottom + int(60 * s)
    d.rounded_rectangle([margin, bar_y, W - margin, bar_y + int(18 * s)], radius=int(9 * s), fill=(255, 255, 255, 70))
    d.rounded_rectangle([margin, bar_y, margin + (W - 2 * margin) * frac_start, bar_y + int(18 * s)], radius=int(9 * s), fill=pal["accent2"])
    img.save(path, quality=92)


# ---------------------------------------------------------------- segment render
def render_segment(slide, wav, seg_dur, out_mp4, W, H, fps, zoom_in, crf):
    frames = max(1, round(seg_dur * fps))
    if zoom_in:
        z = f"1+0.10*on/{frames}"
    else:
        z = f"1.10-0.10*on/{frames}"
    vf = (f"scale={W*2}:{H*2},zoompan=z='{z}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)'"
          f":d={frames}:s={W}x{H}:fps={fps},setsar=1,"
          f"fade=t=in:st=0:d={FADE},fade=t=out:st={max(seg_dur - FADE, 0):.3f}:d={FADE},format=yuv420p")
    af = f"apad,atrim=0:{seg_dur:.3f},aresample=48000"
    run(["ffmpeg", "-v", "error", "-y", "-i", str(slide), "-i", str(wav),
         "-filter_complex", f"[0:v]{vf}[v];[1:a]{af}[a]", "-map", "[v]", "-map", "[a]",
         "-t", f"{seg_dur:.3f}", "-c:v", "libx264", "-preset", "veryfast", "-crf", str(crf),
         "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(out_mp4)])


def music_bed(total, out_wav):
    """Original procedural pad (sine stack through a lowpass) -- no copyrighted audio."""
    fc = ("[0:a][1:a][2:a][3:a]amix=inputs=4:normalize=0,"
          "lowpass=f=900,volume=0.16,tremolo=f=0.15:d=0.25,"
          f"afade=t=in:st=0:d=2,afade=t=out:st={max(total-3,0):.2f}:d=3,aresample=48000[a]")
    run(["ffmpeg", "-v", "error", "-y",
         "-f", "lavfi", "-i", f"sine=frequency=110:sample_rate=48000",
         "-f", "lavfi", "-i", f"sine=frequency=164.81:sample_rate=48000",
         "-f", "lavfi", "-i", f"sine=frequency=220:sample_rate=48000",
         "-f", "lavfi", "-i", f"sine=frequency=329.63:sample_rate=48000",
         "-filter_complex", fc, "-map", "[a]", "-t", f"{total:.3f}", str(out_wav)])


# ---------------------------------------------------------------- main pipeline
def load_project(project, script_file):
    if script_file:
        cfg = json.loads(Path(script_file).read_text())
        proj = Path(project) if project else Path.cwd()
    else:
        proj = Path(project)
        cfg = json.loads((proj / "script.json").read_text())
    if "lines" not in cfg or not cfg["lines"]:
        raise SystemExit("script has no lines[] -- see examples/long-moon-receding/script.json for the format")
    return proj, cfg


def main():
    ap = argparse.ArgumentParser(description="Long-form (130 s+) faceless video renderer")
    ap.add_argument("project", nargs="?")
    ap.add_argument("--script", help="script.json path (project dir optional then)")
    ap.add_argument("--out", help="output mp4 (default <project>/renders/<name>.mp4)")
    ap.add_argument("--name", help="output name without extension")
    ap.add_argument("--tts", default="auto", choices=["auto", "kokoro", "edge", "espeak", "estimate"])
    ap.add_argument("--voice", help="voice id for the chosen backend")
    ap.add_argument("--width", type=int, default=1080)
    ap.add_argument("--height", type=int, default=1920)
    ap.add_argument("--fps", type=int, default=24)
    ap.add_argument("--draft", action="store_true", help="fast preview: 720x1280, higher crf")
    ap.add_argument("--music", default="bed", choices=["bed", "none"])
    ap.add_argument("--icons", default="auto", choices=["auto", "none"])
    ap.add_argument("--workers", type=int, default=4)
    ap.add_argument("--min-seconds", type=float, default=0, help="fail if the finished video is shorter than this")
    ap.add_argument("--target-seconds", type=float, default=150, help="used by --estimate-only")
    ap.add_argument("--estimate-only", action="store_true", help="print duration/word budget, render nothing")
    ap.add_argument("--allow-short", action="store_true", help="render even if under --min-seconds")
    ap.add_argument("--keep-work", action="store_true", help="keep per-line wavs/slides/segments")
    a = ap.parse_args()

    proj, cfg = load_project(a.project, a.script)
    lines = cfg["lines"]
    speed = float(cfg.get("speed", 1.0))
    words_total = sum(len(ln["text"].split()) for ln in lines)
    est = sum(est_line_seconds(ln["text"], speed) + float(ln.get("gap", cfg.get("gap", 0.35))) for ln in lines) \
        + float(cfg.get("lead", 0.4)) + float(cfg.get("outro", 1.0))
    need = words_needed(a.target_seconds, speed, float(cfg.get("gap", 0.35)))
    print(f"script: {len(lines)} lines, {words_total} words, estimated {est:.1f} s")
    print(f"for {a.target_seconds:.0f} s you need ~{need['approx_words']} words / ~{need['approx_lines']} lines")
    if a.estimate_only:
        ok = est >= a.min_seconds if a.min_seconds else True
        print(f"estimate-only: {est:.1f} s vs target {a.target_seconds:.0f} s -> {'OK' if est >= a.target_seconds else 'ADD ~' + str(max(0, need['approx_words'] - words_total)) + ' words'}")
        return 0 if ok else 2

    if shutil.which("ffmpeg") is None or shutil.which("ffprobe") is None:
        raise SystemExit("ffmpeg/ffprobe missing: brew install ffmpeg · sudo apt install ffmpeg")

    work = proj / "work-long"; work.mkdir(parents=True, exist_ok=True)
    slides_dir, seg_dir, icon_dir = work / "slides", work / "segments", work / "icons"
    for d in (slides_dir, seg_dir, icon_dir):
        d.mkdir(exist_ok=True)

    fn, backend = pick_backend(a.tts, cfg)
    try:
        line_audio, _ = fn(lines, a.voice or cfg.get("edge_voice") or cfg.get("voice"), work)
    except ImportError as e:
        if a.tts == "auto":
            line_audio, _ = tts_espeak(lines, a.voice, work); backend = "espeak"
        else:
            raise SystemExit(f"TTS backend '{a.tts}' unavailable ({e}). Try --tts auto, or pip install edge-tts kokoro-onnx.")
    print(f"voice: {backend}")

    # exact timeline from real audio durations
    lead = float(cfg.get("lead", 0.4)); t = lead
    timeline, words_out = [], []
    for i, ln in enumerate(lines):
        wav, wbounds = line_audio[i]
        dur = ffprobe_dur(wav)
        gap = float(ln.get("gap", cfg.get("gap", 0.35)))
        if i == len(lines) - 1:
            gap = float(cfg.get("outro", 1.0))
        timeline.append({"i": i, "text": ln["text"], "start": round(t, 3), "end": round(t + dur, 3),
                         "wav": f"line-{i:03d}.wav", "gap_after": gap})
        # words.json (classic format): server word times when we have them, else spread by length
        toks = [w for w in ln["text"].split() if re.sub(r"[^a-z0-9]", "", w.lower())]
        offs = []
        if wbounds and len(wbounds) >= len(toks):
            offs = [(wbounds[k]["s"], wbounds[k]["e"]) for k in range(len(toks))]
        else:
            weights = [len(re.sub(r"[^A-Za-z0-9]", "", w)) + 2.5 for w in toks]
            tot, c = sum(weights) or 1, 0.0
            for wt in weights:
                d = dur * wt / tot; offs.append((c, c + d * 0.92)); c += d
        for w, (s, e) in zip(toks, offs):
            words_out.append({"w": w, "line": i, "s": round(t + s, 3), "e": round(t + e, 3)})
        t += dur + gap
    total = t
    print(f"exact duration (lead {lead}s + lines + gaps): {total:.2f} s")
    if a.min_seconds and total < a.min_seconds and not a.allow_short:
        missing = a.min_seconds - total
        raise SystemExit(
            f"TOO SHORT: {total:.1f} s < {a.min_seconds:.0f} s minimum. Add ~{round(missing * WPS)} more spoken "
            f"words (~{round(missing * WPS / 11)} lines), then re-run. (Or pass --allow-short / drop --min-seconds.)")

    W, H, crf = (720, 1280, 28) if a.draft else (a.width, a.height, 21)
    fonts = find_fonts()
    scenes = grouped_scenes(lines, speed)
    scene_of = {}
    for si, grp in enumerate(scenes):
        for i in grp:
            scene_of[i] = si
    icon_cache = {}
    if a.icons == "auto":
        for si, grp in enumerate(scenes):
            icon_id = scene_icon_id([lines[i]["text"] for i in grp])
            icon_cache[si] = rasterise_icon(icon_id, icon_dir)
        used = {v.name for v in icon_cache.values() if v}
        print(f"icons: {len(used)} better-icons glyph(s) rasterised for {len(scenes)} scenes"
              if used else "icons: no rasteriser available -- using drawn glyphs (install cairosvg or better-icons)")

    name = a.name or re.sub(r"[^a-z0-9]+", "-", (cfg.get("title") or proj.name or "long-video").lower()).strip("-") or "long-video"
    out_mp4 = Path(a.out) if a.out else proj / "renders" / f"{name}.mp4"
    out_mp4.parent.mkdir(parents=True, exist_ok=True)
    title = cfg.get("title", "")

    def build_line(i):
        tl = timeline[i]
        slide = slides_dir / f"line-{i:03d}.png"
        draw_slide(slide, lines[i], scene_of[i], len(scenes), tl["start"] / total, tl["end"] / total,
                   title, W, H, fonts, icon_cache.get(scene_of[i]), i)
        seg_dur = (tl["end"] - tl["start"]) + tl["gap_after"]
        if i == 0:
            seg_dur += lead  # opening hold before the first word
        seg = seg_dir / f"seg-{i:03d}.mp4"
        render_segment(slide, line_audio[i][0], seg_dur, seg, W, H, a.fps, zoom_in=(i % 2 == 0), crf=crf)
        return seg

    with ThreadPoolExecutor(max_workers=max(1, a.workers)) as ex:
        segs = list(ex.map(build_line, range(len(lines))))
    print(f"rendered {len(segs)} line segments ({len(scenes)} scenes)")

    concat_list = work / "concat.txt"
    concat_list.write_text("".join(f"file '{s.resolve()}'\n" for s in segs))
    if a.music == "bed":
        joined = work / "joined.mp4"
        run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list),
             "-c", "copy", str(joined)])
        bed = work / "music-bed.wav"
        music_bed(total, bed)
        run(["ffmpeg", "-v", "error", "-y", "-i", str(joined), "-i", str(bed), "-filter_complex",
             "[0:a]volume=1.0[vox];[1:a]volume=0.35[mus];[vox][mus]amix=inputs=2:duration=first:normalize=0[a]",
             "-map", "0:v", "-map", "[a]", "-c:v", "copy", "-c:a", "aac", "-b:a", "160k",
             "-movflags", "+faststart", "-shortest", str(out_mp4)])
    else:
        run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(concat_list),
             "-c", "copy", str(out_mp4)])

    real_dur = ffprobe_dur(out_mp4)
    # classic-format timing files + report (also lets a Chrome style render this script)
    (proj / "data").mkdir(exist_ok=True)
    (proj / "data" / "lines.json").write_text(json.dumps(
        {"duration": round(real_dur, 3), "backend": backend,
         "lines": [{"i": tl["i"], "text": tl["text"], "start": tl["start"], "end": tl["end"]} for tl in timeline]}, indent=1))
    (proj / "data" / "words.json").write_text(json.dumps(words_out, indent=1))
    report = {"tool": f"long_video.py {VERSION}", "title": title, "backend": backend,
              "duration_seconds": round(real_dur, 3), "min_seconds_met": (real_dur >= a.min_seconds if a.min_seconds else None),
              "lines": len(lines), "words": words_total, "scenes": len(scenes),
              "width": W, "height": H, "fps": a.fps, "music": a.music,
              "output": str(out_mp4), "timeline": timeline}
    (proj / "data" / "long-report.json").write_text(json.dumps(report, indent=1))
    # contact sheet for QA (look at it before delivering -- classic rule)
    review = proj / "review"; review.mkdir(exist_ok=True)
    step = max(5, int(real_dur // 8))
    run(["ffmpeg", "-v", "error", "-y", "-i", str(out_mp4), "-vf", f"fps=1/{step},scale=270:480,tile=4x2",
         "-frames:v", "1", str(review / "long-sheet.jpg")])
    print(f"DONE {out_mp4}  {real_dur:.2f} s  {W}x{H}@{a.fps}  backend={backend}  music={a.music}")
    print(f"report: {proj / 'data' / 'long-report.json'}   contact sheet: {review / 'long-sheet.jpg'}")
    if not a.keep_work:
        shutil.rmtree(work, ignore_errors=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
