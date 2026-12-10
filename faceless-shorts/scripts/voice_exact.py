"""Exact word-timed narration for animated (2D) long videos: script.json -> data/narration.wav
+ data/lines.json + data/words.json, where EVERY word carries the start/end it is actually
spoken at in the audio — so live karaoke subtitles can highlight the active word 100% in sync.

  scripts/py scripts/voice_exact.py <project> [--tts edge|espeak|estimate] [--voice ID]
  scripts/py scripts/voice_exact.py <project> --estimate-only [--target-seconds 130]
  scripts/py scripts/voice_exact.py <project> --min-seconds 130   (fail if measured < 130 s)

How "exact" is achieved (edge backend, default):
  * each sentence is synthesised in ONE pass (intonation flows across lines, like voice.py);
  * the TTS stream returns a WordBoundary event per spoken word with its offset/duration in
    the audio itself — those times are used directly, then onset-aligned: the first word's
    start is snapped to the first audible sample of the decoded sentence wav, removing any
    mp3 priming/encoder delay;
  * the word sequence is validated against the script (normalised); on any mismatch the
    sentence falls back to sequence-alignment inside the sentence (still measured audio),
    and the report says so per sentence instead of silently pretending.
espeak/estimate backends time words proportionally inside measured/estimated line durations
and are reported as NOT exact — use them only for drafts/offline previews.

Prefer the ORIGINAL local Kokoro voice (am_michael) with the same exactness? Use
scripts/voice_kokoro_exact.py: the PyTorch Kokoro duration predictor's per-phoneme frame
counts (pred_dur) give exact word times for the Kokoro voice — no Whisper re-estimation.

Words budget: ~2.6 words/s incl. pauses -> 130 s ~= 340 words, 180 s ~= 470 words.
No API key needed for any backend. Header of data/lines.json records backend + exactness.
"""
import argparse, asyncio, json, os, re, shutil, subprocess, sys, wave
from difflib import SequenceMatcher
from pathlib import Path

WPS = 2.6
SR = 24000


def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(f"command failed: {' '.join(map(str, cmd[:3]))}...\n{r.stderr[-900:]}")
    return r


def ffprobe_dur(path):
    return float(run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)]).stdout.strip())


def norm(w):
    return re.sub(r"[^a-z0-9]", "", str(w).lower())


def est_line_seconds(text, speed=1.0):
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
    groups, cur = [], []
    for i, ln in enumerate(lines):
        cur.append(i)
        if re.search(r'[.?!]["\')]*$', ln["text"].strip()) or ln.get("break") or i == len(lines) - 1:
            groups.append(cur); cur = []
    return groups


def read_wav(path):
    with wave.open(str(path), "rb") as w:
        params, frames = w.getparams(), w.readframes(w.getnframes())
    return params, frames


def onset_seconds(path):
    """Time of the first audible sample block (10 ms RMS above 2% of peak)."""
    _, frames = read_wav(path)
    import array
    a = array.array("h"); a.frombytes(frames)
    if sys.byteorder == "big":
        a.byteswap()
    block = SR // 100
    peak = max((abs(x) for x in a[::37]), default=1) or 1
    thr = peak * 0.03
    for i in range(0, len(a) - block, block):
        seg = a[i:i + block]
        rms = (sum(x * x for x in seg) / block) ** 0.5
        if rms > thr:
            return i / SR
    return 0.0


def align_words(script_words, heard):
    """script_words [(word, line)] · heard [(word, s, e)] -> [(s,e)] per script word (words.py's method)."""
    a = [norm(w) for w, _ in script_words]; b = [norm(h[0]) for h in heard]
    times = [None] * len(a)
    for blk in SequenceMatcher(None, a, b, autojunk=False).get_matching_blocks():
        for k in range(blk.size):
            times[blk.a + k] = (heard[blk.b + k][1], heard[blk.b + k][2])
    return times


