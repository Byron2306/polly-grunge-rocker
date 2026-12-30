# R17A + B · Breakdown

Play Story to start with Jax, or bring your saved lineup into a district. The first two strikes must connect. You can tap all three keys quickly or queue the finisher during the cross. Follow the pink chain timer above the arena.

| Input | Result |
| --- | --- |
| J J J | Pit Sweep catches a second lane within 51 pixels. |
| J J K | Breakdown extends the equipped guitar's reach. With BAND ready, each active supporter answers once. |
| Direction + Space or Dodge | Slip for 180 ms. Neutral steps backwards. Cancel recovery after a strike. Recharge takes 950 ms. |
| J or K after evading a hit | Counter the attacker within 760 ms. You can queue the counter during the slip. |
| J or K at NOW | A timed hit grants brief protection. Sonoris Live can answer on the next phrase with Auto enabled. |

Breakdown works with any lineup. The drummer strikes first, then Dex, the rhythm guitarist and Finn if present. The band can switch to a surviving enemy within 360 pixels. Finn extends protection. The band recharges for 4.9 seconds. Existing rivalry moves still trigger independently. The seven hits in a full chain require a surviving target or nearby reinforcements. Solo Polly keeps the empowered smash.

The follow-ups use a 156.25 ms subdivision shared by the 96 and 192 BPM tracks. Damage, hit-stop, movement, recovery and counters use simulation time. Pausing music leaves combat playable. Each performer has a distinct sequence using the existing sprite sheets. Onstage performers stay on their risers. No changes to campaign saves.

Run npm test and npm run build. Building the self-contained game requires esbuild on PATH and python3 scripts/standalone.py.
