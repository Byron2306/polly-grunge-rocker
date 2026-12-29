# Glam City • R11

Select Glam City on the title. Before Rat Hole is cleared this runs a full-band practice show without changing the tour. After clearing Rat Hole, the same button and Backstage launch the saved show. New rooms heal Polly and checkpoint the tour. Victory earns the support slot and marks Glam City complete. Selecting a cleared district replays it. R retries a lost room. B or Escape exits. A tap retries after KO or exits after victory.

Marquee Row teaches Flash's feint. Pink is harmless. On beat four two high notes sound and a cyan stripe locks onto Polly's lane. Step off it vertically before beat one. In the dressing room Mirror counters direct swings into gold guard. Band shots can still connect. On the Star Pit stage Velvet Vice widens the strike and turns up damage at half health.

## Glass Crown

Original instrumental session composed for Polly with the project's Sonoris synthesizer. No external samples, performances or interpolated songs. Render from the project root with python3 sonoris/glam.py using NumPy, SciPy and FFmpeg. Four stereo FLAC stems share sample zero, 32 kHz and 2,560,000 frames. Sum the stems, multiply by 1.25, apply tanh and scale by 0.93 to approximate the master before encoding. Ogg is the reference and MP3 the fallback. The live lineup affects combat. The district uses one fixed mix.

The pattern map contains eight sections and 32 downbeat alignments in 4/4 at 96 BPM. Each bar starts at 2500 ms times its zero-based index. The guard opens at +940 ms and ends at +1770 ms. The pink fake starts at +1250 ms outside guard. The double warning is at +1875 and +1980 ms, with impact at the next downbeat. Combat uses the audio clock with a simulation clock fallback. Muted players can follow the four squares and the lane stripe.
