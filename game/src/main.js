// Boot and the one loop for Hook & Line: Deep Waters. Input is read every
// frame, the world advances in fixed 1/60 s steps, and the renderer paints
// what is there. Keys 1-4 pick a spot, B opens the tackle shop, L the
// logbook, 5-0 buy tackle while the shop is up, and clicks land on the
// spot tabs and shop rows. ?seed=N fixes the lake; ?shot=cast|bite|reel|log
// stages a screenshot scene, paints it twice and sets window.__shotReady.

import { createRng } from './rng.js';
import { PHASE, buyBait, buyRod, createState, nextDay, repair, setSpot, startRun, step } from './state.js';
import { BAITS, RODS, SPOTS } from './species.js';
import { createInput } from './input.js';
import { createRenderer, shopRows, spotTabRects } from './render.js';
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

function hit(rect, x, y) {
  return x >= rect.x && x <= rect.x + rect.w && y >= rect.y && y <= rect.y + rect.h;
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
      else if (code.startsWith('Digit')) {
        const digit = code.slice(5);
        const spotIndex = SPOTS.findIndex((s) => s.key === digit);
        if (spotIndex >= 0 && !state.logOpen) setSpot(state, SPOTS[spotIndex].id);
        else if (state.logOpen) {
          const buyIndex = ['5', '6', '7', '8', '9', '0'].indexOf(digit);
          if (buyIndex >= 0 && buyIndex < RODS.length) buyRod(state, RODS[buyIndex].id);
          else if (buyIndex >= RODS.length) buyBait(state, BAITS[buyIndex - RODS.length].id);
        }
      } else if (code === 'KeyB') {
        if (state.phase === PHASE.IDLE || state.logOpen) {
          state.logOpen = !state.logOpen;
          sfx.ui();
        }
      } else if (code === 'KeyL') {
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

  // Clicks on spot tabs and shop rows are consumed here so the same press
  // does not also start a cast or skip the sold day.
  function handleClicks() {
    let consumed = false;
    for (const click of input.takeClicks()) {
      if (state.logOpen) {
        for (const row of shopRows(state)) {
          if (!hit(row, click.x, click.y)) continue;
          consumed = true;
          if (row.action === 'rod') buyRod(state, row.id);
          else if (row.action === 'bait') buyBait(state, row.id);
          else if (row.action === 'repair') repair(state);
          else if (row.action === 'nextday') nextDay(state);
        }
      } else if (state.phase === PHASE.IDLE) {
        for (const rect of spotTabRects()) {
          if (hit(rect, click.x, click.y)) {
            setSpot(state, rect.spotId);
            consumed = true;
          }
        }
      }
    }
    return consumed;
  }

  function frame(now) {
    requestAnimationFrame(frame);
    accumulator += Math.min((now - last) / 1000, MAX_FRAME);
    last = now;
    handleKeys();
    const clickConsumed = handleClicks();
    const pressed = input.takePressed() && !clickConsumed;
    if (pressed) ensureAudio();

    if ((state.phase === PHASE.TITLE || state.phase === PHASE.GAMEOVER) && pressed) {
      startRun(state);
      announce('Fishing. Hold Space to cast.');
    } else if (state.logOpen && pressed && state.dayEnded) {
      // Space (not a shop click) clicks through the sold day.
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
