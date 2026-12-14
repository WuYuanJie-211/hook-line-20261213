// Game state and rules for Hook & Line: Deep Waters. One day lasts 240
// seconds and runs dawn to night; hold to charge a cast, hook on the dunk,
// then reel against the tension bar. Three line snaps are survivable, the
// fourth ends the run. Weather turns every 60 seconds, a daily bonus
// species pays double for its first three catches, consecutive catches
// build a combo price multiplier, and the wallet buys better rods, better
// bait and line repairs at four fishing spots.

import { BAITS, RODS, SPECIES, baitById, biteWait, priceFor, rodById, rollSpecies, rollWeight, speciesById, spotById } from './species.js';
import { sfx } from './audio.js';

export const DAY_SECONDS = 240;
export const MAX_SNAPS = 3;
export const REPAIR_COST = 500;
export const WEATHERS = ['calm', 'windy', 'storm'];
export const WEATHER_SECONDS = 60;
export const DAY_PHASES = ['dawn', 'noon', 'dusk', 'night'];

export const PHASE = {
  TITLE: 'title',
  IDLE: 'idle',
  CHARGING: 'charging',
  FLYING: 'flying',
  WAITING: 'waiting',
  BITE: 'bite',
  REELING: 'reeling',
  CAUGHT: 'caught',
  GAMEOVER: 'gameover',
};

export function createState(rng) {
  const state = {
    rng,
    phase: PHASE.TITLE,
    paused: false,
    logOpen: false,
    day: 1,
    dayTime: DAY_SECONDS,
    weatherIndex: 0,
    weatherTime: 0,
    // money is the wallet: it carries across days and pays for tackle and
    // repairs. score is today's earnings: it resets every morning.
    money: 0,
    score: 0,
    catchCount: 0,
    biggestKg: 0,
    biggestName: '',
    snapsUsed: 0,
    bonusId: 'perch',
    bonusLeft: 3,
    log: {},
    // Depth systems: the spot being fished, the tackle owned and equipped,
    // and the combo streak of consecutive catches.
    spotId: 'dock',
    ownedRods: { bamboo: true },
    rodId: 'bamboo',
    ownedBaits: { worm: true },
    baitId: 'worm',
    comboStreak: 0,
    bestComboStreak: 0,
    power: 0,
    powerDir: 1,
    castT: 0,
    castFrom: { x: 318, y: 300 },
    castTo: { x: 820, y: 398 },
    depth: 0,
    bobber: { x: 820, y: 398, dip: 0 },
    waitTime: 0,
    waitTotal: 0,
    teases: [],
    biteTime: 0,
    biteWindow: 1,
    current: null,
    tension: 0,
    progress: 0,
    redTime: 0,
    slackTime: 0,
    surge: 0,
    surgeTime: 0,
    fishPos: { x: 820, y: 430 },
    message: '',
    messageTime: 0,
    toast: null,
    particles: [],
    ripples: [],
    animTime: 0,
    reelTickTime: 0,
    dayEnded: false,
  };
  resetLog(state);
  pickBonus(state);
  return state;
}

function resetLog(state) {
  state.log = {};
  for (const s of SPECIES) state.log[s.id] = { count: 0, best: 0, subtotal: 0 };
}

function pickBonus(state) {
  const pool = SPECIES.filter((s) => s.rarity >= 3);
  state.bonusId = state.rng.pick(pool).id;
  state.bonusLeft = 3;
}

export function weather(state) {
  return WEATHERS[state.weatherIndex % WEATHERS.length];
}

/** Seconds of the day already fished: the clock every other system reads. */
export function elapsed(state) {
  return DAY_SECONDS - state.dayTime;
}

/** Dawn, noon, dusk, night: four 60-second quarters of the day. */
export function dayPhase(state) {
  return DAY_PHASES[Math.min(3, Math.floor(elapsed(state) / 60))];
}

export function spot(state) {
  return spotById(state.spotId);
}

export function rod(state) {
  return rodById(state.rodId);
}

export function bait(state) {
  return baitById(state.baitId);
}

/** Combo price multiplier: +0.1 per consecutive catch, capped at x1.5. */
export function comboMult(state) {
  return Math.min(1.5, 1 + 0.1 * state.comboStreak);
}

export function bestComboMult(state) {
  return Math.min(1.5, 1 + 0.1 * state.bestComboStreak);
}

