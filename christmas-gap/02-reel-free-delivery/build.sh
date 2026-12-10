#!/bin/sh
# Rebuild: frames -> sound -> loudness (-14 LUFS, two passes) -> MP4
set -e; cd "$(dirname "$0")"
node render.mjs && python3 mix.py
ffmpeg -hide_banner -loglevel error -y -i audio_raw.wav -af "acompressor=threshold=-22dB:ratio=3:attack=5:release=120,loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 a1.wav
ffmpeg -hide_banner -loglevel error -y -i a1.wav -af "loudnorm=I=-14:TP=-1.5:LRA=11" -ar 48000 audio.wav && rm a1.wav
ffmpeg -hide_banner -loglevel error -y -framerate 30 -i frames/%04d.jpg -i audio.wav -c:v libx264 -preset veryfast -crf 18 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest -movflags +faststart dermavia-free-delivery-reel.mp4
cp frames/0000.jpg cover.jpg
