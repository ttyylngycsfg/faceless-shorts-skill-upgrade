#!/bin/bash
# OPTIONAL GoFile sharing helper — the skill works 100% without GoFile.
#
#   scripts/upload_gofile.sh <file.mp4> [more files...]
#
# GoFile upload runs ONLY when BOTH env vars are set:
#   GOFILE_API_TOKEN   your GoFile API token (never printed, never committed)
#   GOFILE_FOLDER_ID   destination folder id
# If either is unset this prints a skip message and exits 0 — your renders
# simply stay local in renders/. Nothing in setup, rendering, self-tests or
# delivery depends on GoFile, and a failed upload never affects local files.
set -u

if [ -z "${GOFILE_API_TOKEN:-}" ] || [ -z "${GOFILE_FOLDER_ID:-}" ]; then
  echo "GoFile (optional) not configured: GOFILE_API_TOKEN/GOFILE_FOLDER_ID unset — skipping upload."
  echo "Files stay local. To enable sharing: export GOFILE_API_TOKEN=... GOFILE_FOLDER_ID=... then re-run."
  exit 0
fi

if [ $# -lt 1 ]; then
  echo "usage: $0 <file.mp4> [more files...]" >&2
  exit 2
fi
command -v curl >/dev/null 2>&1 || { echo "curl missing — skipping GoFile upload."; exit 0; }
for f in "$@"; do
  [ -f "$f" ] || { echo "file not found: $f" >&2; exit 1; }
done

SRV=$(curl -s -m 20 https://api.gofile.io/servers | python3 -c "import sys,json;print(json.load(sys.stdin)['data']['servers'][0]['name'])" 2>/dev/null)
if [ -z "$SRV" ]; then
  echo "GoFile server discovery failed — skipping upload (files stay local)." >&2
  exit 1
fi

rc=0
for f in "$@"; do
  out=$(curl -s -m 600 -F "file=@$f" -F "folderId=$GOFILE_FOLDER_ID" -H "Authorization: Bearer $GOFILE_API_TOKEN" \
        "https://$SRV.gofile.io/contents/uploadfile")
  echo "$out" | python3 -c "
import sys, json
d = json.load(sys.stdin); data = d.get('data') or {}
if d.get('status') == 'ok' and data.get('downloadPage'):
    print(f\"{data.get('name')} -> {data['downloadPage']}  (md5 {data.get('md5')})\")
else:
    print(f'upload failed: {d}', file=sys.stderr); sys.exit(1)
" || rc=1
done
[ $rc = 0 ] || echo "GoFile upload incomplete — local files unaffected." >&2
exit $rc