def synth_sentence_edge(sentence, voice, work, tag):
    _patch_ssl()
    import edge_tts
    mp3, wav = work / f"{tag}.mp3", work / f"{tag}.wav"
    words = []

    async def speak():
        comm = edge_tts.Communicate(sentence, voice, boundary="WordBoundary")
        with open(mp3, "wb") as f:
            async for msg in comm.stream():
                if msg["type"] == "audio":
                    f.write(msg["data"])
                elif msg["type"] == "WordBoundary" and msg.get("text", "").strip():
                    words.append((msg["text"].strip(), msg["offset"] / 1e7, (msg["offset"] + msg["duration"]) / 1e7))

    asyncio.run(speak())
    run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ac", "1", "-ar", str(SR), str(wav)])
    return wav, words


def _patch_ssl():
    cafile = os.environ.get("SSL_CERT_FILE")
    if cafile and Path(cafile).exists():
        try:
            import ssl
            import edge_tts.communicate as ec
            ec.SSL_CTX = ssl.create_default_context(cafile=cafile)
        except Exception:
            pass


def synth_sentence_espeak(sentence, voice, work, tag):
    if not shutil.which("espeak-ng"):
        raise SystemExit("espeak-ng missing: sudo apt install espeak-ng · brew install espeak-ng")
    wav = work / f"{tag}.wav"
    run(["espeak-ng", "-s", "165", "-v", voice or "en-us", "-w", str(wav), sentence])
    return wav, []


def spread_words(script_words, t0, t1):
    """Proportional word times inside [t0,t1] by word weight (espeak/estimate fallback)."""
    weights = [len(norm(w)) + 2.5 + (2.5 if w.endswith(",") else 4.5 if re.search(r'[.?!]$', w) else 0) for w, _ in script_words]
    tot, c, out = sum(weights) or 1, t0, []
    for wt in weights:
        d = (t1 - t0) * wt / tot
        out.append((c, c + d * 0.92)); c += d
    return out


