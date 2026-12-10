"""Exact word-timed narration with the ORIGINAL Kokoro voice (scripts/voice.py's am_michael
etc.) — same local $0 model, no API — producing data/narration.wav + data/lines.json +
data/words.json with karaoke-grade exact active-word timings. This is the DEFAULT voice
backend for long-form/karaoke work in this skill (the original skill's default voice).

  scripts/py scripts/voice_kokoro_exact.py <project> [--voice am_michael] [--speed 1.0]
  scripts/py scripts/voice_kokoro_exact.py <project> --estimate-only --target-seconds 130
  scripts/py scripts/voice_kokoro_exact.py <project> --min-seconds 130

Why this keeps the accuracy the classic path loses: scripts/voice.py uses kokoro-onnx
`create()`, which returns ONLY the waveform (the per-phoneme durations stay inside the
ONNX graph), so words.py must re-estimate word times with Whisper (~0.1-0.3 s error —
enough to highlight the wrong word). The PyTorch Kokoro model instead runs its duration
predictor in the open: `KModel(..., return_output=True)` returns `pred_dur`, the exact
frame count (25 ms/frame at 24 kHz = 600 samples) of EVERY phoneme token, and the audio
is literally generated from those counts (len(audio) == sum(pred_dur) * 600, verified).
Mapping phonemes back to script words (espeak-ng IPA, spaces are tokens too) therefore
gives each word's spoken start/end by construction — ground truth at 25 ms/frame
resolution (finer than one 24 fps video frame). A per-sentence onset snap (first
audible sample) removes the decoder's leading-pad offset.

Needs (heavier than kokoro-onnx, hence optional in setup.sh): torch (CPU fine),
the `kokoro` package's model module, transformers, huggingface_hub, loguru, espeak-ng.
  pip install torch transformers huggingface_hub loguru + kokoro (or: see SKILL.md §3b)
Weights (config.json + kokoro-v1_0.pth + voices/<id>.pt) download once from
hexgrad/Kokoro-82M into ~/.faceless-shorts/kokoro-torch/ (~330 MB). No spacy/misaki
needed: phonemization is espeak-ng (the same phonemizer family kokoro-onnx uses).

Output header records backend `kokoro:<voice>` and `exact_words: true`.
"""
import argparse, json, os, re, shutil, subprocess, sys, types, wave
from pathlib import Path

WPS = 2.6
SR = 24000
HOME = Path(os.environ.get('FACELESS_HOME', Path.home() / '.faceless-shorts'))
MDIR = HOME / 'kokoro-torch'


def norm(w):
    return re.sub(r'[^a-z0-9]', '', str(w).lower())


def est_line_seconds(text, speed=1.0):
    toks = text.split()
    if not toks:
        return 0.5
    letters = [len(re.sub(r'[^A-Za-z0-9]', '', w)) or 1 for w in toks]
    base = len(toks) / (WPS * (speed or 1.0))
    unit = base / sum(l + 2.5 for l in letters)
    t = 0.0
    for w, l in zip(toks, letters):
        t += (l + 2.5) * unit
        if w.endswith(','):
            t += 0.14
        elif re.search(r'[.?!]["\')]*$', w):
            t += 0.25
    return t


def sentence_groups(lines):
    groups, cur = [], []
    for i, ln in enumerate(lines):
        cur.append(i)
        if re.search(r'[.?!]["\')]*$', ln['text'].strip()) or ln.get('break') or i == len(lines) - 1:
            groups.append(cur); cur = []
    return groups


def espeak_ipa(text, voice='en-us'):
    if not shutil.which('espeak-ng'):
        raise SystemExit('espeak-ng missing: sudo apt install espeak-ng · brew install espeak-ng')
    r = subprocess.run(['espeak-ng', '-q', '--ipa', '-v', voice, text], capture_output=True, text=True)
    if r.returncode != 0:
        raise SystemExit(f'espeak-ng failed on {text!r}: {r.stderr[-300:]}')
    return r.stdout.strip().replace('ɾ', 'T')  # flap -> T, as in kokoro's own pipeline


