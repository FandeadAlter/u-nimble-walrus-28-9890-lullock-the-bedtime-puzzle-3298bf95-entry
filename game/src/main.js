// Boot and the one loop: input is read every frame, the puzzle advances in fixed 1/60 s steps
// (several in a slow frame, none in a fast one), and the renderer paints what is there. The
// session moves between three screens: title, play, and the closing breathing cue.
//
// ?seed=N fixes the puzzle's offsets. ?shot=start|dimmed|breath (with &seed=N) stages that
// scene instead of running the loop, paints it twice and sets window.__shotReady for a screenshot.

import { STEP } from './config.js';
import { createRandom } from './random.js';
import { createPuzzle, EVENT_ALL_SETTLED, EVENT_SETTLE } from './puzzle.js';
import { createLullabyAudio } from './audio.js';
import { ACTION_CONFIRM, createInput } from './input.js';
import { createRenderer, SCREEN_BREATH, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { stageShot } from './shots.js';

/** The longest frame the loop catches up on; a longer stall (a hidden tab) is dropped, not replayed. */
const MAX_FRAME = 0.25;

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const audio = createLullabyAudio();
const renderer = createRenderer(canvas, seed);
let puzzle = createPuzzle(createRandom(seed));

function runShot(name) {
  const scene = stageShot(name, puzzle);
  let painted = 0;
  function paint() {
    renderer.draw(puzzle, scene.screen, { breathT: scene.breathT }, performance.now() / 1000);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas, renderer.clientToLogical);
  let screen = SCREEN_TITLE;
  let breathT = 0;
  let breathDone = false;
  let accumulator = 0;
  let last = performance.now();

  // Screen readers (and anyone watching the page's text) hear the screen changes.
  function announce(message) {
    status.textContent = message;
  }

  function beginSession() {
    puzzle = createPuzzle(createRandom(seed));
    breathT = 0;
    breathDone = false;
    accumulator = 0;
    screen = SCREEN_PLAY;
    audio.ensure();
    announce('Playing. Turn the ring slowly, and settle each star into its quiet place.');
  }

  function handleActions() {
    if (input.takeConfirm() && (screen === SCREEN_TITLE || (screen === SCREEN_BREATH && breathDone))) {
      beginSession();
    }
  }

  function step(dt) {
    if (screen === SCREEN_TITLE) {
      // The ring turns for show behind the title; nothing can settle yet.
      puzzle.step(dt, 0, false, false, null);
      return;
    }
    // The breathing cue runs on wall time in frame(), not on fixed steps: it is a clock,
    // not a puzzle, so there is nothing to step here.
    const events = puzzle.step(dt, input.takeTurn(dt), false, true, audio);
    if (events & EVENT_SETTLE) {
      announce(`A star settled. ${puzzle.state.settledCount} of ${puzzle.pieces.length} are home.`);
    }
    if (events & EVENT_ALL_SETTLED) {
      announce('All the stars are home. Breathe now.');
    }
    if (puzzle.readyToBreathe()) {
      screen = SCREEN_BREATH;
      breathT = 0;
      announce('Breathe in… breathe out…');
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleActions();
    while (accumulator >= STEP && screen !== SCREEN_BREATH) {
      step(STEP);
      accumulator -= STEP;
    }
    if (screen === SCREEN_BREATH) {
      // The breathing cue runs on wall time, not fixed steps: it is a clock, not a puzzle.
      breathT += accumulator;
      accumulator = 0;
    }
    renderer.draw(puzzle, screen, {
      breathT,
      onBreath: (amount, done) => {
        breathDone = done;
        audio.setBreath(done ? 0 : amount);
      },
    }, now / 1000);
  }

  // Leaving the tab simply lets the ring rest; nothing is timed, so nothing is lost.
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) accumulator = 0;
  });

  announce('Lullock. Press Space or click to begin.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
