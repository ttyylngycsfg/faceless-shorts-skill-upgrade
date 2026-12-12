# Quick Start — Faceless Shorts v3 (all six styles, 130 s+ long videos, 9:16 + 16:9)

Make a narrated, faceless animated video from a topic — script, AI voice, **live karaoke subtitles
that highlight the spoken word as it's said**, animated 2D characters/objects, sound and music — $0, no API keys.

**Long videos (130 s+) are the same animated engine with more chapters** (reference demo:
`examples/long-2d-moon-receding/`, 191.7 s, 39 animated shots). There is no slideshow mode.
All six styles are upgraded to v3 the same way — variable stage (9:16 + 16:9), live karaoke
captions in each style's original caption look, classic shorts and 130 s+ long films.

---

## 60-second version (render the long demo)

You need: Node 22+, ffmpeg, Chrome/Chromium, Python 3.10+. Setup installs the rest:

```bash
cd faceless-shorts
bash scripts/setup.sh                 # prints "All set" (venv: Kokoro voices + torch exact-timing backend, Whisper)
scripts/py scripts/voice_kokoro_exact.py examples/long-2d-moon-receding --min-seconds 130
cd examples/long-2d-moon-receding
node tools/capture.mjs check          # must say CHECK OK (both aspects: see below)
node tools/capture.mjs cues && scripts/py tools/mix.py .
FPS=24 node tools/capture.mjs video renders/long-2d-moon-9x16.mp4      # 9:16 1080x1920, full film
VID_W=1920 VID_H=1080 QS='&w=1920&h=1080' FPS=24 node tools/capture.mjs video renders/long-2d-moon-16x9.mp4
```

Aspect is a render-time choice: one `shots.js` renders **9:16 (1080×1920)** and **16:9 (1920×1080)**
when scenes are laid out with the relative helpers (`X()/Y()/U()/capTopFrac()` in `core/lib.js`).
`QS='&w=1920&h=1080'` sets the stage size; `VID_W/VID_H` sizes the capture window.

## Classic Shorts (25–60 s, six styles)

```bash
bash scripts/selftest.sh              # prints "SELFTEST PASSED"
bash scripts/new_video.sh deep-dive my-first-short
# edit ~/faceless-shorts/my-first-short/script.json + src/shots.js, then follow SKILL.md §3
```

The six styles (Deep Dive 3D, Night File 3D, Inside Out, Stick Story, Paper Atlas, Tall Tale 3D)
each render classic shorts and 130 s+ long films at 9:16 and 16:9 from one `shots.js`; see
`SKILL.md`'s style table for what each style makes.

Install this skill into your agent: put `faceless-shorts/` at `~/.claude/skills/faceless-shorts/`,
start a new session, ask: *"Make a 2-minute Inside Out long video about black holes, 16:9"* or
*"Make a Deep Dive 3D short: what happens if you crack your knuckles?"*

## Lengths: budget by words

~2.6 spoken words/second including pauses:

| Target | Words | Lines (≈12 words each) |
|---|---|---|
| 30 s classic Short | ~80 | ~7 |
| 130 s long video | ~340 | ~28 |
| 180 s | ~470 | ~39 |

```bash
scripts/py scripts/voice_kokoro_exact.py <project> --estimate-only --target-seconds 130
scripts/py scripts/voice_kokoro_exact.py <project> --min-seconds 130   # fails loudly if under 130 s
```

Structure long scripts as chapters (hook → 3–5 chapters of ~20–30 s → payoff → loop ending),
one line = one cut, reveals landing on their spoken word (`Wd('word', line)` in shots).

## Live subtitles (karaoke) — how the sync is exact

