#!/bin/sh
# One command: «Via-TAR · القشرة مو وسخ», 28 s, 1080×1920, 24 fps, Instagram Reel.
#   events → picture → beat + sfx mix → master (−14 LUFS) → reading-time check → Reels safe-zone check → poster
# Needs the Lemo-Opuscar library (LIB, set up with `setup.sh deps`) for the page renderer and core/audio/sfx.py.
set -e
LIB=${LIB:-/root/lemo-opuscar}; export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; SZ="--size 1080x1920"
cd "$LIB"
node core/render/events.mjs "$HERE" $SZ
node core/render/video.mjs "$HERE" --fps 24 --workers "${WORKERS:-4}" $SZ --out "$HERE/out/video.mp4"
"$PY" "$HERE/mix.py"
sh "$HERE/tools/master.sh" "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/via-tar-dandruff.mp4"
node core/render/readcheck.mjs "$HERE" $SZ > "$HERE/out/readcheck.txt" && echo "readcheck ok" || echo "readcheck: see out/readcheck.txt"
node "$HERE/tools/safezone.mjs" "$HERE" > "$HERE/out/safezone.txt" && echo "safe zone ok" || echo "safe zone: see out/safezone.txt"
node core/render/still.mjs "$HERE" 16.5 $SZ --out "$HERE/out/stills" > /dev/null
ffmpeg -v error -y -i "$HERE/out/stills/t_16.5.jpg" -q:v 3 "$HERE/poster.jpg"
echo "done: $HERE/via-tar-dandruff.mp4"
