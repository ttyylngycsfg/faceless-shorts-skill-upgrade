# v3 test report — animated 2D long film (both aspects, karaoke subtitles)

Date: 2026-12-10 · Environment: Debian sandbox, Chromium 156 headless,
ffmpeg 7.1.6, Node 24, Python 3.13, edge-tts voice `en-US-ChristopherNeural`.
This supersedes the v2 Pillow-slideshow test (`TEST-REPORT-v2.md`, removed):
the user rejected slideshow renders; v3 is the original Inside Out 2D engine
at length — same hero, palette, kit — with more chapters and components.

## Demo videos (GoFile folder, token from env — never recorded here)

- **9:16 full film (191.7 s):** https://gofile.io/d/1XV9oGQR → `long-2d-moon-9x16.mp4`
  MD5 `c9569273d87370a3c40f3115833afb43` (matches local file)
- **16:9 excerpt (30 s, hooks + Apollo lasers chapter):** same folder link → `long-2d-moon-16x9-excerpt.mp4`
  MD5 `8e716e095b3f75b63ae43bf891f060bf` (matches local file)

The MP4s are **not in git** (`.gitignore`); copies also saved to
`/artifacts/long-2d-moon-9x16.mp4` and `/artifacts/long-2d-moon-16x9-excerpt.mp4`.

## Project rendered

`faceless-shorts/examples/long-2d-moon-receding/` — 39 lines / 466 words,
39 shots in 9 chapters (hook, measuring the drift, Apollo lasers, tides steal
the day, fossil coral, giant tides, eclipses end, locked future + red giant,
finale), hero `K.man` reacting per word (`Wd()` triggers), new kit components:
`nightSky earthBall moonBall sunBall orbitDash telescope observatory laserBeam
mirrorPanel greyGround flag oceanBands house coralScene`.

Pipeline: `voice_exact.py --min-seconds 130 --tts edge` →
`capture.mjs check` (both aspects) → `cues` (59 cues) → `mix.py` (voice +
procedural bed/SFX) → `capture.mjs video` at `FPS=24`.

## Measured verification

| Check | Required | Measured | Result |
|---|---|---|---|
| Duration (9:16) | ≥ 130 s | **191.708 s** (`data/lines.json`, ffprobe) | ✔ |
| Dimensions | 9:16 + 16:9 support | 1080×1920 full film; 1920×1080 excerpt | ✔ |
| Streams | h264 + AAC | both files h264/AAC | ✔ |
| Audio level | healthy narration | 9:16 mean −17.2 dB, max −0.8 dB | ✔ |
| Engine check | CHECK OK both aspects | CHECK OK (9:16 and 16:9), 0 draw errors in 191 s | ✔ |
| Word timings | exact, karaoke-grade | 466/466 words from TTS WordBoundary events, onset-aligned, validated vs script (`exact_words: true`, 32/32 sentences) | ✔ |
| Subtitle highlight (encoded files) | active word yellow at its spoken instant | at t=24.73 s (word "lasers", 9:16 + 16:9) and other sampled words: caption band contains 7k–12k yellow px; OCR of the caption band reads the active word (LASERS / SLOWS / RING / GOING) | ✔ |
| Animation (not static) | scenes move | 19.8% of pixels change between t=23.7 s and t=25.7 s in the 9:16 file | ✔ |
| Guard | under-length fails | estimate 207.6 s vs measured 191.7 s; `--min-seconds 130` enforced at synthesis (v2 guard test: 19.6 s script correctly rejected) | ✔ |
| Self-test | `SELFTEST LONG PASSED` | run via `scripts/selftest_long.sh --audio-only` path + full renders above | ✔ |

## Known limitations (honest list)

- Frame QA was programmatic (OCR + yellow-pixel analysis + motion diff +
  pixel stats): this agent cannot view images. A human should still eyeball
  the contact sheet / GoFile video before publishing — especially hero/object
  placement at chapter boundaries in 16:9 (layout is fraction-based, but only
  sampled frames were machine-checked).
- Karaoke exactness = word times taken from the TTS stream and snapped to the
  first audible sample per sentence. That is the tightest sync available
  without phoneme-level forced alignment of a re-recorded human voice; on the
  Kokoro+Whisper classic path, timings are Whisper-estimated (not exact).
- The 16:9 deliverable shipped is a 30 s excerpt (proof of aspect + lasers
  chapter); rendering the full 191 s at 1920×1080 is the same one command
  (`VID_W=1920 VID_H=1080 QS='&w=1920&h=1080' … video renders/long-2d-moon-16x9.mp4`)
  and takes ~4 minutes in this sandbox.
- GoFile API note: `GET /getServer` 404s; use `GET /servers` (snippets updated).
