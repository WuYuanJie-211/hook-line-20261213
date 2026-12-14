// Screenshot staging behind ?shot=cast|bite|reel|log. Each scene sets the
// real game state to an exact moment of one continuous day, so the four
// screenshots are honest renders of the game's own code and the same seed
// always paints the same frame. Every number below was recomputed by hand
// from the game's own formulas:
//
//   priceFor = round(base * (0.7 + 0.6 * t)), t = (kg-min)/(max-min)
//   payout   = round(priceFor * (perch bonus ? 2 : 1) * comboMult)
//   comboMult = min(1.5, 1 + 0.1 * streakBeforeCatch); streak +1 per catch,
//   reset to 0 by a snap or escape; the HUD pill shows 1 + 0.1 * streak.
//
// The day's fourteen catches (streakBefore -> payout):
//   C1  perch 1.0kg  14 x2 bonus x1.0 = $28   streak 1
//   --  bait yanked too eager, streak resets to 0
//   C2  crappie 1.1kg 19 x1.0 = $19           streak 1
//   C3  bluegill 0.7kg 9 x1.1 = $10           streak 2
//   == SHOT 1 cast: Catch 3, Today $57, pill x1.2, perch 1 (bonus 2 left)
//   C4  perch 1.0kg  14 x2 bonus x1.2 = $34   streak 3
//   C5  crappie 1.5kg 23 x1.3 = $30           streak 4
//   == SHOT 2 bite: Catch 5, Today $121, pill x1.4, perch 2 (bonus 1 left)
//   --  line snaps on a deep fish, streak 0, snapsUsed 1
//   C6  pike 2.6kg   71 x1.0 = $71            streak 1
//   C7  bass 1.6kg   33 x1.1 = $36            streak 2
//   C8  crappie 0.7kg 15 x1.2 = $18           streak 3
//   == SHOT 3 reel: Catch 8, Today $246, pill x1.3, perch 2 (bonus 1 left),
//      walleye 3.1kg on the line, not yet in the log
//   C9  walleye 3.1kg 77 x1.3 = $100          streak 4
//   C10 perch 0.8kg  12 x2 bonus x1.4 = $34   streak 5 (x1.5 unlocked)
//   C11 bluegill 0.6kg 8 x1.5 = $12           streak 6
//   C12 crappie 0.9kg 17 x1.5 = $26           streak 7
//   C13 bluegill 0.4kg 7 x1.5 = $11           streak 8
//   C14 bluegill 0.3kg 6 x1.5 = $9            streak 9
//   == SHOT 4 log: 14 fish, $438 banked, perch 3 (bonus 0), best combo x1.5
//
// Subtotals: perch 28+34+34=96, crappie 19+30+18+26=93,
// bluegill 10+12+11+9=42, pike 71, bass 36, walleye 100; total 438.
// Every shot-3 row is at or below its shot-4 row, and the shot-3 walleye
// (3.1kg) is the shot-4 walleye best. Timers run 222 -> 187 -> 96 -> 0
// (elapsed 18/53/144/240s); weather rolls every 60s: calm, calm, storm,
// then windy on the 240s roll as the day ends. Day phases follow elapsed:
// dawn (18s), dawn (53s), dusk (144s), night (240s). animTime is set to the
// elapsed day time in every scene so clouds, waves and shadows agree with
// the clock. Spots: Lily Bay, Deep Channel, Deep Channel, Moonreef.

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
  // Day one, nothing bought yet: wallet and today's earnings still match.
  state.money = money;
  state.score = money;
  const biggest = rows.reduce((top, row) => (row[2] > top[2] ? row : top), rows[0]);
  state.biggestKg = biggest[2];
  state.biggestName = speciesById(biggest[0]).name;
}

function setClock(state, elapsedSeconds, weatherIndex) {
  state.dayTime = 240 - elapsedSeconds;
  state.animTime = elapsedSeconds;
  state.weatherIndex = weatherIndex;
  state.weatherTime = elapsedSeconds % 60;
}

