---
name: faceless-shorts
description: Make narrated faceless YouTube Shorts / TikToks / Reels — AND long-form narrated vertical videos of 130 seconds and up — fully in code on the user's computer, with a free local AI voice and word-synced captions, $0. Six styles - Deep Dive 3D (Zack D. Films-like 3D "what happens if" body/science explainers), Night File 3D (unsolved mysteries, true crime), Inside Out (flat 2D x-ray explainers), Stick Story (stick-figure "what would you do if" survival steps), Paper Atlas (history in cut paper with maps), Tall Tale 3D (funny true stories with flat 2D cartoon people in a sunny 3D world, one-word captions). Use whenever someone wants a faceless short, a what-if or what-happens-if explainer, a Zack D. Films style video, a mystery or true-crime short, a stick-figure story, a history short, a funny true story or storytime cartoon short, or a video in one of these styles, even from just a topic. Can also upload the finished short to the user's YouTube channel through Zapier when they ask.
---

# Faceless Shorts

You make a finished vertical short from a topic: script, voice, word-synced captions, animated shots, sound and
music, rendered to MP4. **Everything is code**: canvas drawing, headless Chrome capture, ffmpeg, a local Kokoro voice,
local Whisper word timing, numpy sound. No AI images or video, no API keys, no credits.
`SKILL` = the folder this file is in. Projects live in `~/faceless-shorts/<short-name>/`.

## Quick start (read this first — v3)

**New user's 60-second path** (full guide: `QUICKSTART.md` in this folder — read it before §0 on first use):

```bash
cd SKILL
bash scripts/setup.sh       # Node 22+ · ffmpeg · Chrome · voice venv — prints "All set"
bash scripts/selftest.sh    # prints "SELFTEST PASSED" (classic styles)
bash scripts/selftest_long.sh   # prints "SELFTEST LONG PASSED" (130 s+ 2D pipeline, both aspects)
# Long-form demo (animated 2D film, NOT a slideshow — see examples/long-2d-moon-receding/README.md):
scripts/py scripts/voice_kokoro_exact.py examples/long-2d-moon-receding --min-seconds 130
cd examples/long-2d-moon-receding && node tools/capture.mjs check && node tools/capture.mjs cues \
  && scripts/py tools/mix.py . && FPS=24 node tools/capture.mjs video renders/long-2d-moon-9x16.mp4
# 16:9 version: VID_W=1920 VID_H=1080 QS='&w=1920&h=1080' FPS=24 node tools/capture.mjs video renders/long-2d-moon-16x9.mp4
```

## Long-form videos (130 s and up) — v3: the animated 2D engine, longer

**Preserve the original styles — characters, themes, kit, captions — and write MORE of them.**
A long video is the same film with more chapters, not a different (slide) renderer. The v2
Pillow slideshow experiment was removed in v3 for exactly that reason; never deliver slides.

- **Use a real style engine at length.** For 2D topics use **Inside Out** (upgraded in v3:
  variable stage size, karaoke captions, space/earth kit components) — demo:
  `examples/long-2d-moon-receding/` (39 shots, the original hero `K.man`, flat palette, procedural
  music/SFX). All six styles are upgraded the same way (v3): same engine, characters and themes,
  variable stage, karaoke captions in each style's original caption look, classic shorts and
  130 s+ chaptered long films in both aspects. 3D styles: expect long software-GL renders (see §3D).
- **Object library: reuse first, then extend.** The six styles ship ~136 drawable components
  (heroes, sets, props, graphics; full audited list in `docs/COMPONENT-INVENTORY.md` at repo
  root). Reuse what fits the topic; write any missing real-world objects as new functions in
  that style's `src/core/kit.js` (flat palette, seeded, pure functions of time — the way the
  demo's Earth/Moon/laser components were added), and compose them in `shots.js`. The library
  is a starting zoo, not a closed asset pack (3D styles: build new forms from the 12 SDF
  primitives in `sdf.js`).
