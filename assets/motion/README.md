# Rat Hole R3 sprite atlas guide

Each transparent PNG has four columns, 192 × 160 pixels per frame. Anchor at bottom center. Flip horizontally for left-facing combat. Phaser displays the fighters at 82% scale and the background band at 59%.

| Sheet | Rows from top | Columns from left |
| --- | --- | --- |
| polly.png | Walk, sprint, light attacks, guitar | Walk and sprint each cycle through four frames. Light uses guard, jab, cross, kick. Heavy uses ready, overhead, swing, follow-through. |
| react.png | Polly, Glam, Punk, Prog | Guard, recoil, doubled over, down |
| strike.png | Glam, Punk, Prog | Anticipation, contact, extension, recovery |
| band.png | Drummer, bassist, guitarist, vocalist | Four performance poses per musician |

The band plays along as scenery. When music is paused it moves to a fallback pulse. The combat renderer uses simulation phase to choose the attack pose, and damage events to trigger impact particles. The older rivals.png sheet remains in use for enemy walking.
