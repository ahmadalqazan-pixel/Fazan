#!/bin/sh
# One command: «ملف القضية #09: ليش البقعة ترجع؟» — Halftone Dossier, 30.6 s, 1080×1920, 30 fps.
#   voice (edge-tts ar-IQ-RanaNeural, cached) → events → picture → mix → master (−14 LUFS) → reading-time check → poster
# Needs the Lemo-Opuscar library (`setup.sh deps`) with edge-tts in its .venv.
# Real pack shots / logo: drop assets/dark-spots.png, assets/sun-cream.png, assets/logo.png (transparent PNG) and rebuild;
# until then the film shows labelled placeholders.
set -e
LIB=${LIB:-/root/lemo-opuscar}; export LIB
HERE=$(cd "$(dirname "$0")" && pwd)
PY="$LIB/.venv/bin/python"; SZ="--size 1080x1920"
mkdir -p "$HERE/out"
# voice: edge-tts reads its CA from certifi; behind a TLS-intercepting proxy point it at the proxy bundle
CA=${SSL_CERT_FILE:-/root/.ccr/ca-bundle.crt}
"$PY" -c "
import sys, os, certifi, runpy
if os.path.exists('$CA'): certifi.where = lambda: '$CA'
sys.argv = ['tts_zh.py', '$HERE/vo/lines.json', '$HERE/vo', '--voice', 'ar-IQ-RanaNeural', '--rate', '+5%', '--pitch=-4Hz']
runpy.run_path('$LIB/core/tts/tts_zh.py', run_name='__main__')" > /dev/null
cd "$LIB"
node core/render/events.mjs "$HERE" $SZ
node core/render/video.mjs "$HERE" --fps 30 --workers "${WORKERS:-4}" $SZ --out "$HERE/out/video.mp4"
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/case09.mp4" 30 1
node core/render/readcheck.mjs "$HERE" $SZ > "$HERE/out/readcheck.txt" && echo "readcheck ok" || echo "readcheck: see out/readcheck.txt"
node core/render/still.mjs "$HERE" 7.9 $SZ --out "$HERE/out/stills" > /dev/null
ffmpeg -v error -y -i "$HERE/out/stills/t_7.9.jpg" -q:v 3 "$HERE/poster.jpg"
echo "done: $HERE/case09.mp4"
