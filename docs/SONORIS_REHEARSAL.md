# Polly • Sonoris rehearsal

Run npm run build and npm run dev. Press M or tap the rehearsal button. The music pauses independently of combat. J lands against drum accents. K needs drums, bass and rhythm guitar together. Aim for contact, allowing 300 ms of wind-up on K. The counter rewards consecutive timed strikes. One swing counts once, even in a crowd. Off-time damage stays unchanged.

## What we recovered

The September 29–30 discussion began with “Shitty Block Double Dragon”. The [combat design](superpowers/specs/2026-09-30-pattern-map-combat-architecture.md) and [roadmap](superpowers/specs/2026-09-30-pattern-map-programme-roadmap.md) preserve the campaign. Rat Hole is home. Polly starts alone and assembles drums, bass, rhythm guitar and vocals before the full-band finale. Glam teaches theatrical feints, Punk pushes the pulse, Thrash demands speed and Prog tests structural memory. Keep free movement and let players hear attacks before needing to name them.

The Fusion Lab listening experiments separated technique from function. A tremolo guest can carry a Glam phrase. The player teaches a recruit when to use it. Knowledge persists. Current coherence and a compatible host window determine whether it happens automatically. The band should sound different when personnel change.

The October 1–2 Music DNA experiments gave riffs different physical jobs. October 28 Sonoris work extended this into instrument gestures, ensemble interaction and performance. The saved Sonoris governed genre compiler v1 document explicitly connects the compiler to Polly’s Music DNA validator. DIO Market Sensorium is a separate monitoring project. This reconstruction summarizes prior discussions and specifications, not a verbatim transcript.

## Evidence and limits

The private listening build uses the saved CHAINSAW_DIPLOMACY_PIT_V5(1).wav mix, encoded as a 192 kbps MP3 with the 43 ms tail removed. This is a guest rehearsal in the existing slice. Keep the campaign opener Grunge. No external music service runs in game.

Rebuild the timing map with python3 -m scripts.export_rehearsal. The exporter reads the existing Fusion Lab host and riff schedule at 192 BPM. It collapses simultaneous events and keeps quarter-grid onsets. The vocal layer is empty. The map describes the score, not measured transients. Exact take ancestry and output-device latency are unverified. The 65 ms timing window is provisional. Audio time drives feedback. Simulation remains independent.

Next listening test — compare a clean Grunge host with one learned guest response in the same phrase. Use separate, synchronized Sonoris stems with render and timing receipts. Verify the host remains identifiable and the guest is audible. Then teach the drummer encounter with body-language cues. No live Sonoris compiler, recruiting AI, stem switching or campaign changes ship in this rehearsal.
