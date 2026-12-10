#!/bin/sh
# One command: picture, score + foley, master, silent version, cover.
set -e
LIB=${LIB:-/root/lemo-opuscar}
HERE=$(cd "$(dirname "$0")" && pwd)
export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the library folder"; exit 1; }
cd "$LIB"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 30 --size 1080x1920 --workers 4 --out "$HERE/out/video.mp4"
"$LIB/.venv/bin/python" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/dermavia-christmas-reel.mp4" 30 0
# silent version: same picture, a silent audio track (room for a trending sound in Instagram)
ffmpeg -v error -y -i "$HERE/dermavia-christmas-reel.mp4" -f lavfi -i anullsrc=r=48000:cl=stereo \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 128k -shortest -movflags +faststart "$HERE/dermavia-christmas-reel-silent.mp4"
# cover: the CTA frame, all packs lit
node core/render/still.mjs "$HERE" 24.2 --size 1080x1920 --out "$HERE/out" --prefix cover_
ffmpeg -v error -y -i "$HERE/out/cover_24.2.jpg" "$HERE/cover.png"