def load_kmodel():
    """KModel from the kokoro package, tolerating a missing misaki (spacy) install:
    kokoro/__init__ imports the pipeline (which imports misaki) but KModel doesn't use it."""
    try:
        from kokoro.model import KModel
        return KModel
    except ImportError as e:
        missing = (getattr(e, 'name', None) or '').split('.')[0]
        if missing not in ('misaki', 'num2words', 'spacy') and 'misaki' not in str(e):
            raise SystemExit(f'Kokoro (torch) backend not importable ({e}). Install: '
                             'pip install torch transformers huggingface_hub loguru kokoro')
        for name in [n for n in list(sys.modules) if n == 'misaki' or n.startswith('misaki.')]:
            del sys.modules[name]
        for name in ('misaki', 'misaki.en', 'misaki.espeak'):
            sys.modules.setdefault(name, types.ModuleType(name))
        sys.modules['misaki.en'].MToken = object  # annotation-only use in pipeline.py
        try:
            from kokoro.model import KModel
        except ImportError as e2:
            raise SystemExit(f'Kokoro (torch) backend still not importable ({e2}). Install: '
                             'pip install torch transformers huggingface_hub loguru kokoro')
        return KModel


def make_kmodel(KModel, cfg, wts):
    """Construct KModel across kokoro versions. PyPI 0.7.16: KModel(config, model);
    upstream main (hexgrad/kokoro): KModel(repo_id, config, model, ...). Keyword
    arguments work for both — positional (cfg, wts) on the new signature sends the
    .pth path into `config` and json.load() crashes on the binary weights file."""
    import inspect
    params = inspect.signature(KModel.__init__).parameters
    kwargs = {'config': str(cfg), 'model': str(wts)}
    if 'repo_id' in params:
        kwargs['repo_id'] = 'hexgrad/Kokoro-82M'
    return KModel(**kwargs)


def ensure_weights():
    import urllib.request
    MDIR.mkdir(parents=True, exist_ok=True)
    base = 'https://huggingface.co/hexgrad/Kokoro-82M/resolve/main'
    for rel in ('config.json', 'kokoro-v1_0.pth'):
        dst = MDIR / rel
        if dst.exists() and dst.stat().st_size > 1000:
            continue
        print(f'downloading {rel} (once, ~330 MB total)...', flush=True)
        urllib.request.urlretrieve(f'{base}/{rel}', dst)
    return MDIR / 'config.json', MDIR / 'kokoro-v1_0.pth'


def load_voice_pack(voice):
    import urllib.request
    import torch
    (MDIR / 'voices').mkdir(parents=True, exist_ok=True)
    dst = MDIR / 'voices' / f'{voice}.pt'
    if not dst.exists():
        url = f'https://huggingface.co/hexgrad/Kokoro-82M/resolve/main/voices/{voice}.pt'
        print(f'downloading voice pack {voice} (once)...', flush=True)
        urllib.request.urlretrieve(url, dst)
    return torch.load(dst, weights_only=True)


def onset_seconds(samples):
    """Time of the first audible 10 ms block (RMS > 3% of peak) in a float numpy array."""
    import numpy as np
    a = np.abs(samples); block = SR // 100
    peak = a.max() if len(a) else 1.0
    thr = (peak or 1.0) * 0.03
    for i in range(0, len(a) - block, block):
        if float(np.sqrt(np.mean(a[i:i + block] ** 2))) > thr:
            return i / SR
    return 0.0


