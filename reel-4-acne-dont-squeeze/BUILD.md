# Build (Reel 4)

1. Voiceover: ElevenLabs voice "Mazen Lawand" via vidIQ (scriptLines, one per scene + s5b), saved as `build/el_*.mp3`, silences trimmed, atempo 1.08 → `build/vo_*_f.wav`; scene starts are in `build/timings.json`. Reel is 30 s. (`tools/tts.py` = the older free Edge voice.)
2. Picture: `node tools/render.js $PWD A build/silent_A.mp4 30 30` (and `B`). The page is `index.html`; `seek(t, variant)` draws any frame.
3. Sound: `python3 mix.py A` / `python3 mix.py B` → `reel-4-whatsapp.mp4`, `reel-4-pharmacy.mp4`.

The Anti-Acne gel appears as a text card (no pack photo yet). Swap in the real photo when it arrives.
Font: Cairo (OFL), not DIN Next Arabic.
