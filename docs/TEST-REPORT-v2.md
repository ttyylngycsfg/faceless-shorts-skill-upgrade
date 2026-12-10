# v2 test report — long-form renderer + GoFile upload

Date: 2026-12-10 · Environment: Debian sandbox, ffmpeg 7.1.6, Python 3.13,
Pillow 13, edge-tts (voice `en-US-ChristopherNeural`), cairosvg + better-icons
for scene icons. No Chrome present (by design — the long renderer needs none).

## Test video

- **Project:** `faceless-shorts/examples/long-moon-receding/` — *"The Moon Is Slowly Leaving Us"*
  (39 lines, 466 words, original script; sources listed in its `script.json`).
- **Command:**
  `python3 faceless-shorts/scripts/long_video.py faceless-shorts/examples/long-moon-receding --min-seconds 130 --tts edge --workers 4`
- **GoFile:** https://gofile.io/d/1XV9oGQR
  (file id `a8c43457-55c7-41eb-a88c-c58315fc063c`, stored in the folder from
  `GOFILE_FOLDER_ID`; the token itself is never recorded anywhere in this repo)
- **MD5:** `2efa360b1e8c4126f6c0679a1ecc6fca` — identical locally and on GoFile. ✔
- The MP4 is **not** in git (`.gitignore`); a copy was also saved to `/artifacts/the-moon-is-slowly-leaving-us.mp4`.

## Measured verification (ffprobe / volumedetect)

| Check | Required | Measured | Result |
|---|---|---|---|
| Duration | ≥ 130 s | **194.327 s** | ✔ |
| Video stream | h264 vertical | h264, 1080×1920, 24 fps | ✔ |
| Audio stream | AAC narration present | AAC, mean −20.8 dB, max −2.1 dB | ✔ |
| Size | sane for sharing | 24,261,222 bytes (~1.0 Mbit/s) | ✔ |
| Frames at 2 s / 95 s / 185 s | non-blank, changing scenes | all non-blank; palette changes per scene (rose → violet) | ✔ |
| `data/long-report.json` | `min_seconds_met: true` | true (39 lines, 24 scenes, backend `edge`, music `bed`) | ✔ |
| Icons | better-icons Lucide glyphs | 4 distinct icons rasterised for 24 scenes (cairosvg) | ✔ |

Estimate-vs-actual: script estimated 207.5 s, edge voice measured 194.11 s of
timed lines+gaps (194.33 s file) — the estimator is close, and the
`--min-seconds` guard uses the **measured** number, not the estimate.

## Guard test (must fail loudly)

A truncated 4-line copy of the same script (19.59 s measured) rendered with
`--min-seconds 130` exited 1 before encoding anything:

```
TOO SHORT: 19.6 s < 130 s minimum. Add ~287 more spoken words (~26 lines), then re-run.
```

## Self-test

`bash faceless-shorts/scripts/selftest_long.sh --audio-only` → `SELFTEST LONG PASSED`
(estimate ≥130 s check). The full render above exercised the `--draft/--full`
render path end-to-end at 1080×1920.

## Known limitations (honest list)

- Frame QA here was programmatic (extracted frames at 2/95/185 s are non-blank
  with per-scene palettes; contact sheet saved at `review/long-sheet.jpg`).
  The agent in this sandbox cannot view images, so a human should still
  eyeball the contact sheet before publishing — the GoFile link above is the
  fastest way.
- Slides are typographic scenes (headline captions + narration text), not the
  animated 3D shots of the classic styles. That is the deliberate v2 trade:
  long-form reliability and sync at any length, no Chrome/GPU required.
  Chrome styles remain available for ≤60 s pieces, and the long renderer
  writes classic `data/lines.json`/`words.json` so a script can move between
  the two.
- GoFile's API changed: `GET /getServer` now 404s; use `GET /servers` and the
  first listed store (snippets in `QUICKSTART.md`/`SKILL.md` updated).
