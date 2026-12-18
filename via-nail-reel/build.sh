#!/bin/sh
# Via Nail Reel, 24 s, 1080x1920, 30 fps. Put the real pack photo at assets/via-nail.png first.
# Sounds in sfx/ come from earshot (kick, hat, bed, snap, swipe, ding, click, pop).
set -e; cd "$(dirname "$0")"
python3 mix.py
node render.mjs out/video.mp4 30 24
FPS=30 LIM=0.7 sh ../rozex-plus-film/tools/master.sh out/video.mp4 out/mix.wav via-nail.mp4