- **Aspects: 9:16 (1080×1920) and 16:9 (1920×1080).** All six styles in v3 are aspect-parameterized:
  `lib.js` `setSize/W/H/U()/X()/Y()/capTopFrac()`, `?w=&h=` page params, `VID_W/VID_H` +
  `QS='&w=..&h=..'` in `tools/capture.mjs`. New shots MUST lay out with `X(f)/Y(f)/U()` fractions
  and keep the action above `capTopFrac()` — one `shots.js` then renders both aspects.
  (Legacy shot files written in absolute 1080×1920 pixels still render, framed by their `cam`, but
  new work uses fractions.)
- **Live subtitles, word-accurate (karaoke) — default voice is the ORIGINAL Kokoro voice.**
  Captions highlight the ACTIVE spoken word in each style's own caption look (yellow in Deep Dive/
  Inside Out/Tall Tale, red in Night File's typewriter, crimson on Paper Atlas torn strips, gold on
  Stick Story's dark bar), using the exact per-word `s/e` in `data/words.json`. Generate them with `scripts/voice_kokoro_exact.py`:
  the original default voice (`am_michael`; the PyTorch Kokoro backend) returns its duration
  predictor's exact per-phoneme frame counts (`pred_dur`, 25 ms/frame — the audio is generated
  from them), mapped back to words and onset-aligned per sentence; `data/lines.json` header
  records `exact_words: true`. No edge-tts voices and no Whisper estimation in the default
  karaoke path. (The classic `voice.py` kokoro-onnx path can't do this for long films —
  `create()` hides the durations, forcing Whisper — so long-form uses the torch backend with
  the same voice/weights.) Needs torch + `kokoro` + espeak-ng (installed by `setup.sh`; §3b).
  Verify with `capture.mjs check` caption listing + spot frames mid-word.
- **Budget by words.** ~2.6 spoken words/second including pauses: 130 s ≈ 340 words / ~31 lines,
  180 s ≈ 470 words. `voice_kokoro_exact.py --estimate-only --target-seconds N` before writing;
  `--min-seconds 130` fails synthesis if the measured narration is short.
- **Structure for retention.** Hook → chapters of ~20-30 s (setup → escalation → twist/reveal on a
  named word via `Wd()`) → payoff → loop ending. One line = one cut; sentences still spoken in one
  pass. Continuous objects (a drifting Moon, a slowing Earth spin) animate on film time `t`
  across cuts inside a chapter.
- **Render long without melting the machine:** `FPS=24` for capture (engine is time-based;
  30 fps is the classic default). Full sequence: `voice_kokoro_exact.py` → `capture.mjs check` (both
  aspects) → `cues` → `mix.py` → `sheet` QA → `video`. See §3b.
- **QA for long:** `data/lines.json` duration ≥ target · `exact_words: true` · contact sheet
  beginning/middle/end · mid-word frames show the spoken word yellow · `volumedetect` > −50 dB.