export function startRun(state) {
  state.day = 1;
  state.money = 0;
  state.score = 0;
  state.catchCount = 0;
  state.biggestKg = 0;
  state.biggestName = '';
  state.snapsUsed = 0;
  state.spotId = 'dock';
  state.ownedRods = { bamboo: true };
  state.rodId = 'bamboo';
  state.ownedBaits = { worm: true };
  state.baitId = 'worm';
  state.comboStreak = 0;
  state.bestComboStreak = 0;
  state.dayEnded = false;
  startDay(state);
}

export function startDay(state) {
  state.dayTime = DAY_SECONDS;
  state.weatherIndex = 0;
  state.weatherTime = 0;
  state.dayEnded = false;
  // Today resets each morning; the wallet, the tackle, the chosen spot and
  // the line's snap count carry over until a repair is bought.
  state.score = 0;
  state.catchCount = 0;
  state.comboStreak = 0;
  state.bestComboStreak = 0;
  resetLog(state);
  pickBonus(state);
  toIdle(state);
}

export function nextDay(state) {
  state.day += 1;
  state.logOpen = false;
  startDay(state);
  setMessage(state, `Day ${state.day} — dawn breaks over ${spot(state).name}.`);
}

function toIdle(state) {
  state.phase = PHASE.IDLE;
  state.current = null;
  state.depth = 0;
  state.tension = 0;
  state.progress = 0;
  state.redTime = 0;
  state.slackTime = 0;
  state.power = 0;
}

function setMessage(state, text) {
  state.message = text;
  state.messageTime = 3.2;
}

export function setSpot(state, spotId) {
  if (state.phase !== PHASE.IDLE) return false;
  state.spotId = spotId;
  sfx.ui();
  setMessage(state, `${spot(state).name} — ${spotBlurb(spotId)}`);
  return true;
}

function spotBlurb(spotId) {
  if (spotId === 'lily') return 'shallow pads, panfish and a golden rumour.';
  if (spotId === 'deep') return 'dark water, walleye and worse below.';
  if (spotId === 'moon') return 'the reef wakes at dusk.';
  return 'balanced water off the old boards.';
}

export function splashAt(state, x, y, count = 16, spread = 130) {
  for (let i = 0; i < count; i += 1) {
    const a = state.rng.range(-Math.PI * 0.85, -Math.PI * 0.15);
    const v = state.rng.range(50, spread);
    state.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v,
      life: state.rng.range(0.3, 0.7),
      age: 0,
      size: state.rng.range(1.5, 3.5),
    });
  }
  state.ripples.push({ x, y, age: 0, life: 1.4 });
}

function beginCast(state) {
  // Depth is power against the spot's deepest water: a full cast at Lily
  // Bay still lands in the shallows.
  state.depth = Math.round(state.power * spot(state).depthCap * 10) / 10;
  const drift = weather(state) === 'windy' ? state.rng.range(30, 90) : weather(state) === 'storm' ? state.rng.range(50, 130) : state.rng.range(-8, 8);
  const targetX = 430 + state.power * 640 + drift;
  state.castTo = { x: Math.min(1180, Math.max(440, targetX)), y: 398 };
  state.castFrom = { x: 318, y: 300 };
  state.castT = 0;
  state.phase = PHASE.FLYING;
  sfx.cast();
}

function landCast(state) {
  state.bobber.x = state.castTo.x;
  state.bobber.y = 398;
  state.bobber.dip = 0;
  const species = rollSpecies(state.rng, state.depth, spot(state), dayPhase(state), bait(state));
  const kg = rollWeight(state.rng, species);
  state.current = { species, kg };
  state.waitTotal = biteWait(state.rng, species, bait(state));
  state.waitTime = 0;
  state.teases = [];
  const teaseCount = state.rng.int(1, 3);
  for (let i = 0; i < teaseCount; i += 1) {
    state.teases.push({ at: state.waitTotal * state.rng.range(0.25, 0.85), done: false });
  }
  state.phase = PHASE.WAITING;
  splashAt(state, state.bobber.x, 398, 14, 110);
  sfx.splash();
}

function startBite(state) {
  const storm = weather(state) === 'storm';
  state.biteWindow = state.current.species.window * (storm ? 0.5 : 1);
  state.biteTime = 0;
  state.phase = PHASE.BITE;
  state.bobber.dip = 1;
  state.ripples.push({ x: state.bobber.x, y: 398, age: 0, life: 1.2 });
  sfx.bite();
}

