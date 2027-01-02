# 1.0.0-rc.2 • Dress Rehearsal

## Playing this build

The opening film now sizes itself explicitly to the viewport. WebKit previously intercepted clicks intended for Skip. Keyboard, touch and gamepad bindings are unchanged.

Voss can finish a telegraphed move through stray light hits or band fire on Classic too. Use a heavy, a special or a timed broadcast answer. The second and third acts take 80% and 65% of normal support damage through the shared support damage calculation. A correct answer still restores 0.6 HP once per phrase and releases the interrupted attack slot immediately.

## Recovery

Following an interrupted renderer session, reload the same tab. With session storage available, Polly requests Canvas for that tab and keeps the last saved checkpoint. A normal page exit clears the activity marker. A discarded document also qualifies for recovery. An interrupted live combat mix can start in stereo. Check More → Audio before continuing. Use `?renderer=webgl` to explicitly retry acceleration or `?renderer=canvas&lite=1` to request Canvas and stereo. No save reset is needed.

B-side fights load one opponent sheet each. Sonoris reads only the requested phrase plus the octave tail from playing stems and skips the read for drum replies. Cross-training copies one bar at a time. The 32 kHz rendering rate, stereo channels, art and score remain intact. WebGL batches are limited to 512 sprites.

## Reproduction

Run `npm run soundcheck` followed by `npm run bundle` and `python scripts/serve.py`. Install Python Playwright and its browser binaries. With the server running, use the following checks from the repository root.

```sh
url=http://127.0.0.1:4173/
for engine in chromium firefox webkit; do
  ENGINE=$engine python scripts/first-blood.py "$url" || exit 1
done
python scripts/first-blood.py "$url" mobile
python scripts/graphics-recovery.py "$url" mobile
python scripts/studio-check.py "$url"
python scripts/crash-reload.py "$url"
```

The crash test intentionally terminates the renderer of a disposable test page. For concurrent load start `scripts/bside-playthrough.py` in one terminal and `scripts/graphics-recovery.py` three seconds later in another, passing the same URL to both. The former seeds a completed main tour and plays the four side fights with simulated controls. The latter forces WebGL loss and restoration during Marrow Engine, changes the lineup and tests manual fallback. Keep the logs separate.

## Local results

- Node 24 passed 392 tests, all six campaign routes, 401 voice range checks and all ten chart checks. A seventh Guided run made decisions every 23 frames with a 310 ms offset and no dodge. It completed the first ending. The runs use simulated controls and cannot measure player enjoyment.
- With the standard script the Voss room took 29.0 seconds on Guided, 28.3 on Practice and 28.9 on Classic. The corresponding RC1 times were 28.7, 27.6 and 28.4 seconds. Both choices produced the same times. The tests showed little damage taken with precise inputs, so difficulty for human players remains an open question.
- Headless Chromium 153 passed simultaneous B-side and graphics recovery sessions, including four saved clears. Separate tests passed touch onboarding, rotation during graphics recovery, normal reload and a deliberately crashed renderer reloading in Canvas.
- A renderer also failed unexpectedly during one additional Chromium 153 startup under concurrent load. The recovery test passed on rerun. Host memory availability varied materially. Crash prevention remains unproven.
- All ten Sonoris tracks reached nonzero Studio output in Chromium 153. Blocking the sample bank produced a working Marrow Engine stereo fallback. This checks signal levels. Musical quality still requires a listening review.
- All browser checks here use Linux automation. WebGL uses software rendering and mobile checks use an emulated viewport and touch. Physical phones, Safari on Apple hardware and native GPU drivers still need testing.
- The final Chromium 133 overlap run also passed WebGL recovery and all four B-side saves. Earlier attempts failed on this engine. Repeat under sustained memory pressure before final release.
- Fresh-profile opening, first combat and checkpoint reload passed on Chromium 153, Firefox 153 and WebKit 26.5 with audio enabled.
