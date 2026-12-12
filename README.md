# faceless-shorts-skill-upgrade

Upgraded fork of [`ttyylngycsfg/faceless-shorts-skill`](https://github.com/ttyylngycsfg/faceless-shorts-skill):
the same code-only faceless video skill (six Chrome-rendered styles, local Kokoro voice,
word-synced captions, $0), plus **v3 upgrades in every style: 9:16 and 16:9, classic shorts and
130-second-and-up long films, with live karaoke subtitles in each style's original caption look**,
and a **quick-start guide**.

> **Start here:** [`QUICKSTART.md`](QUICKSTART.md) — 60-second path to a 130 s+ video,
> word-budget table, and troubleshooting. Full upgrade notes: [`docs/UPGRADE-2.0.md`](docs/UPGRADE-2.0.md).

## Quick start (long video in any style — 9:16 and 16:9)

```bash
cd faceless-shorts
bash scripts/setup.sh                            # Node 22+ · ffmpeg · Chrome · voice venv
scripts/py scripts/voice_kokoro_exact.py examples/long-2d-moon-receding --min-seconds 130
cd examples/long-2d-moon-receding
node tools/capture.mjs check && node tools/capture.mjs cues && scripts/py tools/mix.py .
FPS=24 node tools/capture.mjs video renders/long-2d-moon-9x16.mp4
VID_W=1920 VID_H=1080 QS='&w=1920&h=1080' FPS=24 node tools/capture.mjs video renders/long-2d-moon-16x9.mp4
# → animated 2D film (same hero/kit as the original styles), 191.7 s, both aspects, karaoke subtitles
```

Classic Shorts (25–60 s, six styles, 9:16 and 16:9): `bash faceless-shorts/scripts/setup.sh` →
`bash faceless-shorts/scripts/selftest.sh` → see `faceless-shorts/SKILL.md`.

## What's in this repo

```
QUICKSTART.md                     quick-start guide (canonical copy in faceless-shorts/)
docs/UPGRADE-2.0.md               v1 audit → v2 changes, skill integration notes
faceless-shorts/
  SKILL.md                        agent instructions (v2: quick start + long-form §3b)
  QUICKSTART.md                   quick-start guide
  scripts/                        setup · selftest · selftest_long · voice · words · estimate
                                  new_video · voice_kokoro_exact.py (original Kokoro voice, exact karaoke timings)
  styles/<6 styles>/              STYLE.md + style-sheet.png + example/ (v3: both aspects + karaoke captions)
  examples/long-2d-moon-receding/ reference 130 s+ animated project (39 shots, both aspects)
```

Rendered videos/audio are **never committed** (`.gitignore`) — renders stay local unless you share them
yourself. Sharing via GoFile is **completely optional** (no account or token needed for anything else;
see `faceless-shorts/QUICKSTART.md`). Optional share copies of this fork's v3 demo films
(191.7 s Inside Out animated 2D in both 1080×1920 and 1920×1080, plus one 16:9 demo per other style —
`what-happens-if-you-hold-in-a-sneeze--deep-dive-3d.mp4`, `the-sodder-children--night-file-3d.mp4`,
`how-one-fleet-sailed-around-the-world--paper-atlas.mp4`,
`what-would-you-do-if-you-smell-gas--stick-story.mp4`,
`the-dog-who-rode-the-mail-trains--tall-tale-3d.mp4`) are in a GoFile folder:
**https://gofile.io/d/1XV9oGQR** — full measured verification in [`docs/TEST-REPORT-v3.md`](docs/TEST-REPORT-v3.md); object/component library (~136 drawable) inventoried in [`docs/COMPONENT-INVENTORY.md`](docs/COMPONENT-INVENTORY.md).

Details, the v1 audit, and what deliberately did **not** change: [`docs/UPGRADE-2.0.md`](docs/UPGRADE-2.0.md).
Original skill licenses: see `faceless-shorts/README.md`.
