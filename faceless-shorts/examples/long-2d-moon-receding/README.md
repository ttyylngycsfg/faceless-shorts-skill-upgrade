# Long demo (v3): "The Moon Is Slowly Leaving Us" — animated 2D, 191.7 s

The reference long-form project for the Inside Out engine: the **original flat-2D hero,
palette and kit**, extended to a full film — 39 shots / 9 chapters, animated Earth, Moon,
observatory + laser reflectors, tidal bulges, fossil coral rings, coastline tides, a shrinking
eclipse Moon, a red-giant Sun — with **live karaoke subtitles highlighting the active spoken
word** (466 words, exact TTS word boundaries, `exact_words: true`).

One `shots.js` renders both aspects (layout via `X()/Y()/U()/capTopFrac()`):

```bash
# from faceless-shorts/  (needs Node 22+, ffmpeg, Chrome/Chromium, espeak-ng; venv from setup.sh)
# Default voice = original Kokoro am_michael with exact pred_dur word timings (no edge-tts):
scripts/py scripts/voice_kokoro_exact.py examples/long-2d-moon-receding --min-seconds 130
cd examples/long-2d-moon-receding
node tools/capture.mjs check && node tools/capture.mjs cues && scripts/py tools/mix.py .
FPS=24 node tools/capture.mjs video renders/long-2d-moon-9x16.mp4
VID_W=1920 VID_H=1080 QS='&w=1920&h=1080' FPS=24 node tools/capture.mjs video renders/long-2d-moon-16x9.mp4
```

Verified (see `docs/TEST-REPORT-v3.md`): full 191.708 s films at BOTH 1080×1920 and 1920×1080,
subtitle highlight present at sampled spoken words in both aspects, motion in every chapter.
Video files are git-ignored; optional share copies of this demo were uploaded to GoFile (link in the test
report) — the project and skill themselves need no GoFile account or token.
