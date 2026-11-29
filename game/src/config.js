// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

export const CENTRE = { x: 640, y: 360 };

/** Radius of the ring the star pieces ride on, and of the quiet slots they settle into. */
export const RING_RADIUS = 258;

/** Radius of the sleeping moon at the centre of the ring. */
export const MOON_RADIUS = 62;

/** How many star pieces one session holds. */
export const PIECE_COUNT = 6;

/** How close, in degrees, a piece must drift to its slot before it settles on its own. */
export const SNAP_DEGREES = 9;

/** How fast the ring drifts on its own when nobody is turning it, degrees per second. */
export const DRIFT_DEGREES_PER_SECOND = 1.5;

/** How fast the arrow keys turn the ring, degrees per second. Slow on purpose. */
export const KEY_TURN_DEGREES_PER_SECOND = 14;

/** Seconds a settling piece takes to glide the last of the way into its slot. */
export const SETTLE_SECONDS = 0.7;

/** The closing breathing cue: seconds to breathe in, seconds to breathe out, how many breaths. */
export const BREATH_IN_SECONDS = 4;
export const BREATH_OUT_SECONDS = 6;
export const BREATHS = 3;

/** Seconds of quiet between the last star settling and the breathing cue. */
export const BREATH_DELAY_SECONDS = 1.5;

/** The six shapes, in the order they sit on the ring, and the soft colour each one glows. */
export const SHAPES = [
  { shape: 'star', colour: '#f7d774' },
  { shape: 'crescent', colour: '#cfd8ff' },
  { shape: 'cloud', colour: '#bfe3e8' },
  { shape: 'droplet', colour: '#a8c8f0' },
  { shape: 'leaf', colour: '#b5d9a8' },
  { shape: 'spiral', colour: '#e8b8d0' },
];

export const PALETTE = {
  skyTopBright: '#2b3350',
  skyBottomBright: '#3d4468',
  skyTopDark: '#070a1a',
  skyBottomDark: '#10142a',
  moon: '#f5eeda',
  moonHalo: 'rgba(245, 238, 218, 0.16)',
  ringTrack: 'rgba(200, 208, 235, 0.20)',
  slot: 'rgba(200, 208, 235, 0.35)',
  slotNear: 'rgba(247, 215, 116, 0.75)',
  text: '#eef1f5',
  muted: '#aab2c8',
  dimVeil: 'rgba(5, 7, 20, 0.55)',
  breathCircle: 'rgba(180, 196, 240, 0.28)',
  breathRing: 'rgba(220, 228, 255, 0.55)',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';
