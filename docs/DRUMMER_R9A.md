# R9A • Drummer swap

In Soundcheck choose Backline, compare Jax and Rook, then use Encore. This is a practice seat. The story lineup is unchanged. Under Full Mixes the R8 Death Metal arrangement also selects Rook. Other full mixes select Jax. Changing Audio Only during a fight leaves the seat alone.

Jax can hold a second opponent for 1.75 seconds and attacks every 3.25 seconds when in range. Rook prioritises a dangerous wind-up or attack and strikes twice for 0.75 per contact on a 3.7 second cooldown. The second strike can redirect to another threat. A first-hit knockout cancels the follow-up. BREAK indicates a successful interrupt. The results bar reports the drummer's hits, damage and knockouts.

## Reference run

Run npm test. The first wave in tests/drummer.test.ts advances at 60 Hz for up to 60 seconds. Polly stands still and either does nothing or requests a heavy attack every 22 steps. No Groove healing is applied. Time includes the 2.2 second opening. The two active tests and two idle controls use the same spawns. These are deterministic examples, not a balance study.

| Drummer | Input | Outcome | Seconds | HP lost | Polly damage | Drums damage | Bass damage | Drum hits | Interrupts | Long stuns |
|---|---|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Jax | Idle | KO | 23.33 | 12 | 0 | 7 | 7.5 | 7 | 2 | 5 |
| Rook | Idle | KO | 22.28 | 12 | 0 | 7.5 | 6.75 | 10 | 3 | 0 |
| Jax | Heavy | Clear | 11.38 | 2.1 | 12 | 3 | 3 | 3 | 0 | 1 |
| Rook | Heavy | Clear | 17.72 | 0.7 | 6 | 6 | 6 | 8 | 0 | 0 |

A separate two-threat test checks interrupts and attack token release. Movement and heavy inputs clear the full Encore with each drummer.

## Listening test

Run python sonoris/drum_swap.py from the project root with NumPy, SciPy and FFmpeg. The renderer builds one guitar and bass backing, then adds each drum take separately. Backline uses 96 BPM, 32 bars and shared quarter-note targets. The first four bars measured −16.0 and −16.2 LUFS before encoding. The game plays rendered mixes. Live stem switching and saved recruitment are outside this build.

Play the comparison on speakers and headphones. Listen for offbeat pushes versus kick pairs. After playing both fights, note which enemy you chose first and whether the drummer influenced your decision.
