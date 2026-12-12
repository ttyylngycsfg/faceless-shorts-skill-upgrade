# v3 test report — animated 2D long film (both aspects, karaoke subtitles)

Date: 2026-12-10 · Environment: Debian sandbox, Chromium 156 headless,
ffmpeg 7.1.6, Node 24, Python 3.13, edge-tts voice `en-US-ChristopherNeural`.
This supersedes the v2 Pillow-slideshow test (`TEST-REPORT-v2.md`, removed):
the user rejected slideshow renders; v3 is the original Inside Out 2D engine
at length — same hero, palette, kit — with more chapters and components.

## Demo videos (optional GoFile share copies, token from env — never recorded here;
the skill/repo itself does not require GoFile in any way)

- **9:16 full film (191.7 s):** https://gofile.io/d/1XV9oGQR → `long-2d-moon-9x16.mp4`
  MD5 `c9569273d87370a3c40f3115833afb43` (matches local file)
- **16:9 full film (191.7 s):** same folder link → `long-2d-moon-16x9.mp4`
  MD5 `0c45514c4bf4bbb2f3aec9865ae6625d` (matches local file)
- **16:9 excerpt (30 s, hooks + Apollo lasers chapter):** same folder → `long-2d-moon-16x9-excerpt.mp4`
  MD5 `8e716e095b3f75b63ae43bf891f060bf` (earlier aspect-proof render, kept for reference)

The MP4s are **not in git** (`.gitignore`); copies also saved to
`/artifacts/long-2d-moon-9x16.mp4`, `/artifacts/long-2d-moon-16x9.mp4` and
`/artifacts/long-2d-moon-16x9-excerpt.mp4`.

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
| Duration (both aspects) | ≥ 130 s | **191.708 s** in 9:16 **and** 16:9 (`data/lines.json`, ffprobe on both files) | ✔ |
| Dimensions | 9:16 + 16:9 support | 1080×1920 full film; 1920×1080 **full** film (same 39 shots, one `shots.js`) | ✔ |
| Streams | h264 + AAC | both files h264/AAC | ✔ |
| Audio level | healthy narration | both full films mean −17.2 dB, max −0.8 dB | ✔ |
| Engine check | CHECK OK both aspects | CHECK OK (9:16 and 16:9), 0 draw errors in 191 s | ✔ |
| Word timings | exact, karaoke-grade | 466/466 words from TTS WordBoundary events, onset-aligned, validated vs script (`exact_words: true`, 32/32 sentences) | ✔ |
| Subtitle highlight (encoded files) | active word yellow at its spoken instant | sampled at 5 word instants spread over the film (lasers 24.73 s, slows 50.40 s, count 69.86 s, ring 122.53 s, going 189.49 s): yellow highlight pixels present in the caption band in **both** full files (3.8k–12k px depending on word length/aspect); OCR of the caption band reads the active word where scene graphics don't overlap the crop (LASERS / RING / GOING / COUNT…) | ✔ |
| Animation (not static) | scenes move | 19.8% of pixels change in 2 s in the 9:16 file (t=23.7→25.7 s); 25.9% in the 16:9 file (t=100→102 s) | ✔ |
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
- Aspect is a render-time choice, not a different edit: the full 191.7 s 16:9
  film is rendered from the same `shots.js` with
  `VID_W=1920 VID_H=1080 QS='&w=1920&h=1080' … video renders/long-2d-moon-16x9.mp4`
  (~4 min in this sandbox at FPS=24). Any length the 9:16 cut can be, the
  16:9 cut can be too — the earlier 30 s excerpt was only an aspect proof.
- Object library: ~136 drawable components ship across the six styles;
  new topics reuse them and add missing objects per-video in the same
  style (`docs/COMPONENT-INVENTORY.md`).
- GoFile API note: `GET /getServer` 404s; use `GET /servers`. Uploads go through the
  optional guarded helper `scripts/upload_gofile.sh` (clean skip when the env vars are unset).

