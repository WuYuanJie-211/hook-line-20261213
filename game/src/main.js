// Boot and the one loop for Hook & Line: Deep Waters. Input is read every
// frame, the world advances in fixed 1/60 s steps, and the renderer paints
// what is there. ?seed=N fixes the lake; ?shot=cast|bite|reel|log stages a
// screenshot scene, paints it twice and sets window.__shotReady.

import { createRng } from './rng.js';
import { PHASE, createState, nextDay, repair, startRun, step } from './state.js';
import { createInput } from './input.js';
import { createRenderer } from './render.js';
import { stageShot } from './shots.js';
import { ensureAudio, sfx } from './audio.js';

const STEP = 1 / 60;
const MAX_FRAME = 0.25;
const BEST_KEY = 'hook-line.best';

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const state = createState(createRng(seed));
const renderer = createRenderer(canvas);

function readBest() {
  try {
    return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0;
  } catch {
    return 0;
  }
}

function saveBest(value) {
  try {
    window.localStorage.setItem(BEST_KEY, String(value));
  } catch {
    // Storage can be off in private windows: the best then lasts this visit.
  }
}

function runShot(name) {
  const scene = stageShot(name, state);
  let painted = 0;
  function paint() {
    renderer.draw(state, scene.best);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function runGame() {
  const input = createInput(canvas);
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let announcedPhase = '';

  function announce(text) {
    status.textContent = text;
  }

  function handleKeys() {
    for (const code of input.takeKeys()) {
      if (code === 'KeyR') repair(state);
      else if (code === 'KeyL') {
        if (state.phase !== PHASE.TITLE && state.phase !== PHASE.GAMEOVER) {
          state.logOpen = !state.logOpen;
          sfx.ui();
        }
      } else if (code === 'Enter') {
        if (state.logOpen) nextDay(state);
      } else if (code === 'KeyP' || code === 'Escape') {
        if (state.phase !== PHASE.TITLE && state.phase !== PHASE.GAMEOVER) {
          state.paused = !state.paused;
          announce(state.paused ? 'Paused.' : 'Fishing.');
        }
      }
    }
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleKeys();
    const pressed = input.takePressed();
    if (pressed) ensureAudio();

    if ((state.phase === PHASE.TITLE || state.phase === PHASE.GAMEOVER) && pressed) {
      startRun(state);
      announce('Fishing. Hold Space to cast.');
    } else if (state.logOpen && pressed && state.dayEnded) {
      // Clicking through the sold day starts the next one.
      nextDay(state);
    }

    let firstStep = true;
    while (accumulator >= STEP) {
      step(state, STEP, input.held(), firstStep && pressed);
      firstStep = false;
      accumulator -= STEP;
      // The personal best is a best day: bank it when a day is sold, and
      // when a run ends mid-day.
      if ((state.phase === PHASE.GAMEOVER || state.dayEnded) && state.score > best) {
        best = state.score;
        saveBest(best);
      }
    }

    if (state.phase !== announcedPhase) {
      announcedPhase = state.phase;
      if (state.phase === PHASE.BITE) announce('Bite! Press Space to hook.');
      else if (state.phase === PHASE.REELING) announce('Fish on! Hold Space to reel.');
      else if (state.phase === PHASE.GAMEOVER) announce(`Game over. Score ${state.score} dollars.`);
    }

    renderer.draw(state, best);
  }

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && state.phase !== PHASE.TITLE && state.phase !== PHASE.GAMEOVER) {
      state.paused = true;
    }
  });

  announce('Hook and Line Deep Waters. Press Space or click to start.');
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