| style | what it makes | length · aspect |
|---|---|---|
| **Deep Dive 3D** `deep-dive` | the flagship, Zack D. Films-like: sculpted 3D people in sunlit sets, glowing x-ray bodies, camera journeys through blood vessels, shallow focus. "What happens if…?" body and science | 30-45 s classic · 130 s+ long · 9:16 and 16:9 |
| **Night File 3D** `night-file` | unsolved mysteries / true crime: dark 3D places with one light, faceless people (the subject glows red), typewriter dates, case-file inserts | 30-45 s classic · 130 s+ long · 9:16 and 16:9 |
| **Inside Out** `inside-out` | flat 2D "What happens if…?" explainer: a simple hero, x-ray cutaways, bold 1-3 word captions, punchy cuts | 25-40 s classic · 130 s+ long · 9:16 and 16:9 |
| **Stick Story** `stick-story` | "What would you do if…?" survival steps: stick people with acting eyes, flat rooms day/night, gold step cards | 30-45 s classic · 130 s+ long · 9:16 and 16:9 |
| **Paper Atlas** `paper-atlas` | history in cut paper: parchment maps, crimson routes, gold date ribbons, period figures | 30-45 s classic · 130 s+ long · 9:16 and 16:9 |
| **Tall Tale 3D** `tall-tale` | funny true stories: flat 2D cartoon people (big round heads, ink outlines) acting in a sunny 3D small-town world, camera always moving, one-word captions | 40-60 s classic · 130 s+ long · 9:16 and 16:9 |
| **Inside Out Long** (v3) | the Inside Out 2D engine at length: animated hero + real-world objects (Earth, Moon, telescopes, lasers, tides, coral, eclipses), live karaoke subtitles highlighting the spoken word, chapters engineered to ~130 s+. Demo: `examples/long-2d-moon-receding/` | **130 s – 3 min+ · 9:16 and 16:9** |

Classic-style lengths above are the *examples'* lengths. For 130 s+ write more chapters in the
same engine (see "Long-form videos" above and §3b) — never substitute a slideshow renderer.

Which style: body / health / science "what happens if" → **Deep Dive 3D** (or **Inside Out** for a lighter, faster 2D
look) · creepy, unexplained, true crime, "this happened in 1971" → **Night File 3D** · survival, life hacks, "here's what
you do" → **Stick Story** · a historical event, "how X happened" → **Paper Atlas** · a funny or clever true story, a con, a loophole, "this guy did X" → **Tall Tale 3D**. If it isn't obvious, ask once.

