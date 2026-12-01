# Emberhollow — a survival game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Dhims97/survival-game/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Dhims97/survival-game/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Gather by day, build by dusk, endure the night. You are Ash, a wanderer with
a lantern, alone in a hollow where the sun is safe and the dark is not. Chop
trees, mine rocks, pick berries and cut fiber — then turn them into torches,
campfires, palisades and snares before the shade wolves come hunting.

An original game: hand-written engine, procedural art, and synthesized
WebAudio sound. No libraries, no network requests, no copied assets.

## How to play

1. **Day is for gathering.** Walk up to a pine, a rock, a berry bush or a
   tuft of fiber grass and press **E** (or click) to swing the axe. Trees give
   wood, rocks give stone, bushes give berries, grass gives fiber.
2. **Dusk is for building.** Press **1–4** to craft: a **torch** (light and
   warmth you carry), a **campfire** (light, warmth, cooking — shades will
   not come near it), a **palisade wall** (wolves must chew through it), a
   **snare** (catches a rabbit while you do other things).
3. **Night belongs to the shades.** Shade wolves hunt in the dark and grow
   more numerous every night. Stay near firelight, keep a wall between you
   and them, and drive them off with the axe — each one leaves a pelt.
4. **Stay alive.** Hunger drains as you walk and sprint; warmth drains at
   night unless you carry a torch or stand by a fire. Eat berries (**Q**) or
   cook raw meat at a campfire and eat the meal (**F**) — a cooked meal also
   heals. If health, hunger or warmth hits zero, the hollow keeps you.

## The day-night rhythm

A full day lasts 3 minutes: dawn, a long day, dusk, then night. Surviving a
night earns a new day — and a harder night after it. Rain rolls in and out,
clouds drift shadows across the grass, and fireflies rise when the dark comes.

## Controls

- **WASD / arrows** — move. **Shift** — sprint (drains hunger faster).
- **Mouse** — aim; **click / Space** — swing the axe.
- **E** — gather what is near, or cook at a campfire.
- **Q** — eat a berry. **F** — eat cooked meat.
- **1–4** — craft torch, campfire, palisade wall, snare.
- **P** — pause. **R** — restart. **M** — mute.

## Running it

No build step. Serve `game/` with any static server (for example
`node serve.ts`, then open http://localhost:8080) and play in desktop Chrome.
