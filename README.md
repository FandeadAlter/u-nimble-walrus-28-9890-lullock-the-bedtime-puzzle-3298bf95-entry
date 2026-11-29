[![make.fun](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/FandeadAlter/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95-entry/rank.svg)](https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/FandeadAlter/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95-entry/reward.svg)](https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

# Lullock — the bedtime puzzle that dims you to sleep

Entry for the make.fun bounty: https://make.fun/c/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95

## How to open it

Serve `game/` with any static HTTP server and open `index.html` in desktop Chrome. No install, no network — everything the app loads is a file under `game/`. For local play:

```sh
node serve.ts
# then open http://localhost:8080
```

## The session

One session is one slow turn of a ring around a sleeping moon. Six star pieces ride the ring; six quiet slots wait in the night sky.

1. **Begin** — click, or press Space. A soft pad of WebAudio tones fades in.
2. **Turn** — drag the ring, or hold ← →. The ring turns at a gentle pace and drifts slowly on its own. Each star drifts past its own slot in turn and settles into it with a quiet chime.
3. **Dim and quiet** — every settled star dims the scene a little more and quiets the sound a little more. The stars in the sky grow brighter as the room grows darker.
4. **Breathe** — when the last star is home, the room waits a moment, then closes on a short breathing cue: a circle swells for four seconds ("breathe in…") and shrinks for six ("breathe out…"), three breaths, then "rest well."

There is no score, no timer, no fail state and no fast action — the whole point is a calm wind-down for an adult who plays to switch off. Press Space or click at the end to begin again.

## Files

- `game/index.html` — the page; `game/src/main.js` boots the loop
- `game/src/config.js` — every tuning number and colour
- `game/src/puzzle.js` — the ring, the pieces, the settling, the dusk
- `game/src/render.js` — the sky, the sleeping moon, the ring, the breathing cue
- `game/src/audio.js` — the gentle WebAudio tones, quieting with the dusk
- `game/src/input.js` — drag and arrow keys, plus the one confirm
- `game/src/shots.js` — the staged screenshot scenes (`?shot=start|dimmed|breath`)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to `/output` and writes `dossier.json`