Each style = `styles/<style>/style-sheet.png` (the look in one image, drawn by the style's own code) + `STYLE.md` (the rules + the engine manual) +
`example/` (a complete project that renders as-is). **Read the style's STYLE.md in full before planning.**

## 0. First use on a computer
`bash SKILL/scripts/setup.sh` until it prints **All set** (checks Node 22+, ffmpeg, Chrome; builds `~/.faceless-shorts/venv`;
downloads the Kokoro voice ~340 MB, Whisper small.en ~0.5 GB, and CPU torch + the torch-Kokoro weights
~330 MB for the default long-form voice, and checks espeak-ng). Install anything missing the free, official way, and ask
before anything that needs a password. Then `bash SKILL/scripts/selftest.sh` must print **SELFTEST PASSED**: open the
contact sheet and clip it names and look at them.

## 1. Intake (ONE message, defaults filled in)
Ask only what's unknown, all at once: topic (or "you pick 3 ideas"), a link to a short whose format they like (optional),
length (**classic ~30 s** · **long 130 s+** — if long, budget words first: ~340 words for 130 s, ~2.6 words/s;
run `voice_kokoro_exact.py --estimate-only --target-seconds N`), aspect (**9:16 1080×1920** default · **16:9 1920×1080** — every style renders both from one shots.js with relative layout; see STYLE.md), voice (`SKILL/scripts/py SKILL/scripts/voice.py --list`; default `am_michael`), voiceover mode:
**AI voice** (default) · **their own recording** (they record after seeing the script; `words.py --audio`) ·
**captions-only** (no voice yet; `estimate.py`), music (built-in bed · none · their own royalty-free file), end line / handle.
"Just go" = the defaults.

## 2. The plan (ONE screen, then wait)
Show: title · the full narration, one line per cut, with its caption chunks (`WHAT IF *YOU | SWALLOW *GUM?`) · the shot list,
one line each (what we see, what moves, which word it lands on) · new components you'll add to the kit, if any · facts and
their sources. Ask **"Build it?"** and wait.

**Script rules.** Write it the way a person actually talks to a friend: full, flowing sentences with connecting words
("Well,", "where", "but", "so", "which means"), not a list of short caption-like statements. ~90-110 words for 35 s.
**A line is a CUT, not a sentence**: split each sentence into 1-3 lines at natural pauses (commas, "and", "where"), so
the picture changes every 1.5-3.5 s while the voice keeps flowing (voice.py speaks each whole sentence in one pass).
Shape: hook question, then escalation, a myth or surprise, a twist ("but if you…"), a punchy last line that loops.
**Long form (130 s+):** same shape, chaptered — hook, then 3-5 chapters (~20-30 s each: setup → escalation →
twist/reveal), payoff, loop ending; ~340 words minimum for 130 s (verify with `--estimate-only`, never guess).
Write numbers as they're said ("seven"). Read it out loud in your head: if it sounds like captions, rewrite it.
Original writing only: take a format you like, never another creator's script or shots. Every fact is checked against a
reliable source (list them in `script.json` "sources"). Health topics: accurate, no gore, no scary misinformation.

## 3. Build
1. `bash SKILL/scripts/new_video.sh <style> <short-name>` copies the example into `~/faceless-shorts/<short-name>/`.
2. Write `script.json` (lines + caps + gaps; see STYLE.md).
3. Timing: `SKILL/scripts/py SKILL/scripts/voice.py <proj>` then `SKILL/scripts/py SKILL/scripts/words.py <proj>`
   (own recording: `words.py <proj> --audio their.m4a`; captions-only: `estimate.py <proj>`).
4. Rewrite `src/shots.js`: one shot per line (or two for long lines), each placed with `cut(i)` and its key moments on
   words with `Wd('word', line)`. Reuse the kit (`src/core/kit.js`); add new components there, in the style's look.
5. In the project: `node tools/capture.mjs check` (must say CHECK OK) → `node tools/capture.mjs cues` →
   `SKILL/scripts/py tools/mix.py .` → QA (section 4) → `node tools/capture.mjs video renders/<name>.mp4`.
   Iterating on one shot: `node tools/capture.mjs frames review/f "4.2,4.6"` and look.

## 3b. Build (long-form path, 130 s+ — animated 2D, both aspects)

1. Start from a style example (`new_video.sh inside-out <name>` for 2D; the long demo project
   `examples/long-2d-moon-receding/` is the reference for chapter structure + space components).
   Write `script.json` to the long word budget (chapters of ~20-30 s, a retention beat on a named
   word at least every chapter, loop ending; `sources` listed).
2. Budget + voice with EXACT word timings (default voice = the original Kokoro `am_michael`):
   `SKILL/scripts/py SKILL/scripts/voice_kokoro_exact.py <proj> --estimate-only --target-seconds 150`, then
   `SKILL/scripts/py SKILL/scripts/voice_kokoro_exact.py <proj> --min-seconds 130`
   (writes `data/narration.wav`, `data/lines.json` with `exact_words`, `data/words.json`;
   voice/speed come from `script.json` — default `am_michael` — exact per-phoneme `pred_dur`
   frames → word times; needs torch + kokoro + espeak-ng from `setup.sh`, weights auto-download once).
3. Rewrite `src/shots.js` chapter by chapter: same hero/kit, new real-world components added to
   `src/core/kit.js` in the flat look; layout with `X(f)/Y(f)/U()` and `capTopFrac()` so the one
   shot list renders 9:16 AND 16:9; continuous motion on film time `t`; reveals on `Wd(...)` words;
   sound cues per shot. Copy shapes from the demo project's shots.js/kit additions.
4. In the project: `node tools/capture.mjs check` → `node tools/capture.mjs cues` →
   `SKILL/scripts/py tools/mix.py .` → QA (§4 long checklist) →
   `FPS=24 node tools/capture.mjs video renders/<name>-9x16.mp4` and, for 16:9,
   `VID_W=1920 VID_H=1080 QS='&w=1920&h=1080' FPS=24 node tools/capture.mjs video renders/<name>-16x9.mp4`.
   Check BOTH aspects (`check` + sheet/frames) before delivering either.
5. QA long checklist: duration ≥ target in `data/lines.json`/ffprobe · `exact_words: true` ·
   hero/objects readable in both aspects, nothing under the caption zone · mid-word frames show
   the ACTIVE word yellow (karaoke) · `volumedetect` mean > −50 dB.
6. Deliver as §5 (per aspect). To iterate on one shot: `capture.mjs frames review/f "t"` at the
   word times from `data/words.json`, fix that shot, re-render the affected range
   (`video out.mp4 <start> <end>`) or the full film.

## 4. QA: never show a frame you haven't looked at
`node tools/capture.mjs sheet review/all.jpg 0.5 10` (a frame every 0.5 s, time-stamped) and read the whole sheet, then key
frames full size. For every frame ask:
- **Does it make sense?** One visual mode per shot: if the body is x-ray, ALL of it is x-ray (no shirt sleeves on an x-ray
  body). Props move with whatever holds them (gum stays in the hand until the hand reaches the mouth). Nothing appears before
  its cause.
- **Does it match the narration at that moment?** The picture changes just before its line; reveals land on their word.
- **Is anything colliding?** Moving things never cross labels, pills, the caption zone (y 1250-1550) or each other by accident.
- **Captions (karaoke):** the ACTIVE spoken word is yellow and pops on its exact word time; previous words white, upcoming dimmed. Chunk text comes from the spoken words themselves — spot-check mid-word frames (`words.json` times) in the delivered aspect.
- **Style sheet:** only the palette, flat shapes, x-ray views in cyan, danger in red.
- **Sound:** voice clear over the music; effects soft (no harsh ticks or beeps).
Fix, re-render the sheet, re-check. Tell the user what you caught and fixed.

## 5. Deliver
Open the MP4 for the user. Also give: a share copy if > 35 MB (`ffmpeg -i in.mp4 -c:v libx264 -crf 21 -preset slow -c:a aac
-b:a 160k -movflags +faststart share.mp4`), the best cover frame (`capture.mjs frames`), a title, a caption and 5-8 hashtags.
For own-recording mode, also give them the script with each line's timing to read against. Offer one round of precise changes
and re-render only what changed.

**Sharing uploads are completely optional.** Default delivery is the local MP4 path — never require any
host/account/token to deliver a video. GoFile specifically: only upload when the user asks AND both
`GOFILE_API_TOKEN` + `GOFILE_FOLDER_ID` are set, via `SKILL/scripts/upload_gofile.sh renders/<name>.mp4`
(it cleanly skips with exit 0 when unconfigured, and a failed upload never affects the local files).
Never print the token.

## 5b. Publish to YouTube via Zapier (only when the user asks to upload)
All calls are Code Mode tools: run them inside `execute` as `tools.zapier.*` (do not call them as normal tools). Validated once in a real upload; the values below are exact.

1. **Connect.** If `list_zapier_skills` has a saved skill for uploading, use it. Otherwise make sure the YouTube app is enabled:
   `discover_zapier_actions({ app: "YouTube" })` → `enable_zapier_action({ selected_api: "YouTubeV4CLIAPI", app_display_name: "YouTube", action: "upload_video" })`.
   If no connection exists yet, `manage_zapier_connections({ selected_api: "YouTubeV4CLIAPI" })` returns a connect URL for the user.
2. **Host the file.** The action's `video` / `thumbnail` params need a URL Zapier's servers can fetch; a local path is silently wrong.
   Put the MP4 on a temp host, in this order (all tested 2026-11-03; on Windows use `curl.exe`):
   - a. **litterbox** (1 h to 72 h expiry, up to 1 GB): `curl -F "reqtype=fileupload" -F "time=1h" -F "fileToUpload=@renders/<name>.mp4" https://litterbox.catbox.moe/resources/internals/api.php` → returns the direct URL as plain text.
   - b. **uguu.se** (about 3 h expiry, good for shorts under 35 MB): `curl -F "files[]=@renders/<name>.mp4" https://uguu.se/upload` → returns JSON; use `files[0].url` (the `d.uguu.se/...` link).
   - c. **catbox** (permanent, no expiry): same call as (a) without `-F "time=1h"`. Public forever, so only with the user's OK.
   - **gofile.io (OPTIONAL — one choice among these hosts, never required):** runs only when the environment
     provides `GOFILE_API_TOKEN` + `GOFILE_FOLDER_ID` (the unauthenticated route failed in 2026-11-03 testing):
     `SKILL/scripts/upload_gofile.sh renders/<name>.mp4` (discovers the server via `/servers` — `/getServer`
     now 404s — uploads, prints the `downloadPage` link; unset env = clean skip). Verify it serves the file
     before quoting it. Never print the token. Without GoFile configured, just use litterbox/uguu above.
   - Skip these (verified broken 2026-11-03, don't waste retries): 0x0.st (uploads disabled), tmpfiles.org (link is a viewer page, not the raw file), file.io (curl API redirects to its web app), bashupload.com, temp.sh (dead).
   - **Always verify** the URL before using it: `curl -sSI <url>` must return 200/206 with a video content-type. Never trust a host's JSON without checking.
   - Tell the user this puts their video on a public temp host that expires by itself.
3. **Confirm first.** This writes to the user's real channel, so confirm before executing: title, visibility (private / unlisted / public) and category.
   Resolve `category_id` with `inspect_zapier_actions({ tool_name: "youtube_upload_video", enum_property: "category_id" })` if needed.
   Comedy = 23 (default suggestion for Tall Tale and Deep Dive), Education = 27, Pets & Animals = 15.
4. **Upload.**
   `execute_zapier_write_action({ selected_api: "YouTubeV4CLIAPI", action: "upload_video", tool_name: "youtube_upload_video", params: { video: "<temp URL>", title, description (end it with #shorts), tags: [5-8 hashtags without #], category_id: "23", privacy_status, made_for_kids: false, embeddable: true, notify_subscribers: true, default_language: "en", license: "youtube" } })`
5. **Report.** The result contains `id`; the link is `https://www.youtube.com/watch?v=<id>`. A vertical video of 60 s or less becomes a Short automatically (no extra field).
   Open the local file for the user (`tools.browser.preview({ path: "renders/<name>.mp4" })`) and give the YouTube URL in text. The in-app browser often fails to load youtube.com with ERR_ABORTED; that is not a failed upload.
6. **Thumbnails.** Unlisted uploads don't take a custom thumbnail through this action; offer the saved cover frame if the user later makes the video public.

## Adding a new style (when the user asks)
Make `styles/<new-style>/` with `style-sheet.png`, `STYLE.md` (same sections as Inside Out: look rules, palette, format,
engine/kit map, components, shot anatomy, cue types, QA pitfalls) and a complete `example/`. Copy Inside Out's
`tools/`, `index.html`, `src/main.js`, `src/core/{lib,timing,captions}.js`, then build the new look's kit and shots. The
shared scripts (voice, words, estimate, new_video, selftest) work unchanged. Add a row to the table above and run
`selftest.sh` until every style passes.

## 3D styles (Deep Dive, Night File, Tall Tale)
They render real 3D with three.js in headless Chrome. With a graphics card it's fast and full quality. Without one
(a laptop without GPU acceleration, a cloud sandbox) render with `SOFTWARE_GL=1 QS='&res=0.6&aa=0&shadow=1024'
FPS=24` in front of `node tools/capture.mjs ...` (≈2 s per frame; tell the user the render time up front, run it in the
background, and QA with `sheet review/all.jpg 1 10` first). Their STYLE.md files list the 3D API.

## Never
Generate images or video with AI; spend the user's money or credits; upload to YouTube or any host without the user asking and confirming; copy another creator's script, shots or frames;
overwrite a user's project without asking; ship a frame you haven't looked at.
