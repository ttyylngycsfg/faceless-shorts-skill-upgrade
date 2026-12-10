# Quick Start — Faceless Shorts (v2, now with 130 s+ long videos)

Make a narrated, faceless vertical video from a topic — script, AI voice,
word-synced captions, animated scenes, music — rendered to MP4. $0, no API keys.

**New in v2:** a long-form renderer for 130-second-and-up videos (the original
six styles are 25–60 s Shorts), a duration/word-budget guard so a "long" video
can never silently come out short, and this guide.

---

## 60-second version (long video, no Chrome, no model download)

You need: `ffmpeg`, Python 3.10+, and internet for the free default voice
(`edge-tts`). No GPU, no Chrome, no API key.

```bash
cd faceless-shorts
pip install pillow edge-tts            # or: sudo apt install ffmpeg python3-pip espeak-ng
python3 scripts/long_video.py examples/long-moon-receding --estimate-only --target-seconds 130
python3 scripts/long_video.py examples/long-moon-receding --min-seconds 130 --tts edge
ffprobe -v error -show_entries format=duration -of csv=p=0 \
  examples/long-moon-receding/renders/the-moon-is-slowly-leaving-us.mp4
```

You get a 1080×1920 MP4 well over 130 s, plus `data/long-report.json`
(exact duration + timeline) and `review/long-sheet.jpg` (contact sheet).

## Full setup (classic Chrome styles + local voice)

The six animated styles (Deep Dive 3D, Night File, Inside Out, Stick Story,
Paper Atlas, Tall Tale 3D) render through headless Chrome with the fully local
Kokoro voice (~340 MB) and Whisper timing (~0.5 GB):

```bash
bash scripts/setup.sh        # prints "All set"  (Node 22+, ffmpeg, Chrome, Python venv)
bash scripts/selftest.sh     # prints "SELFTEST PASSED"  (a few minutes)
bash scripts/new_video.sh deep-dive my-first-short
# edit ~/faceless-shorts/my-first-short/script.json + src/shots.js, then follow SKILL.md §3
```

