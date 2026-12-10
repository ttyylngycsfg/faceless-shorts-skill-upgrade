# faceless-shorts-skill-upgrade

Upgraded fork of [`ttyylngycsfg/faceless-shorts-skill`](https://github.com/ttyylngycsfg/faceless-shorts-skill):
the same code-only faceless video skill (six Chrome-rendered styles, local Kokoro voice,
word-synced captions, $0), plus **v3 long-form support: 130-second-and-up animated 2D films in 9:16 and 16:9
with live karaoke subtitles**, and a **quick-start guide**.

> **Start here:** [`QUICKSTART.md`](QUICKSTART.md) — 60-second path to a 130 s+ video,
> word-budget table, and troubleshooting. Full upgrade notes: [`docs/UPGRADE-2.0.md`](docs/UPGRADE-2.0.md).

## Quick start (long animated video — 9:16 and 16:9)

```bash
cd faceless-shorts
bash scripts/setup.sh                            # Node 22+ · ffmpeg · Chrome · voice venv
scripts/py scripts/voice_exact.py examples/long-2d-moon-receding --min-seconds 130 --tts edge
cd examples/long-2d-moon-receding
node tools/capture.mjs check && node tools/capture.mjs cues && scripts/py tools/mix.py .
FPS=24 node tools/capture.mjs video renders/long-2d-moon-9x16.mp4
VID_W=1920 VID_H=1080 QS='&w=1920&h=1080' FPS=24 node tools/capture.mjs video renders/long-2d-moon-16x9.mp4
# → animated 2D film (same hero/kit as the original styles), 191.7 s, both aspects, karaoke subtitles
```

Classic Shorts (25–60 s, six styles): `bash faceless-shorts/scripts/setup.sh` →
`bash faceless-shorts/scripts/selftest.sh` → see `faceless-shorts/SKILL.md`.

## What's in this repo

```
QUICKSTART.md                     quick-start guide (canonical copy in faceless-shorts/)
docs/UPGRADE-2.0.md               v1 audit → v2 changes, skill integration notes
skills-lock.json                  the three skills installed via the `skills` CLI
faceless-shorts/
  SKILL.md                        agent instructions (v2: quick start + long-form §3b)
  QUICKSTART.md                   quick-start guide
  scripts/                        setup · selftest · selftest_long · voice · words · estimate
                                  new_video · voice_exact.py (exact karaoke timings)
  styles/<6 styles>/              STYLE.md + style-sheet.png + example/ (unchanged from v1)
  examples/long-2d-moon-receding/ reference 130 s+ animated project (39 shots, both aspects)
```

Rendered videos/audio are **never committed** (`.gitignore`); share renders by link.
The v3 demo films (191.7 s animated 2D, full-length in both 1080×1920 and 1920×1080) are in the GoFile folder
**https://gofile.io/d/1XV9oGQR** — full measured verification in [`docs/TEST-REPORT-v3.md`](docs/TEST-REPORT-v3.md); object/component library (~136 drawable) inventoried in [`docs/COMPONENT-INVENTORY.md`](docs/COMPONENT-INVENTORY.md).

## Skills used for this upgrade

```bash
npx skills add https://github.com/nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max
npx skills add https://github.com/better-auth/better-icons --skill better-icons
npx skills add https://github.com/heygen-com/hyperframes --skill hyperframes
# ("hyperframes-animation" is not a skill name in that repo — it's "hyperframes".)
```

- **ui-ux-pro-max** → contrast/safe-zone discipline for captions and layouts in both aspects
  (≥4.5:1 type, platform safe zones clear) — applied inside the original palette, not as a new look.
- **better-icons** → per-scene Lucide SVG icons in long-video slides (never emoji).
- **hyperframes** → deterministic timeline rules (every frame a pure function of
  time; no unseeded randomness) applied to the ffmpeg zoom/fade animation.

Details, the v1 audit, and what deliberately did **not** change: [`docs/UPGRADE-2.0.md`](docs/UPGRADE-2.0.md).
Original skill licenses: see `faceless-shorts/README.md`.
