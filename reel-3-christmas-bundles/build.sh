#!/bin/sh
# One command: picture (Playwright → ffmpeg) + sound (mix.sh) → reel-3.mp4 + poster.jpg
set -e; cd "$(dirname "$0")"; mkdir -p out
NODE_PATH=${NODE_PATH:-$(npm root -g)} node render.mjs out/video.mp4
./mix.sh
ffmpeg -v error -y -i out/video.mp4 -i out/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart reel-3.mp4
ffmpeg -v error -y -ss 26.5 -i reel-3.mp4 -frames:v 1 -q:v 3 poster.jpg
echo "done: $(pwd)/reel-3.mp4"
