#!/bin/sh
# Sound: beat bed under pen / pop / stamp cues timed to index.html (rows at 3, 8, 13, 18 s; stamp lands 23.25 s).
set -e; cd "$(dirname "$0")"
in="-i sfx/beat.wav"; f="[0]atrim=0:27,volume=-9dB,afade=t=in:d=0.3,afade=t=out:st=25.8:d=1.2[b]"; n=1; labs="[b]"
add() { # file start trim gain
  in="$in -i sfx/$1"; f="$f;[$n]atrim=0:$3,afade=t=out:st=$(awk "BEGIN{x=$3-0.15; print (x<0?0:x)}"):d=0.05,volume=$4dB,adelay=$(awk "BEGIN{printf \"%d\", $2*1000}"):all=1[a$n]"; labs="$labs[a$n]"; n=$((n+1)); }
add pen.wav 0 1.4 -2
for t in 3 8 13 18; do
  add pen.wav $(awk "BEGIN{print $t+0.1}") 0.85 -4
  add pop.wav $(awk "BEGIN{print $t+0.45}") 0.06 4
  add pop.wav $(awk "BEGIN{print $t+1.15}") 0.06 4
done
add stamp.wav 23.25 0.36 4
mkdir -p out
ffmpeg -v error -y $in -filter_complex "$f;${labs}amix=inputs=$n:normalize=0,loudnorm=I=-14:TP=-1.5:LRA=11[o]" -map "[o]" -ar 48000 out/mix.wav