def synth_sentence(model, pack, words, speed, vocab):
    """words: [script word strings]. Returns (audio float32 np @24k, [(s,e) per word] local seconds).

    Phonemize the whole sentence with espeak; if its word-group count disagrees with the
    script (hyphenation etc.), phonemize word by word — group counts then match by construction.
    """
    import numpy as np
    import torch
    text = ' '.join(words)
    groups = espeak_ipa(text).split()
    if len(groups) != len(words):
        groups = [espeak_ipa(w) for w in words]
    kept_groups = [''.join(c for c in g if c in vocab) for g in groups]
    for w, g in zip(words, kept_groups):
        if not g:
            raise SystemExit(f'no usable phonemes for word {w!r} (espeak: {groups}) — '
                             'write numbers/symbols as spoken words')
    # chunk at word boundaries so phonemes+spaces+2 boundary tokens stay <= 510 (context 512)
    chunks, cur, cur_n = [], [], 0
    for wi, g in enumerate(kept_groups):
        add = len(g) + 1
        if cur and cur_n + add + 2 > 510:
            chunks.append(cur); cur, cur_n = [], 0
        cur.append(wi); cur_n += add
    if cur:
        chunks.append(cur)

    audio_parts, word_times = [], []
    offset = 0.0  # seconds already assembled
    for ci, chunk in enumerate(chunks):
        ps = ' '.join(kept_groups[i] for i in chunk)
        ref = pack[min(len(ps) - 1, pack.shape[0] - 1)].reshape(1, -1)
        out = model(ps, ref, speed, return_output=True)
        audio = np.asarray(out.audio, dtype=np.float32).ravel()
        dur = [int(d) for d in out.pred_dur]
        chars = list(ps)  # includes the space tokens; pad tokens wrap both ends
        if len(dur) != len(chars) + 2:
            raise SystemExit(f'pred_dur/token mismatch: {len(dur)} durations vs {len(chars)} tokens')
        spf = len(audio) / sum(dur)
        if abs(spf - round(spf)) > 0.01 or round(spf) <= 0:
            raise SystemExit(f'unexpected samples/frame {spf} — duration mapping unreliable, aborting')
        spf = int(round(spf)); frame_s = spf / SR
        # walk tokens: pad, [phonemes, space, phonemes, space, ...], pad
        pos = dur[0]  # frames before the first phoneme (generated leading pad)
        local = {}
        ti = 1  # token index into dur (1..len)
        for k, wi in enumerate(chunk):
            g = kept_groups[wi]
            start_f = pos
            for _ in g:
                pos += dur[ti]; ti += 1
            local[wi] = (start_f * frame_s, pos * frame_s)
            if k < len(chunk) - 1:
                pos += dur[ti]; ti += 1  # the space token = inter-word pause
        first_start = local[chunk[0]][0]
        last_end = local[chunk[-1]][1]
        # trim this chunk's generated pads: left at first audible sample (onset <= first phoneme),
        # right at the last word's end (+30 ms tail so the ISTFT smear isn't clipped mid-word)
        onset = onset_seconds(audio)
        cut_l = int(onset * SR)
        cut_r = len(audio) if ci == len(chunks) - 1 else min(len(audio), int((last_end + 0.03) * SR))
        seg = audio[cut_l:cut_r]
        audio_parts.append(seg)
        shift = offset - onset
        for wi in chunk:
            s, e = local[wi]
            word_times.append((wi, s + shift, e + shift))
        offset += len(seg) / SR
    word_times.sort()
    return np.concatenate(audio_parts) if audio_parts else np.zeros(0, dtype=np.float32), \
        [(s, e) for _, s, e in word_times]


