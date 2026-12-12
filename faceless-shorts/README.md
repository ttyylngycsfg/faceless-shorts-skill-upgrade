# Faceless Shorts: a free Claude skill — now with 130 s+ long videos (v3)

Narrated faceless shorts (YouTube Shorts, TikTok, Reels) made 100% in code on your own computer: script, AI voice,
word-synced captions, animation, sound effects and music, rendered to MP4. No AI video, no API keys, no credits.

**v3 adds long-form:** animated films of **130 seconds and up** (191.7 s reference demo) in the
original engines — same 2D hero/characters/themes, more chapters and real-world components —
at **9:16 (1080×1920) and 16:9 (1920×1080)** from one shot list, with **live karaoke subtitles**
highlighting the active spoken word from exact word timings (`scripts/voice_kokoro_exact.py`, original Kokoro voice),
a `--min-seconds` guard, and a word-budget estimator (~340 words for 130 s). All six styles carry
the v3 upgrade in their own look: Deep Dive 3D, Night File 3D, Paper Atlas, Stick Story and
Tall Tale 3D join Inside Out with both aspects, karaoke captions in their original caption style
(active word yellow / red / crimson / gold / yellow respectively), classic shorts and 130 s+ longs.

**→ Start here: [`QUICKSTART.md`](QUICKSTART.md)** (60-second path, word budgets, troubleshooting).

**Styles** (each has a style sheet, a style guide and a finished example video project)
1. **Deep Dive 3D** (flagship): Zack D. Films-like 3D "What happens if…?" explainers. Example: *What happens if you hold your breath?*
2. **Night File 3D**: unsolved mysteries and true crime in dark 3D rooms. Example: *The man who jumped out of a plane* (D.B. Cooper).
3. **Inside Out**: flat 2D x-ray explainers. Example: *What if you swallow gum?*
4. **Stick Story**: stick-figure survival steps. Example: *What if the power went out for 3 days?*
5. **Paper Atlas**: history in cut paper and maps. Example: *How one bakery burned down London*.
6. **Tall Tale 3D**: funny true stories, flat 2D cartoon people in a sunny 3D world. Example: *The girl who was mailed to grandma*.
7. **Inside Out Long** (v3): the flat 2D engine at length — animated hero, Earth/Moon/telescopes/lasers/tides/eclipses, karaoke subtitles. Example: *The Moon is slowly leaving us* (`examples/long-2d-moon-receding/`, 191.7 s).

**How it works**
script.json → voice (local Kokoro/Whisper for classic Shorts, or `voice_kokoro_exact.py` duration-predictor timings
for exact karaoke timings on long films) → shots drawn in code (the same Canvas2D hero/kit, chaptered longer),
each cut and reveal placed on its word, subtitles highlighting the word being spoken → procedural
sound + music → headless Chrome capture → MP4 (9:16 and/or 16:9).
The agent checks a contact sheet of the whole video before you ever see it.
Optional: when you ask, Claude uploads the finished video to your YouTube channel through Zapier (it confirms
title, visibility and category first), or shares it via GoFile when you ask and token env vars are set —
GoFile is completely optional; the skill never requires it (or any account) to make or deliver a video.

**Needs:** Claude Code (or Claude with a linked computer), Node.js 22+, ffmpeg, Google Chrome, Python 3.10+,
~1 GB for the classic voice and Whisper models, plus CPU torch + Kokoro weights (~330 MB once) and espeak-ng for the exact-timing long path — all free, no API key.
Claude installs what's missing.

**Windows:** run the scripts in Git Bash (installed with Git for Windows; Claude Code uses it already).

**Install:** put this folder at `~/.claude/skills/faceless-shorts/`, then run `bash scripts/setup.sh` (prints "All set"),
`bash scripts/selftest.sh` (prints "SELFTEST PASSED") and `bash scripts/selftest_long.sh` (prints "SELFTEST LONG PASSED").
Start a new session and ask:
"Make a Deep Dive 3D short: what happens if you crack your knuckles?" or
"Make a 2-minute long faceless video about why the Moon drifts away."

**Layout:** `QUICKSTART.md` (start here) · `SKILL.md` (what Claude follows) · `scripts/` (setup, selftest, selftest_long,
new_video, voice, voice_kokoro_exact, words, estimate) · `styles/<style>/` (`style-sheet.png`, `STYLE.md`, `example/` =
a complete project that renders as-is; all six engines are aspect-variable + karaoke) ·
`examples/long-2d-moon-receding/` (reference 130 s+ animated project, both aspects).

**Licenses:** the code, stories, drawings and sound are original and free to use in your videos. Inter font: SIL Open Font
License 1.1. Installed on first use: Kokoro-82M (Apache-2.0) via kokoro-onnx (MIT), faster-whisper + Whisper small.en (MIT),
numpy, scipy; exact-timing long voice (original Kokoro, pred_dur): torch (CPU), transformers, huggingface_hub, loguru, kokoro + espeak-ng.
