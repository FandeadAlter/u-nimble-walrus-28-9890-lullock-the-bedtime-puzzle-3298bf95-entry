// Everything the eye sees: the night sky, the sleeping moon, the ring and its star pieces,
// the dimming veil that deepens as stars settle, and the title and breathing screens.
// All drawing is canvas paths made here — no images, no fonts to load, nothing over the network.

import {
  BREATHS,
  BREATH_IN_SECONDS,
  BREATH_OUT_SECONDS,
  CENTRE,
  FIELD,
  FONT,
  MOON_RADIUS,
  PALETTE,
  PIECE_COUNT,
  RING_RADIUS,
} from './config.js';
import { createRandom } from './random.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_BREATH = 'breath';

/** How many stars speckle the sky, and how the breathing circle swells and shrinks. */
const STAR_COUNT = 110;
const BREATH_MIN_RADIUS = 70;
const BREATH_MAX_RADIUS = 160;

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function hexToRgb(hex) {
  const n = Number.parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function mixColour(a, b, t) {
  const ra = hexToRgb(a);
  const rb = hexToRgb(b);
  return `rgb(${Math.round(lerp(ra[0], rb[0], t))}, ${Math.round(lerp(ra[1], rb[1], t))}, ${Math.round(lerp(ra[2], rb[2], t))})`;
}

function smoothstep(t) {
  const x = Math.min(1, Math.max(0, t));
  return x * x * (3 - 2 * x);
}

/** Trace one of the six shapes, centred on (0, 0), at radius `r`. */
function traceShape(ctx, shape, r) {
  ctx.beginPath();
  if (shape === 'star') {
    for (let i = 0; i < 10; i += 1) {
      const radius = i % 2 === 0 ? r : r * 0.45;
      const angle = -Math.PI / 2 + (i * Math.PI) / 5;
      const x = Math.cos(angle) * radius;
      const y = Math.sin(angle) * radius;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
  } else if (shape === 'crescent') {
    ctx.arc(0, 0, r, Math.PI * 0.15, Math.PI * 1.35);
    ctx.arc(r * 0.45, -r * 0.25, r * 0.82, Math.PI * 1.3, Math.PI * 0.2, true);
    ctx.closePath();
  } else if (shape === 'cloud') {
    ctx.arc(-r * 0.45, r * 0.15, r * 0.45, 0, Math.PI * 2);
    ctx.arc(0, -r * 0.3, r * 0.55, 0, Math.PI * 2);
    ctx.arc(r * 0.5, r * 0.15, r * 0.45, 0, Math.PI * 2);
    ctx.closePath();
  } else if (shape === 'droplet') {
    ctx.moveTo(0, -r);
    ctx.bezierCurveTo(r * 0.75, -r * 0.1, r * 0.6, r * 0.75, 0, r * 0.75);
    ctx.bezierCurveTo(-r * 0.6, r * 0.75, -r * 0.75, -r * 0.1, 0, -r);
    ctx.closePath();
  } else if (shape === 'leaf') {
    ctx.moveTo(0, -r);
    ctx.quadraticCurveTo(r * 0.9, -r * 0.2, 0, r);
    ctx.quadraticCurveTo(-r * 0.9, -r * 0.2, 0, -r);
    ctx.closePath();
  } else {
    // spiral: a slow curl, drawn as an arc that winds inward.
    ctx.arc(0, 0, r, 0, Math.PI * 1.6);
    ctx.arc(0, 0, r * 0.6, Math.PI * 1.6, Math.PI * 3.1);
    ctx.arc(0, 0, r * 0.28, Math.PI * 3.1, Math.PI * 4.4);
  }
}

export function createRenderer(canvas, seed) {
  const ctx = canvas.getContext('2d');
  const random = createRandom(seed ^ 0x9e3779b9);
  const stars = [];
  for (let i = 0; i < STAR_COUNT; i += 1) {
    stars.push({
      x: random() * FIELD.width,
      y: random() * FIELD.height,
      r: 0.6 + random() * 1.3,
      phase: random() * Math.PI * 2,
      speed: 0.4 + random() * 0.8,
    });
  }
  let scale = 1;
  let offsetX = 0;
  let offsetY = 0;

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = canvas.clientWidth;
    const h = canvas.clientHeight;
    canvas.width = Math.max(1, Math.round(w * dpr));
    canvas.height = Math.max(1, Math.round(h * dpr));
    scale = Math.min(canvas.width / FIELD.width, canvas.height / FIELD.height);
    offsetX = (canvas.width - FIELD.width * scale) / 2;
    offsetY = (canvas.height - FIELD.height * scale) / 2;
  }

  /** A browser (client) point turned into playfield coordinates. */
  function clientToLogical(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const px = (clientX - rect.left) * dpr;
    const py = (clientY - rect.top) * dpr;
    return { x: (px - offsetX) / scale, y: (py - offsetY) / scale };
  }

  function drawSky(dusk, now) {
    const gradient = ctx.createLinearGradient(0, 0, 0, FIELD.height);
    gradient.addColorStop(0, mixColour(PALETTE.skyTopBright, PALETTE.skyTopDark, dusk));
    gradient.addColorStop(1, mixColour(PALETTE.skyBottomBright, PALETTE.skyBottomDark, dusk));
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, FIELD.width, FIELD.height);
    for (const star of stars) {
      const twinkle = 0.75 + 0.25 * Math.sin(now * star.speed + star.phase);
      ctx.globalAlpha = (0.22 + dusk * 0.6) * twinkle;
      ctx.fillStyle = '#e8ecff';
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  function drawMoon(dusk) {
    const halo = ctx.createRadialGradient(CENTRE.x, CENTRE.y, MOON_RADIUS * 0.4, CENTRE.x, CENTRE.y, MOON_RADIUS * 2.4);
    halo.addColorStop(0, PALETTE.moonHalo);
    halo.addColorStop(1, 'rgba(245, 238, 218, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, MOON_RADIUS * 2.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1 - dusk * 0.25;
    ctx.fillStyle = PALETTE.moon;
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, MOON_RADIUS, 0, Math.PI * 2);
    ctx.fill();
    // A sleeping face: two closed eyes and a small, soft smile.
    ctx.strokeStyle = 'rgba(90, 84, 66, 0.75)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(CENTRE.x - 22, CENTRE.y - 6, 10, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CENTRE.x + 22, CENTRE.y - 6, 10, Math.PI * 0.15, Math.PI * 0.85);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y + 16, 12, Math.PI * 0.2, Math.PI * 0.8);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  function drawSlots(puzzle) {
    ctx.lineWidth = 2;
    for (const piece of puzzle.pieces) {
      const near = puzzle.pieceNearness(piece);
      const x = CENTRE.x + Math.cos(piece.home) * puzzle.ringRadius;
      const y = CENTRE.y + Math.sin(piece.home) * puzzle.ringRadius;
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = near > 0.45 ? PALETTE.slotNear : PALETTE.slot;
      ctx.globalAlpha = 0.35 + near * 0.55;
      traceShape(ctx, piece.shape, 30);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }

  function drawPieces(puzzle) {
    for (const piece of puzzle.pieces) {
      const angle = puzzle.pieceAngle(piece);
      const x = CENTRE.x + Math.cos(angle) * puzzle.ringRadius;
      const y = CENTRE.y + Math.sin(angle) * puzzle.ringRadius;
      const near = puzzle.pieceNearness(piece);
      ctx.save();
      ctx.translate(x, y);
      if (piece.glow > 0 || near > 0.15) {
        const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 62);
        glow.addColorStop(0, piece.colour);
        glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
        ctx.globalAlpha = 0.18 + piece.glow * 0.35 + near * 0.15;
        ctx.fillStyle = glow;
        ctx.beginPath();
        ctx.arc(0, 0, 62, 0, Math.PI * 2);
        ctx.fill();
        ctx.globalAlpha = 1;
      }
      ctx.fillStyle = piece.colour;
      ctx.globalAlpha = piece.settled ? 0.95 : 0.9;
      traceShape(ctx, piece.shape, 26);
      ctx.fill();
      ctx.globalAlpha = 1;
      ctx.restore();
    }
  }

  function drawRingTrack() {
    ctx.strokeStyle = PALETTE.ringTrack;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(CENTRE.x, CENTRE.y, RING_RADIUS, 0, Math.PI * 2);
    ctx.stroke();
  }

  function drawProgressDots(settledCount) {
    const spacing = 26;
    const startX = CENTRE.x - ((PIECE_COUNT - 1) * spacing) / 2;
    for (let i = 0; i < PIECE_COUNT; i += 1) {
      const x = startX + i * spacing;
      ctx.beginPath();
      ctx.arc(x, 42, 6, 0, Math.PI * 2);
      if (i < settledCount) {
        ctx.fillStyle = '#f7d774';
        ctx.fill();
      } else {
        ctx.strokeStyle = PALETTE.muted;
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }
  }

  function drawHint(text, alpha) {
    ctx.globalAlpha = alpha;
    ctx.fillStyle = PALETTE.text;
    ctx.font = `300 19px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(text, CENTRE.x, 692);
    ctx.globalAlpha = 1;
  }

  function drawTitle(dusk) {
    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    ctx.font = `300 84px ${FONT}`;
    ctx.fillText('Lullock', CENTRE.x, 128);
    ctx.font = `300 24px ${FONT}`;
    ctx.globalAlpha = 0.85;
    ctx.fillText('the bedtime puzzle that dims you to sleep', CENTRE.x, 168);
    ctx.globalAlpha = 1;
    ctx.font = `300 20px ${FONT}`;
    ctx.fillStyle = PALETTE.muted;
    ctx.fillText('turn the ring, slowly · settle each star into its quiet place', CENTRE.x, 636);
    ctx.fillText('no score · no timer · nothing to win', CENTRE.x, 664);
    ctx.fillStyle = PALETTE.text;
    ctx.font = `400 22px ${FONT}`;
    ctx.globalAlpha = 0.7 + 0.3 * Math.sin(performance.now() / 900);
    ctx.fillText('click or press space to begin', CENTRE.x, 700);
    ctx.globalAlpha = 1;
  }

  /** The closing breathing cue: one slow circle, in for four, out for six, three times. */
  function drawBreath(breathT) {
    const cycle = BREATH_IN_SECONDS + BREATH_OUT_SECONDS;
    const breathIndex = Math.floor(breathT / cycle);
    const done = breathIndex >= BREATHS;
    const within = done ? cycle : breathT % cycle;
    const inhaling = within < BREATH_IN_SECONDS;
    const amount = done
      ? 0
      : inhaling
        ? smoothstep(within / BREATH_IN_SECONDS)
        : 1 - smoothstep((within - BREATH_IN_SECONDS) / BREATH_OUT_SECONDS);
    const radius = lerp(BREATH_MIN_RADIUS, BREATH_MAX_RADIUS, amount);

    ctx.textAlign = 'center';
    ctx.fillStyle = PALETTE.text;
    if (!done) {
      const glow = ctx.createRadialGradient(CENTRE.x, CENTRE.y, 10, CENTRE.x, CENTRE.y, radius * 1.6);
      glow.addColorStop(0, PALETTE.breathCircle);
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(CENTRE.x, CENTRE.y, radius * 1.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = PALETTE.breathRing;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(CENTRE.x, CENTRE.y, radius, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = PALETTE.text;
      ctx.font = `300 40px ${FONT}`;
      ctx.fillText(inhaling ? 'breathe in…' : 'breathe out…', CENTRE.x, CENTRE.y + radius + 72);
      ctx.font = `300 19px ${FONT}`;
      ctx.globalAlpha = 0.75;
      ctx.fillText('slow breaths · three of them', CENTRE.x, 96);
      ctx.globalAlpha = 1;
      for (let i = 0; i < BREATHS; i += 1) {
        ctx.beginPath();
        ctx.arc(CENTRE.x - 26 + i * 26, 128, 5, 0, Math.PI * 2);
        if (i < breathIndex) {
          ctx.fillStyle = '#f7d774';
          ctx.fill();
        } else {
          ctx.strokeStyle = PALETTE.muted;
          ctx.lineWidth = 1.5;
          ctx.stroke();
        }
      }
    } else {
      ctx.font = `300 56px ${FONT}`;
      ctx.fillText('rest well.', CENTRE.x, CENTRE.y - 8);
      ctx.font = `300 20px ${FONT}`;
      ctx.globalAlpha = 0.8;
      ctx.fillText('the night is yours now · press space or click to begin again', CENTRE.x, CENTRE.y + 40);
      ctx.globalAlpha = 1;
    }
    return { amount, done };
  }

  /**
   * Paint one frame. `view` carries the screen and the breathing clock; `now` is seconds,
   * for the stars' slow twinkle.
   */
  function draw(puzzle, screen, view, now) {
    resize();
    const dusk = screen === SCREEN_BREATH ? 1 : puzzle.state.dusk;
    ctx.setTransform(scale, 0, 0, scale, offsetX, offsetY);
    drawSky(dusk, now);
    if (screen === SCREEN_BREATH) {
      const breath = drawBreath(view.breathT);
      if (view.onBreath) view.onBreath(breath.amount, breath.done);
      return;
    }
    drawMoon(dusk);
    drawRingTrack();
    drawSlots(puzzle);
    drawPieces(puzzle);
    // The veil: the room itself grows darker as the stars settle.
    if (dusk > 0) {
      ctx.fillStyle = PALETTE.dimVeil;
      ctx.globalAlpha = dusk;
      ctx.fillRect(0, 0, FIELD.width, FIELD.height);
      ctx.globalAlpha = 1;
    }
    drawProgressDots(puzzle.state.settledCount);
    if (screen === SCREEN_TITLE) {
      drawTitle(dusk);
    } else {
      const hintAlpha = (1 - dusk * 0.55) * 0.85;
      drawHint(
        puzzle.state.allSettled ? 'all the stars are home · breathe…' : 'drag the ring to turn it · or hold ← →',
        hintAlpha,
      );
    }
  }

  return { draw, resize, clientToLogical };
}
