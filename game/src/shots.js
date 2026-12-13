// Screenshot staging behind ?shot=cast|bite|reel|log. Each scene sets the real
// game state to an exact moment — phase, fish, counts, money and timer — so the
// four screenshots are honest renders of the game's own code, and the same
// seed always gives the same frame. The four scenes are one consistent day:
// money runs $0 → $38 → $246 → $438, the Perch bonus counts down 3 → 2 → 1 → 0
// as the perch tally climbs 0 → 1 → 2 → 3, and every species count, best and
// subtotal at the reel frame is at or below its end-of-day value. The walleye
// on the line in the reel frame is the 3.1 kg best in the final log.

import { PHASE, startRun } from './state.js';
import { speciesById } from './species.js';

function setCatch(state, rows) {
  let count = 0;
  let money = 0;
  for (const [id, n, best, subtotal] of rows) {
    state.log[id] = { count: n, best, subtotal };
    count += n;
    money += subtotal;
  }
  state.catchCount = count;
  // Day one, no repair bought yet: wallet and today's earnings still match.
  state.money = money;
  state.score = money;
  const biggest = rows.reduce((top, row) => (row[2] > top[2] ? row : top), rows[0]);
  state.biggestKg = biggest[2];
  state.biggestName = speciesById(biggest[0]).name;
}

export function stageShot(name, state) {
  startRun(state);
  state.bonusId = 'perch';
  state.messageTime = 0;
  state.toast = null;

  if (name === 'cast') {
    // 18 seconds into day one: the first cast is still in the air.
    state.animTime = 1.0;
    state.bonusLeft = 3;
    state.weatherIndex = 0;
    state.phase = PHASE.FLYING;
    state.power = 0.62;
    state.depth = 18.6;
    state.castFrom = { x: 318, y: 300 };
    state.castTo = { x: 820, y: 398 };
    state.castT = 0.99;
    state.dayTime = 222;
    state.ripples.push({ x: 815, y: 398, age: 0.15, life: 1.2 });
    for (let i = 0; i < 10; i += 1) {
      state.particles.push({
        x: 815 + state.rng.range(-20, 20),
        y: 396,
        vx: state.rng.range(-50, 50),
        vy: state.rng.range(-120, -40),
        life: 0.55,
        age: state.rng.range(0, 0.15),
        size: state.rng.range(1.8, 3.2),
      });
    }
    state.catchCount = 0;
    state.money = 0;
    state.score = 0;
    return { best: 0 };
  }

  if (name === 'bite') {
    // 53 seconds in: three fish banked, one bonus perch among them.
    state.animTime = 21.6;
    state.bonusLeft = 2;
    state.weatherIndex = 0;
    setCatch(state, [
      ['bluegill', 2, 0.6, 17],
      ['perch', 1, 0.9, 21],
    ]);
    state.phase = PHASE.BITE;
    state.depth = 14.2;
    state.bobber = { x: 820, y: 398, dip: 1 };
    state.current = { species: speciesById('bass'), kg: 1.8 };
    state.biteWindow = 0.7;
    state.biteTime = 0.18;
    state.dayTime = 187;
    state.ripples.push({ x: 820, y: 398, age: 0.3, life: 1.2 });
    state.ripples.push({ x: 820, y: 398, age: 0.7, life: 1.2 });
    return { best: 320 };
  }

  if (name === 'reel') {
    // 144 seconds in, storm overhead: eight fish banked for $246 and the
    // 3.1 kg walleye that ends the day as the species best is on the line,
    // not yet in the log.
    state.animTime = 38.9;
    state.bonusLeft = 1;
    state.weatherIndex = 2;
    setCatch(state, [
      ['bluegill', 3, 0.7, 26],
      ['perch', 2, 1.1, 32],
      ['crappie', 1, 1.4, 22],
      ['bass', 1, 2.2, 54],
      ['pike', 1, 4.6, 112],
    ]);
    state.phase = PHASE.REELING;
    state.current = { species: speciesById('walleye'), kg: 3.1 };
    state.depth = 16.8;
    state.bobber = { x: 860, y: 398, dip: 0 };
    state.tension = 62;
    state.progress = 0.55;
    state.fishPos = { x: 700, y: 402 };
    state.dayTime = 96;
    state.snapsUsed = 1;
    state.ripples.push({ x: 700, y: 400, age: 0.2, life: 1.2 });
    state.ripples.push({ x: 700, y: 400, age: 0.6, life: 1.2 });
    for (let i = 0; i < 18; i += 1) {
      const side = i % 2 === 0 ? -1 : 1;
      state.particles.push({
        // Splash spray stays clear of the eye: off the mouth on the left,
        // off the tail on the right.
        x: 700 + (side < 0 ? -state.rng.range(72, 96) : state.rng.range(38, 68)),
        y: 400 + state.rng.range(-4, 3),
        vx: side * state.rng.range(20, 80),
        vy: state.rng.range(-160, -70),
        life: 0.6,
        age: state.rng.range(0.05, 0.3),
        size: state.rng.range(2, 3.6),
      });
    }
    return { best: 320 };
  }

  // log: the day is sold and the shop is open over the lake. Fourteen fish,
  // $438, the bonus spent — and $62 short of a line repair.
  state.animTime = 55.2;
  state.bonusLeft = 0;
  state.weatherIndex = 1;
  setCatch(state, [
    ['bluegill', 4, 0.7, 34],
    ['perch', 3, 1.1, 41],
    ['crappie', 2, 1.4, 44],
    ['bass', 3, 2.2, 129],
    ['walleye', 1, 3.1, 78],
    ['pike', 1, 4.6, 112],
  ]);
  state.phase = PHASE.IDLE;
  state.dayEnded = true;
  state.dayTime = 0;
  state.snapsUsed = 1;
  state.logOpen = true;
  state.bobber = { x: 820, y: 398, dip: 0 };
  return { best: 438 };
}
