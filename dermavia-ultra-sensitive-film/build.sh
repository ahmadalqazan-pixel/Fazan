#!/bin/sh
# One command: Dermavia Ultra Sensitive · «جدار بشرتك» (Brick Toy reel, 1080×1920, 24 fps)
#   sh build.sh            → dermavia-ultra-sensitive-brand.mp4 (32 s) + dermavia-ultra-sensitive-pharmacy.mp4 (35 s) + poster.jpg
# Needs the Lemo-Opuscar library (core tier + HDRI pack: sh tools/fetch.sh hdri). Set LIB to its folder.
# No GPU (cloud VM): LEMO_ANGLE=swiftshader (software WebGL, ~6–10 s a frame).
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}; export LIB
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the lemo-opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"; SIZE=1080x1920; FPS=24; WK=${WORKERS:-2}; SS=${SS:-1.25}
CUT=24.625                       # frame 591: pharmacy version re-renders from here (its CTA line and end card differ)
mkdir -p "$HERE/out"; cd "$LIB"
[ -f core/assets/polyhaven/photo_studio_loft_hall_2k.hdr ] || sh tools/fetch.sh hdri

# sound: events from the page → synthesized score + foley
node core/render/events.mjs "$HERE" --out "$HERE/out/events_brand.json"
node core/render/events.mjs "$HERE" --q 'v=pharmacy' --out "$HERE/out/events_pharmacy.json"
"$PY" "$HERE/mix.py" "$HERE/out/events_brand.json" "$HERE/out/mix_brand.wav"
"$PY" "$HERE/mix.py" "$HERE/out/events_pharmacy.json" "$HERE/out/mix_pharmacy.wav"

# picture
node core/render/video.mjs "$HERE" --size $SIZE --fps $FPS --workers $WK --q "ss=$SS" --out "$HERE/out/video_brand.mp4"
node core/render/video.mjs "$HERE" --size $SIZE --fps $FPS --workers $WK --q "ss=$SS&v=pharmacy&off=$CUT" --out "$HERE/out/video_pharmacy_tail.mp4"
ffmpeg -v error -y -i "$HERE/out/video_brand.mp4" -t $CUT -c copy "$HERE/out/head.mp4"
printf "file '%s'\nfile '%s'\n" "$HERE/out/head.mp4" "$HERE/out/video_pharmacy_tail.mp4" > "$HERE/out/concat.txt"
ffmpeg -v error -y -f concat -safe 0 -i "$HERE/out/concat.txt" -c copy "$HERE/out/video_pharmacy.mp4"

# master: −14 LUFS, light grain
sh core/render/mux.sh "$HERE/out/video_brand.mp4" "$HERE/out/mix_brand.wav" "$HERE/dermavia-ultra-sensitive-brand.mp4" $FPS 1
sh core/render/mux.sh "$HERE/out/video_pharmacy.mp4" "$HERE/out/mix_pharmacy.wav" "$HERE/dermavia-ultra-sensitive-pharmacy.mp4" $FPS 1
ffmpeg -v error -y -ss 17.5 -i "$HERE/dermavia-ultra-sensitive-brand.mp4" -frames:v 1 -q:v 2 "$HERE/poster.jpg"
echo "done"