## Addendum (2026-12-10) — original Kokoro voice with exact timings

Question: can the ORIGINAL repo voice (`am_michael`, local Kokoro) keep the
karaoke active-word accuracy, instead of the edge-tts voice used above?

Answer: yes — via the model's own duration predictor, not Whisper.
`scripts/voice.py` (kokoro-onnx `create()`) returns only the waveform, so its
`words.py` timings are Whisper estimates (~0.1-0.3 s error). The PyTorch
`KModel(..., return_output=True)` returns `pred_dur`: the exact frame count
(600 samples = 25 ms at 24 kHz) of every phoneme token, and the audio is
generated from those counts. New `scripts/voice_kokoro_exact.py` maps them
back to words (espeak-ng IPA; spaces are tokens too) and onset-snaps each
sentence, writing the same `exact_words: true` outputs.

Measured:
- Empirical identity: `len(audio) == sum(pred_dur) * 600` exactly on test
  sentences (89400 == 149*600; 139800 == 233*600).
- Full demo script synthesized with `am_michael`: **190.04 s**, 466/466 words
  exact (32/32 sentences), `--min-seconds 130` passed.
- Cross-backend corroboration: within-line word-start agreement vs the
  edge-tts timings — median diff 0.125 s (different pacing/prosody per
  voice; each is exact for its own audio).
- `capture.mjs check` CHECK OK; at Kokoro word instants (lasers 23.59 s,
  slows 48.93 s, ring 123.25 s, going 188.29 s) the correct word is
  highlighted in the rendered frames (yellow-pixel + OCR), and in the
  encoded film (t=23.59 s: 12142 yellow px, OCR "BOUNCE LASERS OFF").
- Full 9:16 Kokoro-voice film uploaded to the same GoFile folder:
  `long-2d-moon-9x16-kokoro.mp4`, 190.040 s, 1080x1920, mean -18.6 dB,
  MD5 `98b2e28cf6a6b4d5bc2c791c69a6282e` (matches local; copy in
  `/artifacts/`). The shipped edge-voice films above are unchanged.

Caveat: 25 ms/frame is the resolution of the ground truth itself (finer
than one 24 fps video frame). Needs torch + kokoro + espeak-ng (optional
in setup.sh; heavier than kokoro-onnx, weights ~330 MB once).

## Addendum 2 (2026-12-10) — Kokoro is now THE default voice; edge backend removed

At the maintainer's direction, the original skill's default voice (local
Kokoro `am_michael`) is now the upgraded skill's default voice everywhere,
keeping 100% active-word caption accuracy via the `pred_dur` timings in
`scripts/voice_kokoro_exact.py`. The edge-tts backend (`voice_exact.py`, the
`en-US-ChristopherNeural` voice used for the first films above) has been
**removed from the repo** — no instruction, setup step or self-test uses an
edge voice anymore. `setup.sh` installs the torch/Kokoro stack by default
(CPU torch + kokoro --no-deps + espeak-ng check) and `selftest_long.sh` now
synthesizes with Kokoro.

Demo project data regenerated under the new default (tracked files):
190.04 s, 466 words, header `kokoro:am_michael`, `exact_words: true`;
`cues.json` regenerated (59 cues). Engine `CHECK OK` at both aspects on the
regenerated data; `SELFTEST LONG PASSED` on the Kokoro backend.

The earlier edge-voice films above remain as historical renders. Under the
new default, both full Kokoro-voice films are uploaded (optional GoFile
copies, same folder):
- 9:16: `long-2d-moon-9x16-kokoro.mp4` (see addendum above)
- 16:9: `long-2d-moon-16x9-kokoro.mp4`, 190.040 s, 1920x1080, mean -18.6 dB,
  MD5 `066ddd8423a93bac8d8af506f4d2b1da` (matches local; copy in
  `/artifacts/`); karaoke highlight verified at sampled Kokoro word
  instants (lasers/going) in the encoded file.

## Addendum 3 (2026-12-12) — all six styles upgraded to v3

