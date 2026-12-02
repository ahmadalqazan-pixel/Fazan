#!/bin/sh
# Rozex Plus · "In this skin" — 1080x1920, 24 fps, ~62 s.
# Voice clips in audio/NN.flac (Higgsfield seed_audio_1_5, preset voice "Desmond"); words.json = word times
# (faster-whisper, then replaced by the exact script words). SFX made with earshot (audio/sfx_*.flac).
set -e; cd "$(dirname "$0")"
[ -d node_modules/three ] || npm i
node timeline.mjs      # words.json → timeline.json (shots, captions, VO offsets)
node render.mjs        # three.js scene → out/video.mp4 (headless Chromium, 4 workers)
python3 mix.py         # VO + SFX → -14 LUFS → in-this-skin.mp4
