# Sonoris Live · Glass Crown

Choose **Sonoris Live** at the title screen for Rook and Sable. Solo an instrument by clicking its strip. Click again to return to the band. Use the original pairing for comparison, or choose either seat individually.

**Play Glam City** takes the arrangement into the level for that run. Normal campaign play uses the equipped lineup. Live Mix changes the soundtrack only. Recruitment, combat techniques and saves stay intact.

Glass Crown runs at 96 BPM for 32 bars in 4/4. Bass and lead stay in place. Jax and Vix use the original drums and guitars. Rook replaces the kit with double kicks, Sable replaces rhythm guitar with tremolo picking, and Iris uses progressive accents. The six pairings share the same track clock and combat map. Changes during playback are scheduled at the next four-bar boundary (up to ten seconds), including across the 80-second loop.

Gameplay can play the original stereo track while the seven FLAC parts load and keeps that track if loading fails. Publish all seven files under `sonoris/glass-crown/` alongside the static site. The standalone packer embeds them.

Run `python sonoris/live.py dist` from the repository root with the Sonoris Python dependencies and ffmpeg installed to regenerate the three alternate parts and export two listening copies. The seat test repeats the opening ten seconds with Jax/Vix, Rook/Vix, Rook/Sable and Jax/Sable, in order.
