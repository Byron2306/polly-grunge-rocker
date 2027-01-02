# Polly Grunge Rocker 1.0 RC3 • Opening Night

## Before the first gig

The title loops the Blitz and Lux version of *Backline*. Press ▶ Backline if your browser blocks autoplay. The title track pauses for the film, other music screens and gameplay. The film lowers the score beneath the voices and follows the VOX setting.

A fresh story tour starts with eight bars of Rent’s Due. The 20-second sequence follows Polly and Jax to the Rat Hole, then hands off to the existing loading-bay conversation and its two answers. The film uses existing game art, animated rain, moving light, expressive portraits, Polly’s running frames and five recorded lines from Polly and Jax. More → Intro Film replays it independently. Space pauses and Escape skips. Switching tabs suspends playback. Reduced motion keeps the illustrated cuts and captions.

## Resource lifetime

The title and standalone Studio no longer preload the 1536 × 3200 and 1536 × 1600 performance sheets. Together these account for 28.125 MiB at four bytes per pixel before driver overhead. This is a texture size calculation, not a measurement of GPU memory. Combat loads both sheets at full resolution and retains them between adjacent rooms. Leaving combat detaches band sprites and reflections before releasing the sheets.

The venue loader now decodes at most two images concurrently. Previously a two-district Chromium test retained image and request objects, then failed its second round with 156 additional DOM nodes and 78 additional event listeners. Direct image decoding eliminated the listener growth. Heap inspection also found detached broken-image placeholders after clearing image sources. The loader now removes the textures without forcing a broken source.

## Reproducing the checks

Use Node 24, install dependencies with `npm ci`, run `npm run soundcheck` and then `npm run bundle`. Serve the bundle with `python scripts/serve.py`. Install Playwright for Python with its browser binaries. Tests create disposable profiles. The endurance runner seeds a completed campaign in that profile.

```sh
url=http://127.0.0.1:4173/
python scripts/opening-night.py "$url"
for engine in chromium firefox webkit; do
  ENGINE=$engine python scripts/first-blood.py "$url" || exit 1
done
ROUNDS=3 STOPS=46 SONGS=marrow python scripts/endurance.py "$url"
ROUNDS=3 python scripts/endurance.py "$url"
NATURAL=1 STRESS=1 python scripts/endurance.py "$url"
NATURAL=1 PRESSURE=1 JAM_SECONDS=180 python scripts/endurance.py "$url"
```

With a physical display and system Chromium installed, run the following in a graphical session. Select the intended GPU in the operating system first. Check the printed renderer against the actual GPU.

```sh
CHROME="$(command -v chromium)" NATIVE_GPU=1 ROUNDS=3 python scripts/endurance.py "$url"
```

Native mode uses a visible browser and rejects Canvas, unidentified renderers and common software backends. The default headless test uses SwiftShader. PRESSURE requests moderate browser memory-pressure notifications. It does not exhaust the host. NATURAL leaves garbage collection to the browser. The default repeated-circuit test explicitly collects garbage to compare retained resources.

## Remaining hardware checks

Native GPU and physical mobile testing are still outstanding. On physical phones, check first launch, skip, tap controls, rotation, backgrounding mid-song and checkpoint reload. On a physical desktop, check the reported renderer, run the native circuit, then repeat on battery and after sleep. A synthetic context loss does not reproduce a driver reset.

## Test evidence

- 392 automated tests passed. Six full scripted campaigns covered both ending choices on Guided, Practice and Classic. A slower Guided run without dodging also reached the ending.
- Chromium 153 completed three forced-collection rounds through Ossuary, Meridian and Marrow Engine. Each round ended at 2,103 DOM nodes and 433 JS listeners. Retained JS heap was 8.53, 8.71 and 8.84 MiB. This excludes native audio and GPU allocations.
- The three-minute autonomous Studio test kept 11 buffers and nine buses active through six samples with moderate pressure notifications. The home screen returned to zero tracked buffers, buses and rendering workers. The separate rapid-change test passed 24 Studio reopenings and 80 track selections.
- Chromium 133 completed four side gigs with saved clears during a concurrent graphics recovery test. Chromium 153 recovered after a deliberately terminated renderer. Linux Chromium, Firefox and WebKit cleared the opening and reloaded a checkpoint. Emulated touch passed a forced atlas download failure, retry and first combat. Mobile WebGL recovery and the simulated controller test also passed.
- One Chromium 153 target crashed during the second full district circuit with a simultaneous jam in another browser. This happened despite stable listener counts. The final scheduling change delays live combat stem preparation until the stage is ready and cancels rapid exits. The stereo track provides the initial clock. Passing isolated runs cannot establish that all concurrent failures are fixed.
- The final isolated Chromium 153 WebGL run completed three full circuits in 242 seconds. All three ended with 2,123 nodes, 433 listeners, 53 textures and zero tracked workers, buffers or buses. Post-collection JS heap measured 9.12, 9.38 and 9.44 MiB.
- The final concurrent repeat passed. One Chromium 153 session completed all three seven-district circuits in 280 seconds, with 2,123 nodes and 433 listeners after each circuit. Retained JS heap measured 9.17, 9.39 and 9.48 MiB. A second Chromium 153 session ran a 210-second autonomous jam with seven pressure samples and released all tracked workers, buffers and buses on exit. Neither run establishes physical driver stability.
