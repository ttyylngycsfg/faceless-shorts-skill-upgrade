# Quick Start — Faceless Shorts v3 (animated 2D, 130 s+ long videos, 9:16 + 16:9)

Make a narrated, faceless animated video from a topic — script, AI voice, **live karaoke subtitles
that highlight the spoken word as it's said**, animated 2D characters/objects, sound and music — $0, no API keys.

**Long videos (130 s+) are the same animated engine with more chapters** (reference demo:
`examples/long-2d-moon-receding/`, 191.7 s, 39 animated shots). There is no slideshow mode.

---

## 60-second version (render the long demo)

You need: Node 22+, ffmpeg, Chrome/Chromium, Python 3.10+. Setup installs the rest:

```bash
cd faceless-shorts
bash scripts/setup.sh                 # prints "All set" (venv: Kokoro voice, Whisper, edge-tts)
scripts/py scripts/voice_exact.py examples/long-2d-moon-receding --min-seconds 130 --tts edge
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
scripts/py scripts/voice_exact.py <project> --estimate-only --target-seconds 130
scripts/py scripts/voice_exact.py <project> --min-seconds 130 --tts edge   # fails loudly if under 130 s
```

Structure long scripts as chapters (hook → 3–5 chapters of ~20–30 s → payoff → loop ending),
one line = one cut, reveals landing on their spoken word (`Wd('word', line)` in shots).

## Live subtitles (karaoke) — how the sync is exact

`scripts/voice_exact.py` synthesises each sentence in one pass and records a **WordBoundary event
per word from the TTS stream itself**, onset-aligned to the decoded audio, validated word-for-word
against your script (`data/lines.json` records `exact_words: true`; 466/466 words exact in the demo).
`core/captions.js` then highlights the active word yellow as it is spoken (previous words white,
upcoming dimmed) — the text on screen is taken from the spoken words, so it cannot drift from the audio.
(The classic Kokoro+Whisper path still works for Shorts; its timings are Whisper-estimated.)

**Want the original local Kokoro voice (`am_michael`) with the same exact sync?** Use
`scripts/voice_kokoro_exact.py` instead of `voice_exact.py`: the PyTorch Kokoro model's duration
predictor exposes the exact per-phoneme frame counts the audio is generated from (25 ms/frame),
so word times stay exact (`exact_words: true`) with the original voice — no Whisper estimation.
Needs torch + the `kokoro` package + espeak-ng (`pip install torch transformers huggingface_hub
loguru kokoro`; weights ~330 MB download once). Everything else (check → cues → mix → render)
is unchanged.

## Make your own long 2D video (Inside Out)

1. `bash scripts/new_video.sh inside-out my-long-video` (or copy `examples/long-2d-moon-receding/`).
2. Write `script.json` to the word budget (`text` per line; `sources` for facts). Numbers as spoken.
3. `voice_exact.py` → `capture.mjs check` (both aspects) → write `src/shots.js` (hero `K.man`,
   kit components — add new real-world objects to `core/kit.js` in the flat palette, layout with
   `X(f)/Y(f)/U()`, keep action above `capTopFrac()`, cues per shot) → `cues` → `mix.py` → QA sheet
   (`capture.mjs sheet review/all.jpg 2 6` for long films) → render each aspect.
4. Verify: `ffprobe` duration ≥ target in both files, `volumedetect` mean > −50 dB, and mid-word
   frames (`capture.mjs frames`) show the spoken word highlighted yellow.

`script.json` (unchanged format):
```json
{ "title": "…", "speed": 1.0, "lead": 0.45, "outro": 1.2, "gap": 0.35, "music": "bed",
  "edge_voice": "en-US-ChristopherNeural", "voice": "am_michael",
  "sources": ["NASA Science, lunar laser ranging (38 mm/year recession)"],
  "lines": [{ "text": "What happens if the Moon slowly drifts away from Earth?" }] }
```

## Verify before you share

```bash
ffprobe -v error -show_entries stream=codec_type,codec_name,width,height -show_entries format=duration,size -of default=noprint_wrappers=1 <file>.mp4
ffmpeg -v info -i <file>.mp4 -af volumedetect -vn -f null - 2>&1 | grep mean_volume
```

GoFile (when `GOFILE_API_TOKEN` + `GOFILE_FOLDER_ID` are in your environment):

```bash
SRV=$(curl -s https://api.gofile.io/servers | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['servers'][0]['name'])")
curl -F "file=@<file>.mp4" -F "folderId=$GOFILE_FOLDER_ID" -H "Authorization: Bearer $GOFILE_API_TOKEN" \
  "https://$SRV.gofile.io/contents/uploadfile"     # data.downloadPage is your link
```

## Troubleshooting

| Symptom | Fix |
|---|---|
| `TOO SHORT … Add ~N more spoken words` | The guard worked — add lines/chapters, re-run voice. |
| `Chrome not found` | install Google Chrome/Chromium, or set `CHROME=/path/to/chrome` |
| `word "x" not found in line N` | a `Wd()` trigger word isn't in that script line — fix the trigger or the line |
| edge-tts SSL error behind a proxy | honoured automatically via `SSL_CERT_FILE`; else `--tts espeak`/`estimate` (not exact) |
| captions look estimated, not exact | you used Whisper/`estimate.py` timings — re-run `voice_exact.py --tts edge` (or `voice_kokoro_exact.py` for the local Kokoro voice) and check `exact_words: true` |
| `voice_kokoro_exact` import error | install `torch transformers huggingface_hub loguru kokoro` in the venv + `espeak-ng` on PATH (or use `voice_exact.py --tts edge`) |
| 16:9 framing off | your shots used absolute 1080×1920 pixels — switch to `X(f)/Y(f)/U()` + `cam: [X(0.5), Y(0.42)]` |
| long render slow | `FPS=24` (default capture is 30); 3D styles: `SOFTWARE_GL=1` per SKILL.md |
| Windows | run `.sh` in Git Bash; Python via `py -3` |

## What lives where

```
faceless-shorts/
  QUICKSTART.md            this file
  SKILL.md                 full agent instructions (styles, long-form §3b, QA, publishing)
  scripts/                 setup · selftest · selftest_long · voice · voice_exact (karaoke timings)
                           words · estimate · new_video
  styles/<style>/          STYLE.md + style-sheet.png + example/ (Inside Out engine is v3: both aspects + karaoke)
  examples/long-2d-moon-receding/   reference 130 s+ animated project (39 shots, both aspects)
docs/UPGRADE-2.0.md        upgrade history (v3 supersedes the v2 slideshow experiment)
```
