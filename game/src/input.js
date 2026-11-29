// Mouse and keyboard, kept gentle: dragging the ring turns it at the pointer's own pace, the
// arrow keys turn it slowly, and space or a click is the only confirm there is.

import { CENTRE, KEY_TURN_DEGREES_PER_SECOND } from './config.js';

/** The confirm action: space, enter, or a click. */
export const ACTION_CONFIRM = 1;

export function createInput(canvas, toLogical) {
  let dragTurn = 0;
  let dragging = false;
  let lastPointerAngle = 0;
  let leftHeld = false;
  let rightHeld = false;
  let confirmQueued = false;
  let downTime = 0;
  let turnAtDown = 0;

  function pointerAngle(event) {
    const point = toLogical(event.clientX, event.clientY);
    return Math.atan2(point.y - CENTRE.y, point.x - CENTRE.x);
  }

  function angleStep(from, to) {
    let delta = to - from;
    while (delta > Math.PI) delta -= Math.PI * 2;
    while (delta < -Math.PI) delta += Math.PI * 2;
    return delta;
  }

  canvas.addEventListener('pointerdown', (event) => {
    if (event.button !== 0) return;
    dragging = true;
    lastPointerAngle = pointerAngle(event);
    downTime = performance.now();
    turnAtDown = dragTurn;
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener('pointermove', (event) => {
    if (!dragging) return;
    const angle = pointerAngle(event);
    dragTurn += angleStep(lastPointerAngle, angle);
    lastPointerAngle = angle;
  });

  function endDrag(event) {
    // A press and release that barely turned the ring is a click, not a drag: confirm.
    if (dragging && performance.now() - downTime < 400 && Math.abs(dragTurn - turnAtDown) < 0.08) {
      confirmQueued = true;
    }
    dragging = false;
  }
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (event.code === 'ArrowLeft') {
      leftHeld = true;
      event.preventDefault();
    } else if (event.code === 'ArrowRight') {
      rightHeld = true;
      event.preventDefault();
    } else if (event.code === 'Space' || event.code === 'Enter') {
      confirmQueued = true;
      event.preventDefault();
    }
  });

  window.addEventListener('keyup', (event) => {
    if (event.code === 'ArrowLeft') leftHeld = false;
    else if (event.code === 'ArrowRight') rightHeld = false;
  });

  /** The ring turn for this step, in radians: the drag since last call, plus the held keys. */
  function takeTurn(dt) {
    const keyTurn = ((rightHeld ? 1 : 0) - (leftHeld ? 1 : 0)) * (KEY_TURN_DEGREES_PER_SECOND * Math.PI / 180) * dt;
    const turn = dragTurn + keyTurn;
    dragTurn = 0;
    return turn;
  }

  /** True once if confirm was pressed since the last call; also true on a plain click. */
  function takeConfirm() {
    const value = confirmQueued;
    confirmQueued = false;
    return value;
  }

  return { takeTurn, takeConfirm, isDragging: () => dragging };
}
