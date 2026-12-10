# Long demo: "The Moon Is Slowly Leaving Us" (130 s+)

The reference project for the v2 long-form renderer (`scripts/long_video.py`).
39 lines, ~410 words — deliberately over the 130-second budget so the
`--min-seconds 130` guard passes with headroom on any normal-paced voice.

Render it (no Chrome, no model download needed with the default `edge` voice):

```bash
# from the faceless-shorts/ folder:
python3 scripts/long_video.py examples/long-moon-receding --min-seconds 130 --tts edge
# -> examples/long-moon-receding/renders/the-moon-is-slowly-leaving-us.mp4
#    + data/long-report.json (exact duration, timeline, scenes)
#    + review/long-sheet.jpg (contact sheet -- look at it before sharing)
```

Fast audio-only check (no rendering, seconds):

```bash
python3 scripts/long_video.py examples/long-moon-receding --estimate-only --target-seconds 130
ffprobe -v error -show_entries format=duration -of csv=p=0 examples/long-moon-receding/renders/*.mp4
```

Or run the whole thing through `scripts/selftest_long.sh`.
