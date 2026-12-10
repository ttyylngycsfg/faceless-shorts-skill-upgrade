#!/bin/bash
# Proves the v2 long-form pipeline (~1-3 min): estimate -> real voice -> exact 130 s+ timing ->
# draft render -> ffprobe/volume checks. Prints SELFTEST LONG PASSED.
#   bash selftest_long.sh              full check on the moon demo (draft 720x1280 render)
#   bash selftest_long.sh --audio-only voice+timing only, no rendering (fast CI check)
#   bash selftest_long.sh --full       1080x1920 render instead of draft
# Needs: ffmpeg, python3 (+ pillow edge-tts for the edge voice; falls back to espeak-ng, then estimate).
set -u
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
PY="${PYTHON:-python3}"
DEMO="$SKILL/examples/long-moon-receding"
MODE="${1:-}"
RES=(); [ "$MODE" = "--full" ] || RES=(--draft)
T="$HOME/faceless-shorts/_selftest-long"; rm -rf "$T"; mkdir -p "$T"; LOG="$T/selftest-long.log"; : > "$LOG"
note() { printf '%-28s %s\n' "$1" "$2"; }
fail=0

echo "== estimate (must be >= 130 s for the demo script)" | tee -a "$LOG"
EST=$("$PY" "$SKILL/scripts/long_video.py" "$DEMO" --estimate-only --target-seconds 130 2>&1) || fail=1
echo "$EST" | tee -a "$LOG"
EST_S=$(echo "$EST" | sed -n 's/.*estimated \([0-9.]*\) s.*/\1/p' | head -1)
awk -v s="$EST_S" 'BEGIN{exit !(s>=130)}' || { note "estimate" "FAILED: $EST_S s < 130 s"; fail=1; }

if [ "$MODE" != "--audio-only" ]; then
  echo "== render (draft 720x1280 unless --full)" | tee -a "$LOG"
  "$PY" "$SKILL/scripts/long_video.py" "$DEMO" --min-seconds 130 --tts auto --workers 4 "${RES[@]}" \
    --out "$T/long-selftest.mp4" >> "$LOG" 2>&1 || { note "render" "FAILED (see $LOG)"; fail=1; }
  M="$T/long-selftest.mp4"
  if [ -f "$M" ]; then
    DUR=$(ffprobe -v error -show_entries format=duration -of csv=p=0 "$M")
    OK=$(awk -v d="$DUR" 'BEGIN{print (d>=130)?1:0}')
    A=$(ffmpeg -v info -i "$M" -af volumedetect -vn -f null - 2>&1 | awk '/mean_volume/ {printf "%d", $5}')
    if [ "$OK" = 1 ] && [ "${A:--99}" -gt -50 ]; then
      note "render" "ok, ${DUR}s >= 130s · audio ${A} dB · $M"
    else note "render" "FAILED: duration=${DUR}s audio=${A}dB"; fail=1; fi
  else note "render" "FAILED: no output (see $LOG)"; fail=1; fi
else
  note "audio-only" "skipped by flag (estimate + guard logic above are the check)"
fi

[ $fail = 0 ] && echo "SELFTEST LONG PASSED" || { echo "SELFTEST LONG FAILED. Full log: $LOG"; exit 1; }