def main():
    ap = argparse.ArgumentParser(description='Exact word-timed narration with the original Kokoro voice')
    ap.add_argument('project')
    ap.add_argument('--voice', help='Kokoro voice id (default: script.json "voice" or am_michael)')
    ap.add_argument('--speed', type=float)
    ap.add_argument('--min-seconds', type=float, default=0)
    ap.add_argument('--target-seconds', type=float, default=150)
    ap.add_argument('--estimate-only', action='store_true')
    a = ap.parse_args()

    P = Path(a.project)
    S = json.loads((P / 'script.json').read_text())
    lines = S['lines']
    speed = a.speed or float(S.get('speed', 1.0))
    words_total = sum(len(ln['text'].split()) for ln in lines)
    gap_def = float(S.get('gap', 0.35))
    est = sum(est_line_seconds(ln['text'], speed) + float(ln.get('gap', gap_def)) for ln in lines) \
        + float(S.get('lead', 0.4)) + float(S.get('outro', 1.0))
    need_words = round((a.target_seconds - len(lines) * gap_def - 1.4) * WPS * speed)
    print(f'script: {len(lines)} lines, {words_total} words, estimated {est:.1f} s '
          f'(target {a.target_seconds:.0f} s needs ~{need_words} words)')
    if a.estimate_only:
        print(f'estimate-only: {est:.1f} s -> {"OK" if est >= a.target_seconds else "ADD ~" + str(max(0, need_words - words_total)) + " words"}')
        return 0 if est >= a.min_seconds else 2

    voice = a.voice or S.get('voice', 'am_michael')
    import numpy as np
    import torch  # noqa: F401  (clear import error surface)
    KModel = load_kmodel()
    cfg, wts = ensure_weights()
    pack = load_voice_pack(voice)
    print(f'loading Kokoro model ({voice}, speed {speed})...', flush=True)
    model = make_kmodel(KModel, cfg, wts)
    vocab = model.vocab

    lead = float(S.get('lead', 0.45))
    t = lead
    out_lines, out_words, wav_blobs = [], [], []
    wav_blobs.append(np.zeros(int(lead * SR), dtype=np.float32))
    groups = sentence_groups(lines)
    for gi, g in enumerate(groups):
        script_words = [(w, i) for i in g for w in lines[i]['text'].split() if norm(w)]
        audio, times = synth_sentence(model, pack, [w for w, _ in script_words], speed, vocab)
        dur_s = len(audio) / SR
        per_line = {}
        for (w, li), (s, e) in zip(script_words, times):
            out_words.append({'w': w, 'line': li, 's': round(t + s, 3), 'e': round(t + e, 3)})
            per_line.setdefault(li, []).append((t + s, t + e))
        for i in g:
            ws = per_line.get(i)
            if ws:
                out_lines.append({'i': i, 'text': lines[i]['text'],
                                  'start': round(ws[0][0], 3), 'end': round(ws[-1][1], 3)})
            else:
                out_lines.append({'i': i, 'text': lines[i]['text'], 'start': round(t, 3),
                                  'end': round(t + est_line_seconds(lines[i]['text'], speed), 3)})
        print(f'sentence@{g[0]:<3d} {t:7.2f}-{t + dur_s:7.2f}  {len(script_words)} words ({dur_s:.2f} s)', flush=True)
        wav_blobs.append(audio)
        t += dur_s
        gap = float(lines[g[-1]].get('gap', gap_def))
        if g[-1] == len(lines) - 1:
            gap = float(S.get('outro', 1.0))
        wav_blobs.append(np.zeros(int(gap * SR), dtype=np.float32))
        t += gap
    total = t
    print(f'duration: {total:.2f} s · backend kokoro:{voice} · exact word boundaries: '
          f'{len(groups)}/{len(groups)} sentences (pred_dur, 25 ms/frame)')
    if a.min_seconds and total < a.min_seconds:
        missing = a.min_seconds - total
        raise SystemExit(f'TOO SHORT: {total:.1f} s < {a.min_seconds:.0f} s. Add ~{round(missing * WPS)} spoken words, then re-run.')

    (P / 'data').mkdir(exist_ok=True)
    y = np.concatenate(wav_blobs)
    y = y / (np.abs(y).max() + 1e-9) * 0.9
    with wave.open(str(P / 'data' / 'narration.wav'), 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((y * 32767).astype(np.int16).tobytes())
    out_lines.sort(key=lambda x: x['i'])
    (P / 'data' / 'lines.json').write_text(json.dumps(
        {'duration': round(total, 3), 'voice': f'kokoro:{voice}', 'speed': speed,
         'exact_words': True, 'lines': out_lines}, indent=1))
    (P / 'data' / 'words.json').write_text(json.dumps(out_words, indent=1))
    print(f'data/narration.wav + data/lines.json + data/words.json ({len(out_words)} words, exact=True). '
          'Next: node tools/capture.mjs check (in the project, with CHROME set if needed).')
    return 0


if __name__ == '__main__':
    sys.exit(main())
