# Faceless Shorts: a free Claude skill — now with 130 s+ long videos (v2)

Narrated faceless shorts (YouTube Shorts, TikTok, Reels) made 100% in code on your own computer: script, AI voice,
word-synced captions, animation, sound effects and music, rendered to MP4. No AI video, no API keys, no credits.

**v2 adds long-form:** narrated vertical videos of **130 seconds and up** (micro-documentaries / "long Shorts")
via `scripts/long_video.py` — per-line voice with measured timing, a `--min-seconds` guard so a long video
can never come out short, animated scenes with Lucide icons, and a word-budget estimator
(~340 words for 130 s). No Chrome and no model download needed for the default voice.

**→ Start here: [`QUICKSTART.md`](QUICKSTART.md)** (60-second path, word budgets, troubleshooting).

**Styles** (each has a style sheet, a style guide and a finished example video project)
1. **Deep Dive 3D** (flagship): Zack D. Films-like 3D "What happens if…?" explainers. Example: *What happens if you hold your breath?*
2. **Night File 3D**: unsolved mysteries and true crime in dark 3D rooms. Example: *The man who jumped out of a plane* (D.B. Cooper).
3. **Inside Out**: flat 2D x-ray explainers. Example: *What if you swallow gum?*
4. **Stick Story**: stick-figure survival steps. Example: *What if the power went out for 3 days?*
5. **Paper Atlas**: history in cut paper and maps. Example: *How one bakery burned down London*.
6. **Tall Tale 3D**: funny true stories, flat 2D cartoon people in a sunny 3D world. Example: *The girl who was mailed to grandma*.
7. **Long-form renderer** (v2, no Chrome): 130 s+ narrated explainers with per-line segments that cannot drift out of sync. Example: *The Moon is slowly leaving us* (`examples/long-moon-receding/`).

**How it works**
script.json → voice (local Kokoro, or edge-tts/espeak for long videos) → word timings (Whisper locally, or
measured line/word boundaries) → shots drawn in code, each cut and caption placed on its word → procedural
sound + music → headless Chrome (classic styles) or Pillow+ffmpeg segments (long renderer) → MP4.
The agent checks a contact sheet of the whole video before you ever see it.
Optional: when you ask, Claude uploads the finished video to your YouTube channel through Zapier (it confirms
title, visibility and category first), or shares it via GoFile when token env vars are set.

**Needs:** Claude Code (or Claude with a linked computer), Node.js 22+, ffmpeg, Google Chrome (classic styles
only), Python 3.10+, ~1 GB for the classic voice and Whisper models. Long videos need only ffmpeg + Python
(`pip install pillow edge-tts`). Claude installs what's missing.

**Windows:** run the scripts in Git Bash (installed with Git for Windows; Claude Code uses it already).

**Install:** put this folder at `~/.claude/skills/faceless-shorts/`, then run `bash scripts/setup.sh` (prints "All set"),
`bash scripts/selftest.sh` (prints "SELFTEST PASSED") and `bash scripts/selftest_long.sh` (prints "SELFTEST LONG PASSED").
Start a new session and ask:
"Make a Deep Dive 3D short: what happens if you crack your knuckles?" or
"Make a 2-minute long faceless video about why the Moon drifts away."

**Layout:** `QUICKSTART.md` (start here) · `SKILL.md` (what Claude follows) · `scripts/` (setup, selftest, selftest_long,
new_video, voice, words, estimate, long_video) · `styles/<style>/` (`style-sheet.png`, `STYLE.md`, `example/` =
a complete project that renders as-is) · `examples/long-moon-receding/` (reference 130 s+ project).

**Licenses:** the code, stories, drawings and sound are original and free to use in your videos. Inter font: SIL Open Font
License 1.1. Installed on first use: Kokoro-82M (Apache-2.0) via kokoro-onnx (MIT), faster-whisper + Whisper small.en (MIT),
numpy, scipy; long renderer: Pillow, edge-tts (optional, free), espeak-ng (optional, offline).