export function stageShot(name, state) {
  startRun(state);
  state.bonusId = 'perch';
  state.messageTime = 0;
  state.toast = null;

  if (name === 'cast') {
    // 18s in, dawn at Lily Bay: three fish banked, the fourth cast still
    // climbing toward the pads. Power 0.75 of Lily Bay's 6m cap = 4.5m.
    setCatch(state, [
      ['perch', 1, 1.0, 28],
      ['crappie', 1, 1.1, 19],
      ['bluegill', 1, 0.7, 10],
    ]);
    setClock(state, 18, 0);
    state.spotId = 'lily';
    state.bonusLeft = 2;
    state.comboStreak = 2;
    state.bestComboStreak = 2;
    state.phase = PHASE.FLYING;
    state.power = 0.75;
    state.depth = 4.5;
    state.castFrom = { x: 318, y: 300 };
    state.castTo = { x: 910, y: 398 };
    state.castT = 0.55;
    state.ripples.push({ x: 884, y: 398, age: 0.35, life: 1.2 });
    return { best: 320 };
  }

  if (name === 'bite') {
    // 53s in, late dawn at the Deep Channel: five banked, a bass has just
    // dunked the bobber. Depth 14.2m of the channel's 30m cap puts the
    // bobber at 430 + (14.2/30)*640 = 733.
    setCatch(state, [
      ['perch', 2, 1.0, 62],
      ['crappie', 2, 1.5, 49],
      ['bluegill', 1, 0.7, 10],
    ]);
    setClock(state, 53, 0);
    state.spotId = 'deep';
    state.bonusLeft = 1;
    state.comboStreak = 4;
    state.bestComboStreak = 4;
    state.phase = PHASE.BITE;
    state.power = 14.2 / 30;
    state.depth = 14.2;
    state.bobber = { x: 733, y: 398, dip: 1 };
    state.current = { species: speciesById('bass'), kg: 1.8 };
    state.biteWindow = 0.7;
    state.biteTime = 0.18;
    state.ripples.push({ x: 733, y: 398, age: 0.3, life: 1.2 });
    state.ripples.push({ x: 733, y: 398, age: 0.7, life: 1.2 });
    return { best: 320 };
  }

  if (name === 'reel') {
    // 144s in, storm at dusk: eight banked for $246, one snap spent, and
    // the 3.1kg walleye that ends the day as the species best is halfway
    // in. Power 0.56 -> depth 16.8m; the storm drifted the cast +72px to
    // x=860. Fish x follows the reel formula 860 + (372-860)*0.55 = 591.6,
    // y the surface-thrash formula. Tension 62 sits in the bamboo rod's
    // yellow zone (55-80).
    setCatch(state, [
      ['perch', 2, 1.0, 62],
      ['crappie', 3, 1.5, 67],
      ['bluegill', 1, 0.7, 10],
      ['pike', 1, 2.6, 71],
      ['bass', 1, 1.6, 36],
    ]);
    setClock(state, 144, 2);
    state.spotId = 'deep';
    state.bonusLeft = 1;
    state.comboStreak = 3;
    state.bestComboStreak = 4;
    state.snapsUsed = 1;
    state.phase = PHASE.REELING;
    state.current = { species: speciesById('walleye'), kg: 3.1 };
    state.power = 0.56;
    state.depth = 16.8;
    state.bobber = { x: 860, y: 398, dip: 0 };
    state.tension = 62;
    state.progress = 0.55;
    state.fishPos = { x: 591.6, y: 406 + Math.sin(state.animTime * 9) * 5 };
    state.ripples.push({ x: 591.6, y: 400, age: 0.2, life: 1.2 });
    state.ripples.push({ x: 591.6, y: 400, age: 0.6, life: 1.2 });
    // Spray off the mouth (x~519) and the tail (x~674), clear of the eye.
    for (let i = 0; i < 18; i += 1) {
      const mouth = i % 2 === 0;
      state.particles.push({
        x: mouth ? 519 + state.rng.range(-14, 6) : 674 + state.rng.range(-6, 16),
        y: 400 + state.rng.range(-4, 3),
        vx: (mouth ? -1 : 1) * state.rng.range(20, 80),
        vy: state.rng.range(-160, -70),
        life: 0.6,
        age: state.rng.range(0.05, 0.3),
        size: state.rng.range(2, 3.6),
      });
    }
    return { best: 320 };
  }

  // log: 240s, night at Moonreef, the day sold. Fourteen fish, $438 in the
  // wallet — the Carbon Rod ($300) is affordable, the repair ($500) is not.
  setCatch(state, [
    ['perch', 3, 1.0, 96],
    ['crappie', 4, 1.5, 93],
    ['bluegill', 4, 0.7, 42],
    ['pike', 1, 2.6, 71],
    ['bass', 1, 1.6, 36],
    ['walleye', 1, 3.1, 100],
  ]);
  setClock(state, 240, 1);
  state.spotId = 'moon';
  state.bonusLeft = 0;
  state.comboStreak = 9;
  state.bestComboStreak = 9;
  state.snapsUsed = 1;
  state.phase = PHASE.IDLE;
  state.dayEnded = true;
  state.logOpen = true;
  state.bobber = { x: 820, y: 398, dip: 0 };
  return { best: 438 };
}
