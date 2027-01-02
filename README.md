# Polly Grunge Rocker • 1.0 RC3 Opening Night

[Play on GitHub Pages](https://byron2306.github.io/polly-grunge-rocker/)

Fresh tours open with a 20-second film. Use Space to pause or resume, Escape to skip, or More → Intro Film to replay without changing a save. See [Opening Night](OPENING-NIGHT.md) for hardware checks and test results.

Start with **How to Play → Practise with Jax** for a fight that leaves the campaign alone. Move onto an opponent’s lane, walk close, then tap Light twice and Heavy. Gold accepts the next input. A queued hit will fire on its own. Step off a red lane or dodge.

Guided awards protection for hitting the green window. Practice uses 80% speed stereo. Classic judges impact against the track at full speed. Open **Settings → Sync** after changing audio devices. The result includes your tapping delay.

| Action | Keyboard | Standard controller |
|---|---|---|
| Move and sprint | WASD or arrows, Shift | Stick or D-pad, RB |
| Light, heavy, dodge, use | J, K, Space, L | X, Y, A, B |
| Garage, map | G, B | LT, View |
| Player, music | P, M | LB, RT |
| Retry, encore | R, E | LS, RS |
| Pause in combat | F1 | Start |

Use landscape on phones. Change bindings under Settings → Controls. The Tour Book under More exports campaign JSON. Back up before changing browser or clearing storage. Export recorded jams as WAV separately. Favourites save settings and position. Autonomous playing resumes with fresh decisions.

## Build and verify

Use Node 24, npm and Python 3. Run `npm ci`, then `npm run dev` and open http://localhost:4173/. Run `npm run soundcheck` for the compiled simulation and tests, then `npm run bundle` for the static site. Rebuild before running the simulation again. The standalone HTML builder is separate.

For browser regression install Python Playwright and Chromium. Run `python scripts/serve.py` with the bundle built. In another terminal run the Python checks listed in [the RC1 notes](SOUNDCHECK.md) and [Dress Rehearsal](DRESS-REHEARSAL.md) one at a time, passing the URL as the first argument. CHROME can point at a Chromium executable. The media check needs Pillow and FFmpeg.

## Credits

Game direction by Byron. Sonoris provides the arrangements and live performance engine. Built with Phaser by Richard Davey and Phaser Studio Inc. See [the bundled MIT notice](vendor/LICENSE.md). The original project contains the artwork, voice banks, arrangements, samples and mixes. The Phaser licence covers Phaser. A commercial release still needs an asset-by-asset provenance review.