The default voice is the **original local Kokoro voice (`am_michael`, `scripts/voice.py`'s default)** —
no edge-tts voices. `scripts/voice_kokoro_exact.py` synthesises each sentence in one pass with the
PyTorch Kokoro backend and reads its **duration predictor's exact per-phoneme frame counts**
(`pred_dur`, 25 ms/frame — the audio is generated from them), mapped back to script words and
onset-aligned to the decoded audio (`data/lines.json` records `exact_words: true`; 466/466 words
exact in the demo). `core/captions.js` then highlights the active word as it is spoken, in each style's own caption
look and colour (yellow in Deep Dive/Inside Out/Tall Tale, red in Night File, crimson in Paper
Atlas, gold in Stick Story; previous words plain, upcoming dimmed) — the text on screen is taken from the spoken words, so
it cannot drift from the audio. Needs torch + the `kokoro` package + espeak-ng (installed by
`setup.sh`; weights ~330 MB download once). (The classic Kokoro+Whisper path still works for
Shorts; its timings are Whisper-estimated — don't use it for karaoke-accurate delivery.)

## Make your own long 2D video (Inside Out)

1. `bash scripts/new_video.sh inside-out my-long-video` (or copy `examples/long-2d-moon-receding/`).
2. Write `script.json` to the word budget (`text` per line; `sources` for facts). Numbers as spoken.
3. `voice_kokoro_exact.py` → `capture.mjs check` (both aspects) → write `src/shots.js` (hero `K.man`,
   kit components — add new real-world objects to `core/kit.js` in the flat palette, layout with
   `X(f)/Y(f)/U()`, keep action above `capTopFrac()`, cues per shot) → `cues` → `mix.py` → QA sheet
   (`capture.mjs sheet review/all.jpg 2 6` for long films) → render each aspect.
4. Verify: `ffprobe` duration ≥ target in both files, `volumedetect` mean > −50 dB, and mid-word
   frames (`capture.mjs frames`) show the spoken word highlighted in the style's active-word colour.

`script.json` (unchanged format):
```json
{ "title": "…", "speed": 1.0, "lead": 0.45, "outro": 1.2, "gap": 0.35, "music": "bed",
  "voice": "am_michael",
  "sources": ["NASA Science, lunar laser ranging (38 mm/year recession)"],
  "lines": [{ "text": "What happens if the Moon slowly drifts away from Earth?" }] }
```

## Verify before you share

```bash
ffprobe -v error -show_entries stream=codec_type,codec_name,width,height -show_entries format=duration,size -of default=noprint_wrappers=1 <file>.mp4
ffmpeg -v info -i <file>.mp4 -af volumedetect -vn -f null - 2>&1 | grep mean_volume
```

Sharing via GoFile is **completely optional** — nothing above needs a GoFile account or token, and your
renders are fully usable locally without it. Only if you want a GoFile share link, set
`GOFILE_API_TOKEN` + `GOFILE_FOLDER_ID` in your environment and run the guarded helper:

```bash
bash scripts/upload_gofile.sh <file>.mp4    # prints the share link; skips cleanly (exit 0) when unconfigured
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| `TOO SHORT … Add ~N more spoken words` | The guard worked — add lines/chapters, re-run voice. |
| `Chrome not found` | install Google Chrome/Chromium, or set `CHROME=/path/to/chrome` |
| `word "x" not found in line N` | a `Wd()` trigger word isn't in that script line — fix the trigger or the line |
| `voice_kokoro_exact` cannot find espeak-ng | install it (`sudo apt install espeak-ng` · `brew install espeak-ng`) — it phonemizes for the exact timings |
| captions look estimated, not exact | you used Whisper/`estimate.py` timings — re-run `voice_kokoro_exact.py` (original Kokoro voice, exact `pred_dur` timings) and check `exact_words: true` |
| `voice_kokoro_exact` import error | re-run `bash scripts/setup.sh` (installs torch CPU + transformers + huggingface_hub + loguru + kokoro) and ensure `espeak-ng` is on PATH |
| 16:9 framing off | your shots used absolute 1080×1920 pixels — switch to `X(f)/Y(f)/U()` + `cam: [X(0.5), Y(0.42)]` |
| long render slow | `FPS=24` (default capture is 30); 3D styles: `SOFTWARE_GL=1` per SKILL.md |
| Windows | run `.sh` in Git Bash; Python via `py -3` |

## What lives where

```
faceless-shorts/
  QUICKSTART.md            this file
  SKILL.md                 full agent instructions (styles, long-form §3b, QA, publishing)
  scripts/                 setup · selftest · selftest_long · voice · voice_kokoro_exact (default long voice, exact timings)
                           words · estimate · new_video
  styles/<style>/          STYLE.md + style-sheet.png + example/ (all six engines are v3: both aspects + karaoke)
  examples/long-2d-moon-receding/   reference 130 s+ animated project (39 shots, both aspects)
docs/UPGRADE-2.0.md        upgrade history (v3 supersedes the v2 slideshow experiment)
```
