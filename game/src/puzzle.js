// The puzzle itself: one ring, six star pieces, six quiet slots.
// The pieces ride the ring at fixed offsets from their slots, spread around the circle, so as
// the ring turns — slowly, by the player's hand — each piece drifts past its own slot in turn
// and settles into it with a soft chime. Nothing is timed, nothing can fail, nothing is scored:
// every settled star just dims the room a little and quiets the sound a little, until the last
// one closes the session.

import {
  BREATH_DELAY_SECONDS,
  DRIFT_DEGREES_PER_SECOND,
  PIECE_COUNT,
  RING_RADIUS,
  SETTLE_SECONDS,
  SHAPES,
  SNAP_DEGREES,
} from './config.js';

/** A settle event, for the caller to announce and chime. */
export const EVENT_SETTLE = 1;
/** Every star is home: the session is ready to close on the breathing cue. */
export const EVENT_ALL_SETTLED = 2;

const TAU = Math.PI * 2;

function degreesToRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

/** The shortest signed turn from angle `from` to angle `to`, in (-PI, PI]. */
export function angleDifference(from, to) {
  return ((((to - from) % TAU) + Math.PI * 3) % TAU) - Math.PI;
}

/**
 * Build a fresh session. `random` seeds the pieces' offsets, so one seed always stages the
 * same puzzle: each piece sits a different distance from its slot, never already home, and
 * never so close to another piece's settle point that two settle at once.
 */
export function createPuzzle(random) {
  const pieces = SHAPES.map((entry, index) => ({
    shape: entry.shape,
    colour: entry.colour,
    index,
    home: -Math.PI / 2 + (index * TAU) / PIECE_COUNT,
    offset: degreesToRadians(20 + index * 55 + (random() * 12 - 6)),
    settled: false,
    settleT: 0,
    glow: 0,
  }));
  const state = {
    ringAngle: 0,
    pieces,
    settledCount: 0,
    /** 0 at the bright start, 1 when every star is home. */
    dusk: 0,
    /** Seconds since the last star settled; the breathing cue waits a little after it. */
    quietTime: 0,
    allSettled: false,
  };

  /** Where a piece sits on the screen right now: riding the ring, or gliding into its slot. */
  function pieceAngle(piece) {
    if (!piece.settled) return piece.home + piece.offset + state.ringAngle;
    const from = piece.home + piece.offset + state.ringAngle;
    const eased = 1 - (1 - Math.min(piece.settleT / SETTLE_SECONDS, 1)) ** 2;
    return from + angleDifference(from, piece.home) * eased;
  }

  /** How near a piece is to its slot, 0 far away to 1 touching it; settled pieces read 1. */
  function pieceNearness(piece) {
    if (piece.settled) return 1;
    const distance = Math.abs(angleDifference(piece.home + piece.offset + state.ringAngle, piece.home));
    return Math.max(0, 1 - distance / degreesToRadians(35));
  }

  /**
   * Advance the session by `dt` seconds. `turn` is the radians the player turned the ring this
   * step; the ring also drifts on its own at a gentle pace unless `holdStill` is set (the title
   * screen turns the ring for show without ever settling a piece).
   */
  function step(dt, turn, holdStill, canSettle, audio) {
    let events = 0;
    const drift = holdStill ? 0 : degreesToRadians(DRIFT_DEGREES_PER_SECOND) * dt;
    const totalTurn = turn + drift;
    // A fast drag must not jump a piece clean over its slot: check the turn in small slices.
    const slice = degreesToRadians(4);
    const slices = Math.max(1, Math.ceil(Math.abs(totalTurn) / slice));
    for (let s = 0; s < slices; s += 1) {
      state.ringAngle += totalTurn / slices;
      if (!canSettle) continue;
      for (const piece of pieces) {
        if (piece.settled) continue;
        const distance = Math.abs(angleDifference(piece.home + piece.offset + state.ringAngle, piece.home));
        if (distance < degreesToRadians(SNAP_DEGREES)) {
          piece.settled = true;
          piece.settleT = 0;
          piece.glow = 1;
          state.settledCount += 1;
          state.dusk = state.settledCount / PIECE_COUNT;
          state.quietTime = 0;
          events |= EVENT_SETTLE;
          if (audio) {
            audio.chime(state.settledCount - 1);
            audio.setDusk(state.dusk);
          }
          if (state.settledCount === PIECE_COUNT) {
            state.allSettled = true;
            events |= EVENT_ALL_SETTLED;
          }
        }
      }
    }
    for (const piece of pieces) {
      if (piece.settled && piece.settleT < SETTLE_SECONDS) piece.settleT += dt;
      if (piece.glow > 0) piece.glow = Math.max(0, piece.glow - dt * 0.4);
    }
    if (state.allSettled) state.quietTime += dt;
    return events;
  }

  /** True once the last star has had its quiet moment and the breathing cue may begin. */
  function readyToBreathe() {
    return state.allSettled && state.quietTime >= BREATH_DELAY_SECONDS;
  }

  return {
    state,
    pieces,
    pieceAngle,
    pieceNearness,
    step,
    readyToBreathe,
    ringRadius: RING_RADIUS,
  };
}
