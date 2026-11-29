// The screenshot scenes behind ?shot=start|dimmed|breath. Each one plays the real rules
// forward from a fresh puzzle for a fixed amount of simulated time, steered by a simple
// autopilot that turns the ring toward the next star's slot, so the frame is what a real
// session looks like at that moment and the same seed always gives the same frame.

import { BREATH_IN_SECONDS, STEP } from './config.js';
import { SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

/** Seconds the title scene idles before its picture is taken. */
const START_SECONDS = 6;
/** How fast the autopilot turns the ring, degrees per second: unhurried, like a player. */
const PILOT_DEGREES_PER_SECOND = 20;
/** The longest a staged scene may simulate before giving up. */
const SCENE_LIMIT_SECONDS = 240;
const SAMPLE = 1 / 30;

function degreesToRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/** Signed turn from `from` to `to`, in (-PI, PI]. */
function angleDifference(from, to) {
  return ((((to - from) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
}

/**
 * Turn the ring toward the next unsettled star's slot: the settle point nearest ahead of the
 * ring's current angle, so the autopilot settles stars one at a time, in order, like a player.
 */
function pilotTurn(puzzle, dt) {
  let best = null;
  for (const piece of puzzle.pieces) {
    if (piece.settled) continue;
    // The ring angle at which this piece's slot lines up: ringAngle == -offset (mod 2PI).
    const target = -piece.offset;
    const ahead = angleDifference(puzzle.state.ringAngle, target);
    if (ahead <= 0) continue;
    if (best === null || ahead < best) best = ahead;
  }
  if (best === null) return 0;
  const step = degreesToRadians(PILOT_DEGREES_PER_SECOND) * dt;
  return Math.min(step, best);
}

/** Advance the puzzle in fixed steps until `count` stars have settled. */
function settleCount(puzzle, count, audio) {
  let simulated = 0;
  while (puzzle.state.settledCount < count && simulated < SCENE_LIMIT_SECONDS) {
    puzzle.step(SAMPLE, pilotTurn(puzzle, SAMPLE), false, true, audio);
    simulated += SAMPLE;
  }
}

/**
 * Set `puzzle` to the named scene (start, dimmed or breath; any other name is start) and
 * return the screen to draw over it and the breathing clock to show.
 */
export function stageShot(name, puzzle) {
  if (name !== 'dimmed' && name !== 'breath') {
    for (let index = 0; index < START_SECONDS / STEP; index += 1) {
      puzzle.step(STEP, 0, false, false, null);
    }
    return { screen: SCREEN_TITLE, breathT: 0 };
  }
  const target = name === 'breath' ? puzzle.pieces.length : 3;
  settleCount(puzzle, target, null);
  if (name !== 'breath') return { screen: SCREEN_PLAY, breathT: 0 };
  // Midway through the first slow breath in, the circle half grown, the words "breathe in…".
  return { screen: SCREEN_BREATH, breathT: BREATH_IN_SECONDS / 2 };
}