function hookFish(state) {
  state.phase = PHASE.REELING;
  state.tension = 30;
  state.progress = 0.05;
  state.redTime = 0;
  state.slackTime = 0;
  state.surgeTime = 0.6;
  state.fishPos = { x: state.bobber.x, y: 440 };
  splashAt(state, state.bobber.x, 400, 20, 160);
  sfx.hook();
  setMessage(state, `Hooked a ${state.current.species.name}! Ease off in the red.`);
}

function breakCombo(state) {
  state.comboStreak = 0;
}

function snapLine(state) {
  state.snapsUsed += 1;
  breakCombo(state);
  sfx.snap();
  splashAt(state, state.fishPos.x, 400, 10, 90);
  if (state.snapsUsed > MAX_SNAPS) {
    state.phase = PHASE.GAMEOVER;
    sfx.over();
    setMessage(state, 'The line gave out for good.');
    return;
  }
  setMessage(state, `Line snapped! ${MAX_SNAPS + 1 - state.snapsUsed} snap${MAX_SNAPS + 1 - state.snapsUsed === 1 ? '' : 's'} left. Press R to repair for $${REPAIR_COST}.`);
  toIdle(state);
}

function escapeFish(state, reason) {
  breakCombo(state);
  sfx.escape();
  setMessage(state, reason);
  toIdle(state);
}

function landFish(state) {
  const { species, kg } = state.current;
  let price = priceFor(species, kg);
  let bonus = false;
  if (species.id === state.bonusId && state.bonusLeft > 0) {
    price *= 2;
    bonus = true;
    state.bonusLeft -= 1;
  }
  // The combo multiplier the streak had earned before this catch prices it;
  // landing the fish then extends the streak for the next one.
  const mult = comboMult(state);
  price = Math.round(price * mult);
  state.comboStreak += 1;
  state.bestComboStreak = Math.max(state.bestComboStreak, state.comboStreak);
  state.money += price;
  state.score += price;
  state.catchCount += 1;
  if (kg > state.biggestKg) {
    state.biggestKg = kg;
    state.biggestName = species.name;
  }
  const row = state.log[species.id];
  row.count += 1;
  row.best = Math.max(row.best, kg);
  row.subtotal += price;
  state.toast = { species, kg, price, bonus, mult, age: 0 };
  state.phase = PHASE.CAUGHT;
  state.messageTime = 0;
  state.caughtTime = 0;
  splashAt(state, 360, 400, 22, 170);
  sfx.caught();
  sfx.coin();
}

export function dayWorth(state) {
  return SPECIES.reduce((sum, s) => sum + state.log[s.id].subtotal, 0);
}

export function repair(state) {
  if (state.snapsUsed > 0 && state.money >= REPAIR_COST) {
    state.money -= REPAIR_COST;
    state.snapsUsed -= 1;
    sfx.coin();
    setMessage(state, 'Line repaired. Good as new.');
    return true;
  }
  return false;
}

/** Buy (or equip) a rod. Returns true when the purchase or equip went through. */
export function buyRod(state, rodId) {
  const item = rodById(rodId);
  if (state.ownedRods[rodId]) {
    state.rodId = rodId;
    sfx.ui();
    return true;
  }
  if (state.money < item.price) return false;
  state.money -= item.price;
  state.ownedRods[rodId] = true;
  state.rodId = rodId;
  sfx.coin();
  setMessage(state, `${item.name} equipped — ${item.blurb}.`);
  return true;
}

/** Buy (or equip) bait. Returns true when the purchase or equip went through. */
export function buyBait(state, baitId) {
  const item = baitById(baitId);
  if (state.ownedBaits[baitId]) {
    state.baitId = baitId;
    sfx.ui();
    return true;
  }
  if (state.money < item.price) return false;
  state.money -= item.price;
  state.ownedBaits[baitId] = true;
  state.baitId = baitId;
  sfx.coin();
  setMessage(state, `${item.name} on the hook — ${item.blurb}.`);
  return true;
}

