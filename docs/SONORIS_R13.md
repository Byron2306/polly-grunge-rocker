# Sonoris Live R13 · Rivalries

Choose **Sonoris Live** from the title. The player starts with Rook and Sable on Glass Crown. Switch songs to keep the selected players. Use **Blitz + Lux** for Hair War. Changes land on the next four-bar boundary, up to 10 seconds at 96 BPM or 5 seconds on Chainsaw Diplomacy at 192 BPM.

**Signature** cues a short featured performance. **Isolate** lets you monitor one instrument and clicking again restores all four. **Trade solos** gives the guitarist the first line, followed by a drum answer and the duet. **Rivalry** reverses that order for Black Ice (death vs black) and Hair War (thrash vs glam). A manual call cancels the current break and starts on the next bar or the queued lineup change, whichever comes later. Each part lasts 2.5 seconds, two bars on Chainsaw.

**Auto** schedules exchanges and highlights throughout the song. Three consecutive timed hits in combat can trigger a trade when the band is free. Switch Auto off for manual cues only. The lightning button on the combat deck also calls a trade. The combat timing map stays tied to the host song.

The four songs each support three kits, four rhythm players, Dex on bass and Polly on lead. Blitz and Lux are music guests only. The player takes Glass Crown to Glam City and the other tracks to Rat Hole. Playing a level uses normal story checkpoints. Choosing musicians in the player never equips combat seats.

## Audio sources and builds

- Glass Crown retains its R12 lossless parts. Backline uses separate instrument renders from the rehearsal score.
- Rent’s Due and Chainsaw Diplomacy use complementary spectral masks on the stereo recordings. Some instrument bleed is expected. Guest guitar mixes retain part of the original riff.
- Run `python sonoris/tour.py` then `python sonoris/rivals.py` from the root with NumPy, SciPy and ffmpeg with libvorbis. The Ogg banks hold individual signature and duet takes. See `src/music/chemistry.ts` for slot assignments. The mixer bounds playback by the score duration to discard decoder end padding.
- Publish both `sonoris/glass-crown` and `sonoris/tour` alongside the existing assets. Only the selected song is decoded. Lack of Web Audio or a failed part load falls back to stereo. The MP3 link is the recording, not a live export.
- Run `npm run build`, `npm test` and `python scripts/standalone.py` with TypeScript and esbuild on PATH for the offline version.
