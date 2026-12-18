# Build (Reel 4)

1. Voiceover (ar-IQ-BasselNeural): `python3 tools/tts.py scenes.json build`, then trim silences and apply atempo 1.06 (1.12 for s5b); scene starts are in `build/timings.json`.
2. Picture: `node tools/render.js $PWD A build/silent_A.mp4` (and `B`). The page is `index.html`; `seek(t, variant)` draws any frame.
3. Sound: `python3 mix.py A` / `python3 mix.py B` → `reel-4-whatsapp.mp4`, `reel-4-pharmacy.mp4`.

The Anti-Acne gel appears as a text card (no pack photo yet). Swap in the real photo when it arrives.
Font: Cairo (OFL), not DIN Next Arabic.