/** held: Space/mouse currently down. pressed: went down this step. */
export function step(state, dt, held, pressed) {
  state.animTime += dt;
  if (state.messageTime > 0) state.messageTime -= dt;
  if (state.toast) {
    state.toast.age += dt;
    if (state.toast.age > 2.6) state.toast = null;
  }
  updateParticles(state, dt);

  if (state.phase === PHASE.TITLE || state.phase === PHASE.GAMEOVER || state.paused || state.logOpen) return;

  // Day clock and weather only run while fishing.
  state.dayTime -= dt;
  state.weatherTime += dt;
  if (state.weatherTime >= WEATHER_SECONDS) {
    state.weatherTime = 0;
    state.weatherIndex = (state.weatherIndex + 1) % WEATHERS.length;
    setMessage(state, weather(state) === 'storm' ? 'A storm rolls in — bite windows halve!' : weather(state) === 'windy' ? 'The wind picks up — casts drift right.' : 'The lake settles back to calm.');
  }
  if (state.dayTime <= 0) {
    state.dayTime = 0;
    state.dayEnded = true;
    state.logOpen = true;
    toIdle(state);
    setMessage(state, `Day ${state.day} complete — the catch is sold.`);
    return;
  }

  if (state.phase === PHASE.IDLE) {
    if (pressed) {
      state.phase = PHASE.CHARGING;
      state.power = 0;
      state.powerDir = 1;
    }
  } else if (state.phase === PHASE.CHARGING) {
    state.power += state.powerDir * dt * 0.85;
    if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
    if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
    if (!held) beginCast(state);
  } else if (state.phase === PHASE.FLYING) {
    state.castT += dt * 1.7;
    if (state.castT >= 1) landCast(state);
  } else if (state.phase === PHASE.WAITING) {
    state.waitTime += dt;
    state.bobber.dip = Math.max(0, state.bobber.dip - dt * 3);
    for (const tease of state.teases) {
      if (!tease.done && state.waitTime >= tease.at) {
        tease.done = true;
        state.bobber.dip = 0.55;
        state.ripples.push({ x: state.bobber.x, y: 398, age: 0, life: 0.9 });
        sfx.tease();
      }
    }
    if (pressed) {
      escapeFish(state, 'Too eager — you yanked the bait away.');
    } else if (state.waitTime >= state.waitTotal) {
      startBite(state);
    }
  } else if (state.phase === PHASE.BITE) {
    state.biteTime += dt;
    if (pressed) hookFish(state);
    else if (state.biteTime >= state.biteWindow) escapeFish(state, 'The fish spat the hook. Watch for the dunk!');
  } else if (state.phase === PHASE.REELING) {
    stepReel(state, dt, held);
  } else if (state.phase === PHASE.CAUGHT) {
    state.caughtTime = (state.caughtTime || 0) + dt;
    if (state.caughtTime > 1.6 || pressed) toIdle(state);
  }
}

function stepReel(state, dt, held) {
  const species = state.current.species;
  const gear = rod(state);
  state.surgeTime -= dt;
  if (state.surgeTime <= 0) {
    state.surge = state.rng.range(0.5, 1);
    state.surgeTime = state.rng.range(0.7, 1.3);
    splashAt(state, state.fishPos.x, 402, 5, 80);
  }
  const pull = 14 + state.surge * 22 * (species.fight / 4);
  if (held) {
    state.tension += (46 + pull) * dt;
    const inGreen = state.tension <= gear.greenEnd;
    state.progress += (dt / species.fight) * (inGreen ? 1.55 : 0.75) * (1 + gear.reelBonus);
    state.reelTickTime -= dt;
    if (state.reelTickTime <= 0) { sfx.reelTick(); state.reelTickTime = 0.09; }
  } else {
    state.tension -= 78 * dt;
    state.progress -= (dt / species.fight) * 0.22;
  }
  state.tension = Math.max(0, Math.min(100, state.tension));
  state.progress = Math.max(0, Math.min(1, state.progress));

  if (state.tension >= gear.redStart) state.redTime += dt;
  else state.redTime = Math.max(0, state.redTime - dt * 2);
  if (state.tension <= 10) state.slackTime += dt;
  else state.slackTime = Math.max(0, state.slackTime - dt * 2);

  // The fish is dragged toward the dock as progress grows and thrashes at the surface.
  const startX = state.bobber.x;
  state.fishPos.x = startX + (372 - startX) * state.progress;
  const surface = state.progress > 0.45 || state.tension > 60;
  state.fishPos.y = surface ? 406 + Math.sin(state.animTime * 9) * 5 : 448 + Math.sin(state.animTime * 3) * 10;
  if (surface && state.rng.next() < dt * 6) splashAt(state, state.fishPos.x, 400, 3, 70);

  if (state.progress >= 1) landFish(state);
  else if (state.redTime > 1.1) snapLine(state);
  else if (state.slackTime > 1.5) escapeFish(state, 'Too much slack — the fish shook free.');
}

function updateParticles(state, dt) {
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 420 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const r of state.ripples) r.age += dt;
  state.ripples = state.ripples.filter((r) => r.age < r.life);
}

export { BAITS, RODS, speciesById };