Install this skill into your agent: put the `faceless-shorts/` folder at
`~/.claude/skills/faceless-shorts/` (or your agent's skills dir), start a new
session, and ask: *"Make a 2-minute long faceless video about black holes"* or
*"Make a Deep Dive 3D short: what happens if you crack your knuckles?"*

## Choose your length (word budget is the whole trick)

Duration is decided by **words**, at ~2.6 spoken words/second including pauses:

| Target length | Words to write | Lines (≈11 words each) |
|---|---|---|
| 30 s classic Short | ~80 | ~8 |
| 60 s Short | ~155 | ~14 |
| **130 s long video** | **~340** | **~31** |
| 150 s (default demo) | ~390 | ~36 |
| 180 s | ~470 | ~43 |

Check any script before rendering (no files written):

```bash
python3 scripts/long_video.py <project> --estimate-only --target-seconds 130
```

`--min-seconds 130` makes the renderer **fail loudly** if the real measured
audio is ever under 130 s, telling you how many words to add. Never
`--allow-short` a video you are calling "long".

## Make your own long video

1. Copy `examples/long-moon-receding/` (or write a fresh `script.json` —
   format below). Write a hook, then chapters: setup → escalation → twist →
   payoff → loop ending. Keep facts sourced in `"sources"`.
2. Estimate, synth-check, render:

```bash
python3 scripts/long_video.py examples/my-video --estimate-only --target-seconds 150
python3 scripts/long_video.py examples/my-video --min-seconds 130 --tts edge   # default backends: kokoro → edge → espeak
```

Useful flags: `--draft` (fast 720×1280 preview) · `--music none` ·
`--voice en-US-ChristopherNeural` (edge) / `--voice af_heart` (Kokoro) ·
`--width/--height/--fps` · `--workers 8` · `--keep-work`.

Per-line segments each carry their own audio and are concatenated, so picture
and voice stay in sync for any length — this is what makes 130 s+ reliable
where a single-pass render drifts.

### `script.json` format (same as the classic styles)

```json
{
  "title": "The Moon Is Slowly Leaving Us",
  "speed": 1.0, "lead": 0.4, "outro": 1.2, "gap": 0.35, "music": "bed",
  "edge_voice": "en-US-ChristopherNeural", "voice": "am_michael",
  "sources": ["NASA Science, lunar laser ranging (38 mm/year recession)"],
  "lines": [
    { "text": "What happens if the Moon slowly drifts away from Earth?",
      "caps": "WHAT IF THE *MOON | DRIFTS *AWAY?" }
  ]
}
```

One line = one CUT (the picture changes per line, voice flows across lines).
`*word` in `caps` is the highlighted caption word; `|` breaks caption lines.

## Verify before you share (30 seconds)

```bash
ffprobe -v error -show_entries stream=codec_type,codec_name,width,height \
  -show_entries format=duration,size -of default=noprint_wrappers=1 <file>.mp4
ffmpeg -v info -i <file>.mp4 -af volumedetect -vn -f null - 2>&1 | grep mean_volume
```

Duration ≥ your target, one video + one audio stream, mean volume well above
−50 dB. Then look at `review/long-sheet.jpg` (or classic `review/all.jpg`).

## Share / upload

A file > ~35 MB: `ffmpeg -i in.mp4 -c:v libx264 -crf 21 -preset slow -c:a aac -b:a 160k -movflags +faststart share.mp4`

GoFile (when `GOFILE_API_TOKEN` + `GOFILE_FOLDER_ID` are in your environment):

```bash
SRV=$(curl -s https://api.gofile.io/servers | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['servers'][0]['name'])")
curl -F "file=@<file>.mp4" -F "folderId=$GOFILE_FOLDER_ID" -H "Authorization: Bearer $GOFILE_API_TOKEN" \
  "https://$SRV.gofile.io/contents/uploadfile"     # data.downloadPage is your link
```

YouTube upload through Zapier is documented in `SKILL.md` §5b (confirm title,
visibility and category with the user first).

## Troubleshooting

| Symptom | Fix |
|---|---|
| `TOO SHORT: … Add ~N more spoken words` | The guard worked. Add lines (see word budget), re-run. |
| `ffmpeg/ffprobe missing` | `brew install ffmpeg` · `sudo apt install ffmpeg` · winget |
| `ModuleNotFoundError: PIL / edge_tts` | `pip install pillow edge-tts` (long renderer) — the classic venv is built by `setup.sh` |
| edge-tts SSL cert error behind a proxy | the renderer honours `SSL_CERT_FILE` automatically; otherwise use `--tts kokoro` (fully local) or `--tts espeak` (offline) |
| No Chrome / slow 3D frames | use the long renderer (`long_video.py`) — no Chrome needed; classic 3D styles can use `SOFTWARE_GL=1` per `SKILL.md` |
| Silent / near-silent output | check the TTS backend picked (`auto` = kokoro → edge → espeak); run the `volumedetect` check above |
| Windows | run the `.sh` scripts in Git Bash; Python: `py -3` |

## What lives where

```
faceless-shorts/
  QUICKSTART.md          this file
  SKILL.md               the full agent instructions (styles, QA, publishing)
  scripts/               setup · selftest · voice · words · estimate · new_video
                         long_video.py (NEW: 130 s+ renderer) · selftest_long.sh
  styles/<style>/        STYLE.md + style-sheet.png + example/ (renders as-is)
  examples/long-moon-receding/   NEW: reference 130 s+ project
docs/UPGRADE-2.0.md      what changed in v2 and why (repo root)
```

Design/animation notes built into the long renderer: vibrant high-contrast
vertical type with platform safe zones kept clear (ui-ux-pro-max), Lucide
icons via better-icons instead of emoji, and deterministic HyperFrames-style
timelines (every frame a pure function of time — no random flicker, no drift).
