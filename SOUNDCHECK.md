# 1.0.0-rc.1 • Soundcheck

## Player changes

- A B-side boss needs one direct hit from Polly before the band can finish the fight. A prompt appears at the last HP if the band gets there first.
- Help follows remapped dodge, controls and transport keys. Controller Back now closes the Tour Book before leaving More.
- Jam Room favourites and history retain the playback time, including bars 65–72 of The Seventh Hand and 65–68 of Nobody Owns the Noise. Earlier saves retain their original fixed-grid seek point.
- If Studio samples fail in later districts, the player goes straight to the existing stereo mix. The title and finale identify this release and its creators.

## Checks run for RC1

The clean Node 24 build passed 388 tests. Six 60 Hz simulations traversed all eight destinations across Guided, Practice and Classic with both ending choices. The script reads encounter state, uses a synthetic song clock and starts each district from saved progress. This measures progression and timing logic. Human difficulty and real-time cutscene pacing remain open.

- bside-playthrough.py cleared all four optional fights with contact from Polly and reloaded the rewards.
- studio-check.py detected output from each of ten Studio tracks and forced stereo recovery on Marrow Engine. The unit matrix exercises 120 song and pair combinations through settings recall and decision logic. sonoris-recall.py checked byte-identical WAV retrieval and Garage training.
- pocket.py, accessibility.py and first-blood.py covered touch, rotation, calibration, simulated controller input, pause, disconnect, practice exit and checkpoint reload. save-check.py checked damaged data, invalid imports, version-one migration and export.
- graphics-recovery.py restored WebGL and audio, switched performers and verified Canvas fallback. The incoming build passed three endurance.py circuits with 21 district visits. Home listener counts returned to 434 each round. These are browser metrics with forced collection.
- media-check.py decoded 83 images, 111 audio files and 401 voice clips. Four unreadable legacy phase2 PNGs remain in source for historical reference and are omitted from Pages. Current masters passed. Decoding cannot judge performance quality.

## Remaining risks

Concurrent B-side and WebGL recovery sessions both lost their Chromium targets. Each passed in isolation. Cause unresolved. Recheck simultaneous loads and sustained memory use on real devices. Physical controllers, Bluetooth, screen readers, Firefox, Safari, real phones, independent playtesting and final rights sign-off remain open. Do not treat this candidate as final approval.