def main():
    ap = argparse.ArgumentParser(description="Exact word-timed narration (karaoke subtitles source)")
    ap.add_argument("project")
    ap.add_argument("--tts", default="edge", choices=["edge", "espeak", "estimate"])
    ap.add_argument("--voice")
    ap.add_argument("--min-seconds", type=float, default=0)
    ap.add_argument("--target-seconds", type=float, default=150)
    ap.add_argument("--estimate-only", action="store_true")
    a = ap.parse_args()

    if shutil.which("ffmpeg") is None or shutil.which("ffprobe") is None:
        raise SystemExit("ffmpeg/ffprobe missing: brew install ffmpeg · sudo apt install ffmpeg")
    P = Path(a.project)
    S = json.loads((P / "script.json").read_text())
    lines = S["lines"]
    speed = float(S.get("speed", 1.0))
    words_total = sum(len(ln["text"].split()) for ln in lines)
    est = sum(est_line_seconds(ln["text"], speed) + float(ln.get("gap", S.get("gap", 0.35))) for ln in lines) \
        + float(S.get("lead", 0.4)) + float(S.get("outro", 1.0))
    need_words = round((a.target_seconds - len(lines) * float(S.get("gap", 0.35)) - 1.4) * WPS * speed)
    print(f"script: {len(lines)} lines, {words_total} words, estimated {est:.1f} s "
          f"(target {a.target_seconds:.0f} s needs ~{need_words} words)")
    if a.estimate_only:
        print(f"estimate-only: {est:.1f} s -> {'OK' if est >= a.target_seconds else 'ADD ~' + str(max(0, need_words - words_total)) + ' words'}")
        return 0 if est >= a.min_seconds else 2

    voice = a.voice or S.get("edge_voice") or ("en-US-ChristopherNeural" if a.tts == "edge" else None)
    work = P / "work-voice"; work.mkdir(parents=True, exist_ok=True)
    lead = float(S.get("lead", 0.4))
    t = lead
    out_lines, out_words, wav_blobs = [], [], []
    wav_blobs.append(b"\x00" * int(lead * SR) * 2)
    exact_sentences, shots_notes = 0, []
    for gi, g in enumerate(sentence_groups(lines)):
        sentence = " ".join(lines[i]["text"] for i in g)
        script_words = [(w, i) for i in g for w in lines[i]["text"].split() if norm(w)]
        tag = f"sent-{g[0]:03d}"
        if a.tts == "edge":
            wav, heard = synth_sentence_edge(sentence, voice, work, tag)
        elif a.tts == "espeak":
            wav, heard = synth_sentence_espeak(sentence, voice, work, tag)
        else:
            wav = work / f"{tag}.wav"
            run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", "anullsrc=r=24000:cl=mono",
                 "-t", str(round(sum(est_line_seconds(lines[i]["text"], speed) for i in g), 3)), str(wav)])
            heard = []
        dur = ffprobe_dur(wav)
        # word times for this sentence, in sentence-local seconds
        if a.tts == "edge" and heard and [norm(h[0]) for h in heard] == [norm(w) for w, _ in script_words]:
            shift = onset_seconds(wav) - heard[0][1]     # snap first word to the first audible sample
            times = [(s + shift, e + shift) for _, s, e in heard]
            exact_sentences += 1
        elif a.tts == "edge" and heard:
            aligned = align_words(script_words, heard)
            base = onset_seconds(wav)
            times = []
            last = (base, base)
            for k, tt in enumerate(aligned):
                if tt: last = tt; times.append(tt)
                else: times.append(last)
            times = [(max(s, 0.0), max(e, s + 0.03)) for s, e in times]
            shots_notes.append(f"sentence@{g[0]}: boundary/script mismatch, alignment used")
        else:
            times = spread_words(script_words, 0.0, dur)
        # append audio + record global times
        _, frames = read_wav(wav)
        wav_blobs.append(frames)
        per_line = {}
        for (w, li), (s, e) in zip(script_words, times):
            out_words.append({"w": w, "line": li, "s": round(t + s, 3), "e": round(t + e, 3)})
            per_line.setdefault(li, []).append((t + s, t + e))
        for i in g:
            ws = per_line.get(i)
            if ws:
                out_lines.append({"i": i, "text": lines[i]["text"], "start": round(ws[0][0], 3), "end": round(ws[-1][1], 3)})
            else:
                out_lines.append({"i": i, "text": lines[i]["text"], "start": round(t, 3), "end": round(t + est_line_seconds(lines[i]["text"], speed), 3)})
        t += dur
        gap = float(lines[g[-1]].get("gap", S.get("gap", 0.35)))
        if g[-1] == len(lines) - 1:
            gap = float(S.get("outro", 1.0))
        wav_blobs.append(b"\x00" * int(gap * SR) * 2)
        t += gap
    total = t
    exact = (a.tts == "edge" and exact_sentences == len(sentence_groups(lines)))
    backend = f"{a.tts}:{voice}" if voice else a.tts
    print(f"duration: {total:.2f} s · backend {backend} · exact word boundaries: "
          f"{exact_sentences}/{len(sentence_groups(lines))} sentences"
          + ("" if exact else "  (subtitles will be aligned/estimated, not boundary-exact)"))
    for n in shots_notes:
        print("  note:", n)
    if a.min_seconds and total < a.min_seconds:
        missing = a.min_seconds - total
        raise SystemExit(f"TOO SHORT: {total:.1f} s < {a.min_seconds:.0f} s. Add ~{round(missing * WPS)} spoken words, then re-run.")

    (P / "data").mkdir(exist_ok=True)
    with wave.open(str(P / "data" / "narration.wav"), "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        for b in wav_blobs:
            w.writeframes(b)
    out_lines.sort(key=lambda x: x["i"])
    (P / "data" / "lines.json").write_text(json.dumps(
        {"duration": round(total, 3), "voice": backend, "speed": speed, "exact_words": exact, "lines": out_lines}, indent=1))
    (P / "data" / "words.json").write_text(json.dumps(out_words, indent=1))
    print(f"data/narration.wav + data/lines.json + data/words.json ({len(out_words)} words, exact={exact}). "
          f"Next: node tools/capture.mjs check (in the project, with CHROME set if needed).")
    shutil.rmtree(work, ignore_errors=True)
    return 0


if __name__ == "__main__":
    sys.exit(main())
