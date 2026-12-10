# Upgrade v2.0 — what changed and why

> **v3 CORRECTION (2026-12-10):** the v2 Pillow slideshow renderer described below was
> rejected by the user ("don't make PPT slideshows") and has been **removed**.
> v3 instead upgrades the ORIGINAL Inside Out 2D engine: variable stage
> (9:16 1080x1920 + 16:9 1920x1080 from one shots.js), live karaoke subtitles
> highlighting the active spoken word from exact TTS word timings
> (`scripts/voice_exact.py`), and a 191.7 s animated demo film
> (`examples/long-2d-moon-receding/`, GoFile in `docs/TEST-REPORT-v3.md`).
> The audit/findings below remain valid history; the renderer section does not.


Base: `ttyylngycsfg/faceless-shorts-skill` (the skill shipped as a zip in that
repo: `faceless-shorts/SKILL.md` + scripts + six styles). This repo unpacks it,
keeps every original file and path working, and adds long-form support.

## Problems found in v1 (audit)

1. **Hard ceiling of ~60 s.** The style table tops out at 40–60 s, intake
   defaults to ~30 s, and the script rule says "~90–110 words for 35 s".
   Nothing told a user (or an agent) how many words a 130 s+ video needs.
2. **No duration guard.** `voice.py` measures real line times, but nothing
   compared the total against a target — a "long" video could ship at 80 s.
3. **Chrome-only rendering does not scale to long pieces.** Headless-Chrome
   per-frame capture at 30 fps is 3,900+ frames for 130 s (the 3D-style notes
   warn ≈2 s/frame in software GL). There was no non-Chrome path.
4. **No quick start.** The source repo README only said "unzip the file";
   setup was buried in `SKILL.md` §0 after the style table.
5. **No retained test project above Short length**, and GoFile was listed as
   broken (that test was unauthenticated — with an account token it works).

## What v2 adds

| Addition | File(s) | Why |
|---|---|---|
| **Quick-start guide** (60-second path, word-budget table, troubleshooting) | `faceless-shorts/QUICKSTART.md`, linked from both READMEs and SKILL.md | First-run users/agents need length budgeting + the no-Chrome path up front |
| **Long-form renderer** (`long_video.py`): per-line TTS with word-boundary cuts, measured durations, per-line audio-backed segments concatenated (sync cannot drift), Pillow slides, deterministic zoom/fade, procedural music bed, contact sheet + `long-report.json` | `faceless-shorts/scripts/long_video.py` | 130 s–3 min+ reliably, no Chrome, no 340 MB model required |
| **Duration guard** `--min-seconds`, plus `--estimate-only` word budget (≈2.6 words/s) | markup in `long_video.py` | A "long" video can never silently come out short |
| **Reference long project** (~466 words, 39 lines) | `faceless-shorts/examples/long-moon-receding/` | Runnable proof; committed `data/long-report.json` records the measured result |
| **Long self-test** | `scripts/selftest_long.sh` (`--audio-only` / `--full`) | CI/human check that the ≥130 s path stays ≥130 s |
| **Setup integration**: Pillow + edge-tts (+ optional cairosvg) in the venv, long-renderer readiness check | `scripts/setup.sh` | One setup command covers both renderers |
| **SKILL.md v2 sections**: quick start, long-form build path (§3b), long script shape, intake length choice, token-authenticated GoFile hosting (§5b) | `faceless-shorts/SKILL.md` | Agents follow the same budget/guard/QA rules |

Unchanged on purpose: the six styles, their examples, `voice.py`/`words.py`/
`estimate.py`/`new_video.sh`/`selftest.sh` behaviour, the `script.json` format
(`text`/`caps`/`gap`), and the classic `data/lines.json`+`words.json` outputs
(the long renderer writes those too, so scripts are interchangeable).

## Skills used in this upgrade

Installed with the `skills` CLI (see `skills-lock.json`; the `.agents/` copies
are git-ignored and re-installable):

```bash
npx skills add https://github.com/nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max
npx skills add https://github.com/better-auth/better-icons --skill better-icons
npx skills add https://github.com/heygen-com/hyperframes --skill hyperframes
# NOTE: the requested name "hyperframes-animation" does not exist in that repo;
# the animation skill there is named "hyperframes" (installed as such).
```

How each one shaped the upgrade:

- **ui-ux-pro-max** — design-system query (`entertainment video social vertical`)
  returned *Vibrant & Block-based*: rose `#E11D48` / blue `#2563EB`, bold large
  type, geometric blocks. The long renderer adopts those tokens in a dark-mode
  video adaptation (deep navy ground, ≥4.5:1 white type, platform safe zones
  clear, one key message per card/line).
- **better-icons** — Lucide glyphs are fetched per scene by keyword
  (`better-icons get lucide:moon-star …` / Iconify API) and rasterised with
  cairosvg into the slides; without a rasteriser the renderer draws a
  deterministic geometric glyph instead. SVG icons, never emoji.
- **hyperframes** (requested as `hyperframes-animation`) — its render contract
  is applied in ffmpeg terms: a scene/line timeline where every frame is a
  pure function of time (seeded palettes, zoom = f(on/frames), progress =
  f(start/total)), no unseeded randomness, no timers — the same determinism
  that makes HyperFrames HTML renders reproducible, kept when rendering via
  Pillow+ffmpeg instead of a browser.

## Verified result (see TEST-REPORT in the commit/PR description)

`examples/long-moon-receding` rendered end-to-end and measured with ffprobe:
≥130 s (actual ≈194 s with the edge voice), 1080×1920, h264 + AAC, healthy
audio levels. The MP4 itself is **not** in git (`.gitignore`); it is shared by
link (GoFile, token from the environment — never committed).
