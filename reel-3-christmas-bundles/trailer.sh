#!/bin/sh
# 8 s trailer (brief/trailer.md): same page in ?trailer=1 mode → trailer.mp4. Cues: rows at 2.5× speed, cuts at 3 and 6 s, stamp 6.25 s.
set -e; cd "$(dirname "$0")"; mkdir -p out
NODE_PATH=${NODE_PATH:-$(npm root -g)} node render.mjs --trailer out/trailer_video.mp4
in="-i sfx/beat.wav"; f="[0]atrim=0:8,volume=-9dB,afade=t=out:st=7.3:d=0.7[b]"; n=1; labs="[b]"
add() { in="$in -i sfx/$1"; f="$f;[$n]atrim=0:$3,volume=$4dB,adelay=$(awk "BEGIN{printf \"%d\", $2*1000}"):all=1[a$n]"; labs="$labs[a$n]"; n=$((n+1)); }
add pen.wav 0 1.4 -2
add whoosh.wav 2.94 0.38 0;  add whoosh.wav 5.94 0.38 0
add pen.wav 3.04 0.4 -4;   add pop.wav 3.18 0.06 4; add pop.wav 3.46 0.06 4
add pen.wav 5.04 0.4 -4;   add pop.wav 5.18 0.06 4; add pop.wav 5.46 0.06 4
add stamp.wav 6.25 0.36 4; add pop.wav 6.6 0.06 2
ffmpeg -v error -y $in -filter_complex "$f;${labs}amix=inputs=$n:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[o]" -map "[o]" -ar 48000 out/trailer_mix.wav
ffmpeg -v error -y -i out/trailer_video.mp4 -i out/trailer_mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -shortest -movflags +faststart trailer.mp4
echo "done: $(pwd)/trailer.mp4"
