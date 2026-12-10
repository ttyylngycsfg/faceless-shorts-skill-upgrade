# faceless-shorts-skill-upgrade

Upgraded fork of [`ttyylngycsfg/faceless-shorts-skill`](https://github.com/ttyylngycsfg/faceless-shorts-skill):
the same code-only faceless video skill (six Chrome-rendered styles, local Kokoro voice,
word-synced captions, $0), plus **v2 long-form support for 130-second-and-up videos** and a
**quick-start guide**.

> **Start here:** [`QUICKSTART.md`](QUICKSTART.md) — 60-second path to a 130 s+ video,
> word-budget table, and troubleshooting. Full upgrade notes: [`docs/UPGRADE-2.0.md`](docs/UPGRADE-2.0.md).

## Quick start (long video, no Chrome)

```bash
cd faceless-shorts
pip install pillow edge-tts                     # + ffmpeg (brew/apt/winget)
python3 scripts/long_video.py examples/long-moon-receding --estimate-only --target-seconds 130
python3 scripts/long_video.py examples/long-moon-receding --min-seconds 130 --tts edge
# → 1080×1920 MP4 ≥130 s + data/long-report.json + review/long-sheet.jpg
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
                                  new_video · long_video.py (130 s+ renderer)
  styles/<6 styles>/              STYLE.md + style-sheet.png + example/ (unchanged from v1)
  examples/long-moon-receding/    reference 130 s+ project (script + measured report)
```

Rendered videos/audio are **never committed** (`.gitignore`); share renders by link.
The v2 test render (194.3 s, 1080×1920) is on GoFile: **https://gofile.io/d/1XV9oGQR**
— full measured verification in [`docs/TEST-REPORT-v2.md`](docs/TEST-REPORT-v2.md).

## Skills used for this upgrade

```bash
npx skills add https://github.com/nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max
npx skills add https://github.com/better-auth/better-icons --skill better-icons
npx skills add https://github.com/heygen-com/hyperframes --skill hyperframes
# ("hyperframes-animation" is not a skill name in that repo — it's "hyperframes".)
```

- **ui-ux-pro-max** → vibrant block-based design tokens for the long renderer
  (rose `#E11D48` / blue `#2563EB` on navy, ≥4.5:1 type, safe zones).
- **better-icons** → per-scene Lucide SVG icons in long-video slides (never emoji).
- **hyperframes** → deterministic timeline rules (every frame a pure function of
  time; no unseeded randomness) applied to the ffmpeg zoom/fade animation.

Details, the v1 audit, and what deliberately did **not** change: [`docs/UPGRADE-2.0.md`](docs/UPGRADE-2.0.md).
Original skill licenses: see `faceless-shorts/README.md`.
