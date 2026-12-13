// Keyboard and mouse input. Space (or a held mouse button / touch) is the one
// action the whole game hangs on; R repairs, L opens the catch log, Enter
// starts the next day and P pauses. Presses are edge-triggered per step.

export function createInput(canvas) {
  const held = { action: false };
  const pressedQueue = [];
  const keyQueue = [];

  function pressAction() {
    if (!held.action) pressedQueue.push(true);
    held.action = true;
  }
  function releaseAction() {
    held.action = false;
  }

  window.addEventListener('keydown', (event) => {
    if (event.code === 'Space') {
      event.preventDefault();
      if (!event.repeat) pressAction();
    } else if (!event.repeat) {
      keyQueue.push(event.code);
    }
  });
  window.addEventListener('keyup', (event) => {
    if (event.code === 'Space') releaseAction();
  });
  canvas.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    pressAction();
  });
  window.addEventListener('pointerup', releaseAction);
  window.addEventListener('blur', releaseAction);

  return {
    held: () => held.action,
    takePressed: () => pressedQueue.splice(0).length > 0,
    takeKeys: () => keyQueue.splice(0),
  };
}