The remaining five styles (Deep Dive 3D, Night File 3D, Paper Atlas,
Stick Story, Tall Tale 3D) were ported one by one to the Inside Out v3
pattern, each on its own stacked branch
(`feat/deep-dive-16x9-karaoke-long` `8bd9028`,
`feat/night-file-16x9-karaoke-long` `bc0aad3`,
`feat/paper-atlas-16x9-karaoke-long` `c295a11`,
`feat/stick-story-16x9-karaoke-long` `9016227`,
`feat/tall-tale-16x9-karaoke-long` `4f1c9cf`, then
`feat/all-styles-16x9-karaoke-docs`). Original themes, characters and use
cases are unchanged (SKILL.md table use-case text verbatim; only the
length/aspect column changed); each style keeps its own caption look with
only the active word highlighted (yellow Deep Dive/Inside Out/Tall Tale,
red Night File typewriter, crimson Paper Atlas torn strips, gold Stick
Story dark bar). The five newly ported styles' examples were regenerated with
`scripts/voice_kokoro_exact.py` in the style's original Kokoro voice
(Deep Dive `am_michael`, Night File `am_onyx` x0.95, Paper Atlas
`bm_george`, Stick Story `am_puck`, Tall Tale `am_michael` x1.05), each
`exact_words: true`, and `CHECK OK` at both 9:16 and 16:9 (3D styles with
the official software-GL settings
`SOFTWARE_GL=1 QS='&res=0.6&aa=0&shadow=1024'`).

One 16:9 demo film per style was rendered, verified (ffprobe +
volumedetect + final-frame active-word colour counts at spoken instants),
uploaded to the same optional GoFile folder
(https://gofile.io/d/1XV9oGQR) and copied to `/artifacts/` (not in git):

- Deep Dive 3D — "What happens if you hold in a sneeze?" 52.08 s,
  1920x1080 h264+aac, mean -18.0 dB, max -0.9 dB,
  `what-happens-if-you-hold-in-a-sneeze--deep-dive-3d.mp4`,
  MD5 `8d306cf8a4dfa049ec57ae0763f81edd`.
- Night File 3D — "The Sodder children" (unsolved mystery), 54.83 s,
  1920x1080 h264+aac, mean -17.9 dB, max -1.0 dB,
  `the-sodder-children--night-file-3d.mp4`,
  MD5 `d4b7f0b728d469ace57196f642b40158`; final-frame red active-word
  QA 418/349/553 px at `smoke.`/`gone.`/`nothing.`.
- Paper Atlas — Magellan circumnavigation (long form), 150.83 s,
  1920x1080 h264+aac, mean -16.3 dB, max -1.0 dB,
  `how-one-fleet-sailed-around-the-world--paper-atlas.mp4`,
  MD5 `9912a2fb0e4ba73b3996dc2c6a1eb203`; final-frame crimson QA
  429/622/555 px at `sails`/`Pacific,`/`world.`.
- Stick Story — "What would you do if you smelled gas?" 98.00 s,
  1920x1080 h264+aac, mean -17.8 dB, max -0.9 dB,
  `what-would-you-do-if-you-smell-gas--stick-story.mp4`,
  MD5 `2417090a5d898262243e8e864d551400`; final-frame gold QA
  1168/519/1007 px at `electrical.`/`gas.`/`upwind,`.
- Tall Tale 3D — Owney the postal dog (funny true story; custom flat
  dog cut-out in the style's recipe), 85.53 s, 1920x1080 h264+aac,
  mean -18.5 dB, max -1.0 dB,
  `the-dog-who-rode-the-mail-trains--tall-tale-3d.mp4`,
  MD5 `201ba128affcbefc180f7f3e90a8055b`; final-frame yellow QA
  3781/3020/3797/5122 px at `jumped`/`medal.`/`spotted.`/`everywhere.`.

Frame QA throughout was programmatic (active-word colour-pixel counts,
ffprobe/volumedetect); no image viewing is available in this sandbox, so
a human should still eyeball each demo before publishing.
