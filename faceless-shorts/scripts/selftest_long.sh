#!/bin/bash
# Proves the v3 long-form 2D pipeline: word budget -> exact karaoke voice timings (>=130 s) ->
# engine check at BOTH aspects -> cues/mix -> a draft clip with sound. Prints SELFTEST LONG PASSED.
#   bash selftest_long.sh              full check on the moon demo (draft excerpt render)
#   bash selftest_long.sh --audio-only voice+timing only, no Chrome render (fast CI check)
# Needs: ffmpeg, espeak-ng, python3 with the Kokoro-exact stack (torch + kokoro, from setup.sh;
#        first run downloads the Kokoro torch weights ~330 MB once), Node 22+ and
#        Chrome/Chromium for the render part (CHROME=/path/to/chrome to override).
# Default voice throughout: the original Kokoro am_michael with exact pred_dur timings.
set -u
SKILL="$(cd "$(dirname "$0")/.." && pwd)"
PY="$SKILL/scripts/py"
DEMO="$SKILL/examples/long-2d-moon-receding"
MODE="${1:-}"
T="$HOME/faceless-shorts/_selftest-long"; rm -rf "$T"; mkdir -p "$T"; LOG="$T/selftest-long.log"; : > "$LOG"
note() { printf '%-28s %s\n' "$1" "$2"; }
fail=0
cp -R "$DEMO" "$T/proj"

echo "== estimate (demo script must budget >= 130 s)" | tee -a "$LOG"
EST=$("$PY" "$SKILL/scripts/voice_kokoro_exact.py" "$T/proj" --estimate-only --target-seconds 130 2>&1) || fail=1
echo "$EST" | tee -a "$LOG"

echo "== exact voice (measured duration must be >= 130 s)" | tee -a "$LOG"
"$PY" "$SKILL/scripts/voice_kokoro_exact.py" "$T/proj" --min-seconds 130 >> "$LOG" 2>&1 \
  || { note "voice" "FAILED (see $LOG)"; fail=1; }
tail -3 "$LOG"

if [ "$MODE" != "--audio-only" ]; then
  (
    cd "$T/proj" || exit 1
    node tools/capture.mjs check > review/check-9x16.txt 2>&1 && grep -q "CHECK OK" review/check-9x16.txt || exit 1
    VID_W=1920 VID_H=1080 QS='&w=1920&h=1080' node tools/capture.mjs check > review/check-16x9.txt 2>&1 && grep -q "CHECK OK" review/check-16x9.txt || exit 1
    node tools/capture.mjs cues && "$PY" tools/mix.py .
  ) >> "$LOG" 2>&1 || { note "engine" "FAILED at an aspect check (see $LOG)"; fail=1; }
  M="$T/proj/renders/long-selftest.mp4"
  if [ $fail = 0 ]; then
    ( cd "$T/proj" && FPS=24 node tools/capture.mjs video renders/long-selftest.mp4 0 12 --draft ) >> "$LOG" 2>&1 \
      || { note "render" "FAILED (see $LOG)"; fail=1; }
  fi
  if [ -f "$M" ]; then
    A=$(ffmpeg -v info -i "$M" -af volumedetect -vn -f null - 2>&1 | awk '/mean_volume/ {printf "%d", $5}')
    if [ "${A:--99}" -gt -50 ]; then note "render" "ok, draft clip ${A} dB · checks: $T/proj/review/check-*.txt"
    else note "render" "FAILED: clip silent ($A dB)"; fail=1; fi
  elif [ $fail = 0 ]; then note "render" "FAILED: no clip (see $LOG)"; fail=1; fi
else
  note "render" "skipped by --audio-only (voice guard above is the check)"
fi

[ $fail = 0 ] && echo "SELFTEST LONG PASSED" || { echo "SELFTEST LONG FAILED. Full log: $LOG"; exit 1; }
