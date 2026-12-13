// The lake at dawn: gradient sky, a treeline silhouette, animated water with
// sine strips and sparkle, a wooden dock with the fisher, and the rod, line,
// bobber and fish that carry the action. Everything is drawn in code.

import { PHASE, REPAIR_COST, weather } from './state.js';
import { drawFish, drawShadowFish } from './fishart.js';
import { speciesById } from './species.js';

export const VIEW = { width: 1280, height: 720, waterY: 398 };
const DOCK = { x: 0, top: 428, width: 330 };
const HAND = { x: 262, y: 352 };

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const shadows = [
    { x: 620, y: 500, size: 120, speed: 14, flip: false, phase: 0 },
    { x: 900, y: 560, size: 170, speed: -10, flip: true, phase: 2 },
    { x: 480, y: 610, size: 90, speed: 18, flip: false, phase: 4 },
    { x: 1050, y: 470, size: 80, speed: -16, flip: true, phase: 1 },
    { x: 760, y: 660, size: 210, speed: 8, flip: false, phase: 3 },
  ];
  return {
    draw(state, best) {
      drawScene(ctx, state, shadows);
      drawHud(ctx, state, best);
    },
  };
}

function drawScene(ctx, state, shadows) {
  const t = state.animTime;
  drawSky(ctx, state);
  drawHills(ctx, t);
  drawWater(ctx, state, shadows);
  drawDockAndFisher(ctx, state);
  drawLineAndBobber(ctx, state);
  drawParticles(ctx, state);
  if (state.phase === PHASE.BITE) drawBiteMark(ctx, state);
  if (state.phase === PHASE.CAUGHT && state.toast) drawCaughtFish(ctx, state);
}

function drawSky(ctx, state) {
  const storm = weather(state) === 'storm';
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  if (storm) {
    grad.addColorStop(0, '#2c3444');
    grad.addColorStop(0.6, '#4a5468');
    grad.addColorStop(1, '#7a7f8c');
  } else {
    grad.addColorStop(0, '#1d2b52');
    grad.addColorStop(0.45, '#5a4a7a');
    grad.addColorStop(0.75, '#c96f4a');
    grad.addColorStop(1, '#f2b56b');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.waterY);

  // Low sun with a soft halo, right of centre so the dock stays readable.
  const sunX = 940;
  const sunY = 330;
  const halo = ctx.createRadialGradient(sunX, sunY, 8, sunX, sunY, 190);
  halo.addColorStop(0, storm ? 'rgba(220,220,210,0.25)' : 'rgba(255,214,140,0.55)');
  halo.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sunX - 200, sunY - 200, 400, 400);
  ctx.fillStyle = storm ? '#cfd2cc' : '#ffd98a';
  ctx.beginPath();
  ctx.arc(sunX, sunY, 34, 0, Math.PI * 2);
  ctx.fill();

  // Layered dawn clouds drifting slowly: a darker base with lighter puffs
  // stacked on top, kept clear of the HUD strip along the top edge.
  const drift = (state.animTime * 4) % 1400;
  const cloudBase = storm ? 'rgba(36,42,54,0.85)' : 'rgba(255,190,150,0.45)';
  const cloudTop = storm ? 'rgba(96,106,124,0.55)' : 'rgba(255,226,196,0.6)';
  for (const [cx, cy, w] of [[180, 118, 220], [560, 92, 170], [1020, 140, 260]]) {
    const x = ((cx + drift) % 1450) - 80;
    ctx.fillStyle = cloudBase;
    ctx.beginPath();
    ctx.ellipse(x, cy, w / 2, 13, 0, 0, Math.PI * 2);
    ctx.ellipse(x + w * 0.24, cy + 3, w / 3, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(x - w * 0.26, cy + 4, w / 3.4, 9, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = cloudTop;
    ctx.beginPath();
    ctx.ellipse(x + w * 0.08, cy - 8, w / 3.2, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(x - w * 0.16, cy - 5, w / 4.2, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  if (storm) drawRain(ctx, state);
}

function drawRain(ctx, state) {
  const t = state.animTime * 620;
  // Slanted rain streaks across the whole frame.
  ctx.strokeStyle = 'rgba(205,220,235,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 72; i += 1) {
    const x = ((i * 173 + t * 0.35) % 1320) - 20;
    const y = (i * 97 + t) % 720;
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 19);
  }
  ctx.stroke();
  // Wind lines raking sideways through the sky.
  ctx.strokeStyle = 'rgba(215,230,242,0.28)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 7; i += 1) {
    const x = ((i * 311 + state.animTime * 260) % 1500) - 120;
    const y = 90 + i * 42 + Math.sin(state.animTime * 2 + i) * 5;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 55, y - 6, x + 118, y + 2);
  }
  ctx.stroke();
}

function drawHills(ctx, t) {
  // Far ridge, then a nearer treeline of pine bumps along the water's edge.
  ctx.fillStyle = '#33455c';
  ctx.beginPath();
  ctx.moveTo(0, 398);
  ctx.lineTo(0, 330);
  ctx.quadraticCurveTo(300, 280, 560, 322);
  ctx.quadraticCurveTo(860, 366, 1280, 310);
  ctx.lineTo(1280, 398);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#1e3329';
  ctx.beginPath();
  ctx.moveTo(0, 398);
  ctx.lineTo(0, 372);
  for (let x = 0; x <= 1280; x += 32) {
    const bump = 14 + 10 * Math.sin(x * 0.11) + 6 * Math.sin(x * 0.031 + 2);
    ctx.lineTo(x + 16, 372 - bump);
    ctx.lineTo(x + 32, 372);
  }
  ctx.lineTo(1280, 398);
  ctx.closePath();
  ctx.fill();
  // Pine trunks peeking through the ridge.
  ctx.fillStyle = '#16261d';
  for (let x = 24; x < 1280; x += 64) {
    const h = 26 + 8 * Math.sin(x * 0.07 + t * 0.001);
    ctx.beginPath();
    ctx.moveTo(x, 378 - h);
    ctx.lineTo(x - 9, 378);
    ctx.lineTo(x + 9, 378);
    ctx.closePath();
    ctx.fill();
  }
}

function drawWater(ctx, state, shadows) {
  const t = state.animTime;
  const storm = weather(state) === 'storm';
  const grad = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.height);
  if (storm) {
    grad.addColorStop(0, '#2e5468');
    grad.addColorStop(0.18, '#23465c');
    grad.addColorStop(0.55, '#17364a');
    grad.addColorStop(1, '#0e2738');
  } else {
    grad.addColorStop(0, '#3d7ea6');
    grad.addColorStop(0.18, '#2c6488');
    grad.addColorStop(0.55, '#1d4a68');
    grad.addColorStop(1, '#12334c');
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.waterY, VIEW.width, VIEW.height - VIEW.waterY);

  // Dawn light pooled under the sun, muted when the storm covers it.
  const glow = ctx.createRadialGradient(940, 410, 10, 940, 410, 420);
  glow.addColorStop(0, storm ? 'rgba(200,205,200,0.1)' : 'rgba(255,196,110,0.28)');
  glow.addColorStop(1, 'rgba(255,196,110,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(500, VIEW.waterY, 780, 260);

  // Fish shadows gliding under the surface.
  for (const s of shadows) {
    const span = 1500;
    let x = (s.x + t * s.speed) % span;
    if (x < -120) x += span;
    drawShadowFish(ctx, x, s.y + Math.sin(t * 0.7 + s.phase) * 6, s.size, t * 3 + s.phase, s.flip);
  }

  // Sine strips: layered wave lines that sell moving water, brighter and
  // choppier when the storm is up.
  for (let row = 0; row < 9; row += 1) {
    const y = VIEW.waterY + 12 + row * 34;
    ctx.strokeStyle = `rgba(190,225,245,${0.16 - row * 0.012 + (storm ? 0.07 : 0)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 16) {
      const yy = y + Math.sin(x * 0.02 + t * 1.6 + row * 1.3) * 3;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }

  // Specular sparkle: short bright dashes twinkling near the sun's reflection,
  // gone grey when the storm covers the sun.
  ctx.strokeStyle = storm ? 'rgba(215,228,238,0.45)' : 'rgba(255,232,180,0.75)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  for (let i = 0; i < 26; i += 1) {
    const x = 700 + ((i * 137 + Math.floor(t * 2) * 53) % 480);
    const y = VIEW.waterY + 14 + ((i * 61) % 150);
    const tw = 0.5 + 0.5 * Math.sin(t * 3 + i * 1.7);
    if (tw < 0.35) continue;
    ctx.moveTo(x, y);
    ctx.lineTo(x + 12 + tw * 14, y);
  }
  ctx.stroke();

  // Storm whitecaps: short broken crests scattered over the chop.
  if (storm) {
    ctx.strokeStyle = 'rgba(235,248,255,0.5)';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    for (let i = 0; i < 22; i += 1) {
      const x = ((i * 211 + Math.floor(t * 3) * 37) % 1240) + 10;
      const y = VIEW.waterY + 16 + ((i * 53) % 190);
      ctx.moveTo(x, y);
      ctx.quadraticCurveTo(x + 9, y - 3, x + 20, y);
    }
    ctx.stroke();
  }

  // Surface line.
  ctx.strokeStyle = 'rgba(230,245,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  for (let x = 0; x <= VIEW.width; x += 16) ctx.lineTo(x, VIEW.waterY + Math.sin(x * 0.03 + t * 2) * 1.6);
  ctx.stroke();

  // Ripples.
  for (const r of state.ripples) {
    const p = r.age / r.life;
    ctx.strokeStyle = `rgba(220,240,255,${0.55 * (1 - p)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 8 + p * 46, 2.5 + p * 9, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function rodTip(state) {
  const bend = state.phase === PHASE.REELING ? state.tension / 100 : state.phase === PHASE.CHARGING ? state.power * 0.5 : 0.12;
  return {
    x: HAND.x + 120 - bend * 46,
    y: HAND.y - 118 + bend * 52,
    bend,
  };
}

function drawDockAndFisher(ctx, state) {
  // Dock posts and planks.
  ctx.fillStyle = '#4a3421';
  for (const px of [36, 150, 264]) ctx.fillRect(px, DOCK.top, 16, 120);
  ctx.fillStyle = '#6e4f2e';
  ctx.fillRect(0, DOCK.top, DOCK.width, 16);
  ctx.fillStyle = '#7d5a35';
  for (let x = 4; x < DOCK.width; x += 44) ctx.fillRect(x, DOCK.top + 2, 38, 5);
  ctx.strokeStyle = 'rgba(30,18,8,0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  for (let x = 42; x < DOCK.width; x += 44) { ctx.moveTo(x, DOCK.top); ctx.lineTo(x, DOCK.top + 16); }
  ctx.stroke();
  // Tackle box and bucket on the dock.
  ctx.fillStyle = '#a83a2e';
  ctx.fillRect(84, DOCK.top - 20, 46, 20);
  ctx.fillStyle = '#7e2a20';
  ctx.fillRect(84, DOCK.top - 24, 46, 6);
  ctx.fillStyle = '#8b95a1';
  ctx.beginPath();
  ctx.moveTo(150, DOCK.top - 18);
  ctx.lineTo(176, DOCK.top - 18);
  ctx.lineTo(172, DOCK.top);
  ctx.lineTo(154, DOCK.top);
  ctx.closePath();
  ctx.fill();

  drawFisher(ctx, state);
  drawRod(ctx, state);
}

function drawFisher(ctx, state) {
  const x = 228;
  const feetY = DOCK.top;
  const lean = state.phase === PHASE.REELING ? -6 : state.phase === PHASE.CHARGING ? 4 : 0;
  ctx.save();
  ctx.translate(lean, 0);
  // Legs and boots.
  ctx.fillStyle = '#33506b';
  ctx.fillRect(x - 12, feetY - 52, 11, 48);
  ctx.fillRect(x + 4, feetY - 52, 11, 48);
  ctx.fillStyle = '#22252a';
  ctx.fillRect(x - 15, feetY - 6, 16, 6);
  ctx.fillRect(x + 3, feetY - 6, 16, 6);
  // Vest torso.
  ctx.fillStyle = '#b45a2e';
  ctx.beginPath();
  ctx.moveTo(x - 16, feetY - 52);
  ctx.lineTo(x - 13, feetY - 96);
  ctx.lineTo(x + 14, feetY - 96);
  ctx.lineTo(x + 17, feetY - 52);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#8f4522';
  ctx.fillRect(x - 13, feetY - 76, 28, 5);
  // Vest shading and a chest pocket so the torso reads at a glance.
  ctx.fillStyle = 'rgba(60,26,8,0.28)';
  ctx.beginPath();
  ctx.moveTo(x + 4, feetY - 96);
  ctx.lineTo(x + 14, feetY - 96);
  ctx.lineTo(x + 17, feetY - 52);
  ctx.lineTo(x + 5, feetY - 52);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(60,26,8,0.5)';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x - 10, feetY - 70, 10, 9);
  // Head, cap and beard.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(x + 2, feetY - 108, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath();
  ctx.arc(x + 7, feetY - 100, 7, 0.2, Math.PI * 0.95);
  ctx.fill();
  ctx.fillStyle = '#2e5a3a';
  ctx.beginPath();
  ctx.arc(x + 2, feetY - 113, 13.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(x + 8, feetY - 115, 16, 4);
  // Hat band.
  ctx.fillStyle = '#17301f';
  ctx.fillRect(x - 11, feetY - 116, 27, 3.5);
  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#a34f28';
  ctx.lineWidth = 9;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 10, feetY - 90);
  ctx.lineTo(HAND.x - 14, HAND.y + 4);
  ctx.stroke();
  ctx.strokeStyle = '#e8b48c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 6, feetY - 84);
  ctx.lineTo(HAND.x - 26, HAND.y + 12);
  ctx.stroke();
  ctx.restore();
}

function drawRod(ctx, state) {
  const tip = rodTip(state);
  ctx.strokeStyle = '#3a2a18';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(HAND.x - 34, HAND.y + 16);
  ctx.quadraticCurveTo(HAND.x + 40, HAND.y - 60, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = '#6e5130';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(HAND.x - 30, HAND.y + 14);
  ctx.quadraticCurveTo(HAND.x + 42, HAND.y - 58, tip.x, tip.y);
  ctx.stroke();
  // Reel.
  ctx.fillStyle = '#20262e';
  ctx.beginPath();
  ctx.arc(HAND.x - 12, HAND.y + 14, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8cfd8';
  ctx.beginPath();
  ctx.arc(HAND.x - 12, HAND.y + 14, 3.5, 0, Math.PI * 2);
  ctx.fill();
}

function lineEnd(state) {
  if (state.phase === PHASE.FLYING) {
    const t = Math.min(1, state.castT);
    const x = state.castFrom.x + (state.castTo.x - state.castFrom.x) * t;
    const y = state.castFrom.y + (state.castTo.y - state.castFrom.y) * t - Math.sin(t * Math.PI) * 150;
    return { x, y };
  }
  if (state.phase === PHASE.REELING && state.current) {
    // The line ends at the fish's mouth — the left tip of the body, or the
    // end of the long snout on a pike or muskie — never at its eye.
    const size = 90 + state.current.kg * 22;
    const snout = state.current.species.shape === 'pike' || state.current.species.shape === 'muskie';
    return { x: state.fishPos.x - size * (snout ? 0.68 : 0.47), y: state.fishPos.y + size * 0.03 };
  }
  if (state.phase === PHASE.WAITING || state.phase === PHASE.BITE) return { x: state.bobber.x, y: state.bobber.y - 4 };
  return null;
}

function drawLineAndBobber(ctx, state) {
  const tip = rodTip(state);
  const end = lineEnd(state);
  if (end) {
    ctx.strokeStyle = 'rgba(245,250,255,0.9)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    if (state.phase === PHASE.WAITING) {
      ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.min(end.y - 8, tip.y + 90), end.x, end.y);
    } else if (state.phase === PHASE.FLYING) {
      ctx.quadraticCurveTo((tip.x + end.x) / 2, Math.min(tip.y, end.y) - 110, end.x, end.y);
    } else {
      ctx.lineTo(end.x, end.y);
    }
    ctx.stroke();
    // Line continuing under water to the hook.
    if (state.phase === PHASE.WAITING || state.phase === PHASE.BITE) {
      ctx.strokeStyle = 'rgba(220,240,255,0.5)';
      ctx.beginPath();
      ctx.moveTo(end.x, end.y + 4);
      ctx.lineTo(end.x + 4, end.y + 52);
      ctx.stroke();
    }
  }

  if (state.phase === PHASE.FLYING) {
    drawBobber(ctx, end.x, end.y, 0);
  } else if (state.phase === PHASE.WAITING || state.phase === PHASE.BITE) {
    const bob = Math.sin(state.animTime * 2.2) * 2.5;
    const dunk = state.phase === PHASE.BITE ? 9 : state.bobber.dip * 6;
    drawBobber(ctx, state.bobber.x, VIEW.waterY + bob + dunk, dunk);
  }

  if (state.phase === PHASE.REELING && state.current) {
    const size = 90 + state.current.kg * 22;
    const wag = state.animTime * 14;
    const fishBottom = state.fishPos.y + size * 0.24;
    if (fishBottom > VIEW.waterY) {
      // The foam ring's back arc goes down behind the fish, so the body
      // covers the middle of the ring and only its far side shows.
      ctx.strokeStyle = 'rgba(235,248,255,0.5)';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.ellipse(state.fishPos.x, VIEW.waterY + 2, size * 0.52, 6, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(235,248,255,0.3)';
      ctx.beginPath();
      ctx.ellipse(state.fishPos.x, VIEW.waterY + 3, size * 0.63, 7.5, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    drawFish(ctx, state.current.species, state.fishPos.x, state.fishPos.y, size, wag, false);
    // Tint the submerged half so the fish reads as breaking the surface,
    // clipped to the body so no rectangle edge shows.
    if (fishBottom > VIEW.waterY) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(state.fishPos.x, state.fishPos.y, size * 0.52, size * 0.23, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(24,66,96,0.55)';
      ctx.fillRect(state.fishPos.x - size * 0.62, VIEW.waterY + 2, size * 1.24, fishBottom - VIEW.waterY);
      ctx.restore();
      // Only a thin front arc at the waterline crosses in front of the
      // body, and it stops short of the head so it never crosses the eye.
      ctx.strokeStyle = 'rgba(235,248,255,0.7)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(state.fishPos.x, VIEW.waterY + 2, size * 0.42, 5, 0, 0, 2.35);
      ctx.stroke();
    }
  }
}

function drawBobber(ctx, x, y, dunk) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = '#e33f33';
  ctx.beginPath();
  ctx.arc(0, 0, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f5f2e8';
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI);
  ctx.fill();
  ctx.strokeStyle = 'rgba(20,20,20,0.5)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.arc(0, 0, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = '#e33f33';
  ctx.fillRect(-1.5, -15, 3, 7);
  ctx.restore();
  if (dunk > 2) {
    ctx.strokeStyle = 'rgba(230,245,255,0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(x, VIEW.waterY + 2, 20, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawBiteMark(ctx, state) {
  const x = state.bobber.x;
  const y = VIEW.waterY - 58 + Math.sin(state.animTime * 10) * 3;
  ctx.save();
  ctx.font = '900 64px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#5a0d08';
  ctx.strokeText('!', x, y);
  ctx.fillStyle = '#ff3b2e';
  ctx.fillText('!', x, y);
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.lineWidth = 5;
  ctx.strokeText('SPACE!', x, y + 28);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SPACE!', x, y + 28);
  ctx.restore();
}

function drawCaughtFish(ctx, state) {
  const toast = state.toast;
  const size = 110 + toast.kg * 20;
  drawFish(ctx, toast.species, 430, 330, size, state.animTime * 8, false);
  ctx.strokeStyle = 'rgba(245,250,255,0.9)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  const tip = rodTip(state);
  ctx.moveTo(tip.x, tip.y);
  ctx.lineTo(430 - size * 0.4, 324);
  ctx.stroke();
}

function drawParticles(ctx, state) {
  ctx.fillStyle = 'rgba(235,248,255,0.9)';
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

// ---- HUD -----------------------------------------------------------------

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function panel(ctx, x, y, w, h, radius, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fillStyle = fill;
  ctx.fill();
}

function formatTime(seconds) {
  const s = Math.max(0, Math.ceil(seconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function drawHud(ctx, state, best) {
  ctx.save();
  // Overlay dimming goes down first so the HUD numbers stay fully readable
  // in every screenshot, log panel and game over included.
  if (state.phase === PHASE.TITLE) { ctx.fillStyle = 'rgba(5,12,22,0.45)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
  if (state.logOpen) { ctx.fillStyle = 'rgba(5,12,22,0.5)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
  if (state.phase === PHASE.GAMEOVER) { ctx.fillStyle = 'rgba(5,12,22,0.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
  // Top strip.
  panel(ctx, 0, 0, VIEW.width, 60, 0, 'rgba(8,18,30,0.78)');
  ctx.textBaseline = 'middle';

  // While the day-complete modal is open the gameplay pills step aside and
  // only the top bar (catch, today's earnings, day clock) stays up.
  const modal = state.logOpen;

  // Weather, top-left.
  if (!modal) {
    const w = weather(state);
    ctx.font = `700 19px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cfe6f5';
    const wLabel = w === 'calm' ? 'Weather: Calm' : w === 'windy' ? 'Weather: Windy' : 'Weather: Storm';
    ctx.fillText(wLabel, 16, 31);
  }

  // Catch count and today's earnings, top-centre: the numbers read first.
  ctx.textAlign = 'center';
  ctx.font = `800 26px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`🐟 Catch: ${state.catchCount}    Today: $${state.score}`, VIEW.width / 2, 31);

  // Day and timer, top-right.
  ctx.textAlign = 'right';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillStyle = state.dayTime < 20 && state.phase !== PHASE.TITLE ? '#ff7a6b' : '#ffe9a8';
  ctx.fillText(`Day ${state.day}   ⏱ ${formatTime(state.dayTime)}`, VIEW.width - 16, 31);

  // Bonus target under the strip: the first three catches of the bonus
  // species pay double, and the pill counts them down.
  if (state.phase !== PHASE.TITLE && !modal) {
    const bonus = speciesById(state.bonusId);
    ctx.textAlign = 'left';
    ctx.font = `700 17px ${FONT}`;
    const bonusText = state.bonusLeft > 0
      ? `★ Bonus: ${bonus.name} ×2 · ${state.bonusLeft} to go`
      : `★ Bonus done: ${bonus.name} ×2`;
    panel(ctx, 12, 68, ctx.measureText(bonusText).width + 24, 30, 8, 'rgba(8,18,30,0.62)');
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(bonusText, 24, 84);
  }

  if (!modal) {
    // Wallet, bottom-left: the money that carries across days and pays
    // for repairs. Today's earnings live in the top bar and reset daily.
    panel(ctx, 12, VIEW.height - 58, 252, 46, 10, 'rgba(8,18,30,0.72)');
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.arc(38, VIEW.height - 35, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6a10';
    ctx.font = `900 16px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillText('$', 38, VIEW.height - 34);
    ctx.textAlign = 'left';
    ctx.font = `800 24px ${FONT}`;
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(`Wallet $${state.money}`, 60, VIEW.height - 34);

    drawLineIcons(ctx, state);
    drawDepthPill(ctx, state);
  }
  drawPhaseHint(ctx, state);
  if (state.phase === PHASE.CHARGING) drawPowerMeter(ctx, state);
  if (state.phase === PHASE.REELING) drawTensionBar(ctx, state);
  if (state.toast && !modal) drawToast(ctx, state);
  if (state.messageTime > 0 && state.message && !modal) drawMessage(ctx, state);

  if (state.phase === PHASE.TITLE) drawTitle(ctx, state, best);
  if (state.logOpen) drawLogPanel(ctx, state);
  if (state.phase === PHASE.GAMEOVER) drawGameOver(ctx, state, best);
  if (state.paused) drawPaused(ctx);
  ctx.restore();
}

function drawLineIcons(ctx, state) {
  const baseX = VIEW.width - 176;
  const baseY = VIEW.height - 58;
  panel(ctx, baseX - 12, baseY, 176, 46, 10, 'rgba(8,18,30,0.72)');
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe6f5';
  ctx.fillText('LINE', baseX, baseY + 14);
  for (let i = 0; i < 3; i += 1) {
    const alive = i >= state.snapsUsed;
    const x = baseX + 52 + i * 38;
    const y = baseY + 30;
    // A snapped segment is history: grayed right down so the live line
    // segments are the ones that catch the eye.
    ctx.strokeStyle = alive ? '#ffd94d' : 'rgba(130,140,150,0.18)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x - 10, y + 8);
    ctx.quadraticCurveTo(x, y - 12, x + 14, y - 10);
    ctx.stroke();
    ctx.strokeStyle = alive ? 'rgba(245,250,255,0.9)' : 'rgba(130,140,150,0.15)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x + 14, y - 10);
    ctx.lineTo(x + 14, y + 2);
    ctx.stroke();
    if (!alive) {
      ctx.strokeStyle = 'rgba(255,90,77,0.55)';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(x - 8, y - 8);
      ctx.lineTo(x + 16, y + 8);
      ctx.stroke();
    }
  }
}

function drawDepthPill(ctx, state) {
  // While the line is in the water, the cast depth rides near the action:
  // depth is what decides which species can bite.
  if (state.phase !== PHASE.WAITING && state.phase !== PHASE.BITE && state.phase !== PHASE.REELING) return;
  const anchorX = state.phase === PHASE.REELING ? state.fishPos.x : state.bobber.x;
  const text = `Depth ${state.depth.toFixed(1)}m`;
  ctx.font = `700 16px ${FONT}`;
  const w = ctx.measureText(text).width + 24;
  const x = Math.min(VIEW.width - w - 12, Math.max(12, anchorX - w / 2));
  panel(ctx, x, 452, w, 28, 8, 'rgba(8,18,30,0.66)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#cfe6f5';
  ctx.fillText(text, x + w / 2, 467);
}

function drawPhaseHint(ctx, state) {
  if (state.phase === PHASE.TITLE || state.phase === PHASE.GAMEOVER || state.logOpen) return;
  const hints = {
    [PHASE.IDLE]: 'Hold SPACE to charge your cast',
    [PHASE.CHARGING]: 'Release to cast — deeper water, rarer fish!',
    [PHASE.FLYING]: 'Nice cast…',
    [PHASE.WAITING]: 'Watch the bobber… wait for the hard dunk',
    [PHASE.BITE]: 'SPACE! Hook it now!',
    [PHASE.REELING]: 'Hold SPACE to reel — ease off in the red!',
    [PHASE.CAUGHT]: 'Landed!',
  };
  const text = hints[state.phase];
  if (!text) return;
  ctx.font = `800 21px ${FONT}`;
  const w = ctx.measureText(text).width + 36;
  panel(ctx, VIEW.width / 2 - w / 2, VIEW.height - 52, w, 38, 10, 'rgba(8,18,30,0.72)');
  ctx.textAlign = 'center';
  ctx.fillStyle = state.phase === PHASE.BITE ? '#ff8a7a' : '#ffffff';
  ctx.fillText(text, VIEW.width / 2, VIEW.height - 32);
}

function drawPowerMeter(ctx, state) {
  const x = 430;
  const y = 520;
  const w = 360;
  const h = 24;
  panel(ctx, x - 12, y - 40, w + 24, 86, 12, 'rgba(8,18,30,0.78)');
  ctx.font = `800 18px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`CAST POWER  ·  Depth ${Math.round(state.power * 30)} m`, x + w / 2, y - 20);
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x, y, w, h);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, '#57c785');
  grad.addColorStop(0.6, '#ffd94d');
  grad.addColorStop(1, '#ff7a4d');
  ctx.fillStyle = grad;
  ctx.fillRect(x, y, w * state.power, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
}

function drawTensionBar(ctx, state) {
  const x = 430;
  const y = 566;
  const w = 420;
  const h = 26;
  const tension = Math.round(state.tension);
  // 12 px of extra panel below the TENSION label so the text clears the edge.
  panel(ctx, x - 14, y - 62, w + 28, 120, 12, 'rgba(8,18,30,0.82)');
  ctx.textAlign = 'center';
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  const name = state.current ? `${state.current.species.name} · ${state.current.kg.toFixed(1)} kg` : '';
  ctx.fillText(name, x + w / 2, y - 42);
  // Fish progress.
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x, y - 30, w, 9);
  ctx.fillStyle = '#57c785';
  ctx.fillRect(x, y - 30, w * state.progress, 9);
  // Tension zones with hard stops: green to 58, yellow to 82, red beyond.
  ctx.fillStyle = '#2f9e5f';
  ctx.fillRect(x, y, w * 0.58, h);
  ctx.fillStyle = '#e8c53a';
  ctx.fillRect(x + w * 0.58, y, w * 0.24, h);
  ctx.fillStyle = '#d63a2e';
  ctx.fillRect(x + w * 0.82, y, w * 0.18, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  // Needle.
  const nx = x + (w * state.tension) / 100;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx - 7, y - 8);
  ctx.lineTo(nx + 7, y - 8);
  ctx.lineTo(nx, y + 2);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(nx - 1.5, y, 3, h);
  ctx.font = `900 19px ${FONT}`;
  ctx.fillStyle = tension >= 82 ? '#ff8a7a' : '#ffffff';
  ctx.fillText(`TENSION ${tension}%`, x + w / 2, y + h + 16);
}

function drawToast(ctx, state) {
  const toast = state.toast;
  const rise = Math.min(1, toast.age * 3);
  const y = 150 - rise * 10;
  const text = `+ ${toast.species.name}  ${toast.kg.toFixed(1)} kg  $${toast.price}${toast.bonus ? '  ★ BONUS ×2' : ''}`;
  ctx.font = `800 24px ${FONT}`;
  const w = ctx.measureText(text).width + 90;
  panel(ctx, VIEW.width / 2 - w / 2, y - 26, w, 52, 12, 'rgba(10,40,24,0.88)');
  drawFish(ctx, toast.species, VIEW.width / 2 - w / 2 + 34, y, 44, state.animTime * 8, false);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d8ffd8';
  ctx.fillText(text, VIEW.width / 2 + 24, y + 1);
}

function drawMessage(ctx, state) {
  ctx.font = `700 19px ${FONT}`;
  const w = ctx.measureText(state.message).width + 36;
  panel(ctx, VIEW.width / 2 - w / 2, 108, w, 36, 10, 'rgba(8,18,30,0.7)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(state.message, VIEW.width / 2, 127);
}

function drawTitle(ctx, state, best) {
  panel(ctx, 290, 120, 700, 400, 20, 'rgba(8,20,34,0.92)');
  ctx.textAlign = 'center';
  ctx.font = `900 56px ${FONT}`;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('HOOK & LINE', VIEW.width / 2, 190);
  ctx.font = `800 30px ${FONT}`;
  ctx.fillStyle = '#9fd8f0';
  ctx.fillText('· DEEP WATERS ·', VIEW.width / 2, 232);
  ctx.font = `600 20px ${FONT}`;
  ctx.fillStyle = '#e8f2f8';
  const lines = [
    'Hold SPACE to charge, release to cast deep.',
    'Hook on the hard dunk, then reel against the tension bar.',
    'Too much red snaps the line. Too much slack loses the fish.',
    'Sell the day\u2019s catch. A 4th snap ends the run.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 288 + i * 32));
  ctx.font = `800 24px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Press SPACE or click to start fishing', VIEW.width / 2, 452);
  if (best > 0) {
    ctx.font = `700 19px ${FONT}`;
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`Personal best day: $${best}`, VIEW.width / 2, 488);
  }
  // Species teaser row.
  const ids = ['bluegill', 'perch', 'bass', 'walleye', 'pike', 'muskie'];
  ids.forEach((id, i) => {
    drawFish(ctx, speciesById(id), 430 + i * 84, 548, 62, state.animTime * 5 + i, false);
  });
}

function drawLogPanel(ctx, state) {
  const px = 250;
  const py = 78;
  const pw = 780;
  const ph = 566;
  panel(ctx, px, py, pw, ph, 18, 'rgba(16,30,44,0.97)');
  ctx.strokeStyle = '#c9a35c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `900 34px ${FONT}`;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(state.dayEnded ? `DAY ${state.day} COMPLETE — CATCH SOLD` : `CATCH LOG — DAY ${state.day}`, VIEW.width / 2, py + 44);

  // Table header.
  ctx.font = `700 17px ${FONT}`;
  ctx.fillStyle = '#9fd8f0';
  const cols = { fish: px + 70, name: px + 130, count: px + 430, best: px + 540, sub: px + 680 };
  ctx.textAlign = 'left';
  ctx.fillText('SPECIES', cols.name, py + 86);
  ctx.textAlign = 'center';
  ctx.fillText('CAUGHT', cols.count, py + 86);
  ctx.fillText('BEST', cols.best, py + 86);
  ctx.textAlign = 'right';
  ctx.fillText('WORTH', cols.sub + 40, py + 86);
  ctx.strokeStyle = 'rgba(201,163,92,0.6)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(px + 30, py + 100);
  ctx.lineTo(px + pw - 30, py + 100);
  ctx.stroke();

  let total = 0;
  const ids = ['bluegill', 'perch', 'crappie', 'bass', 'walleye', 'pike', 'muskie'];
  ids.forEach((id, i) => {
    const species = speciesById(id);
    const row = state.log[id];
    const y = py + 130 + i * 38;
    total += row.subtotal;
    if (i % 2 === 0) panel(ctx, px + 24, y - 18, pw - 48, 36, 8, 'rgba(255,255,255,0.05)');
    drawFish(ctx, species, cols.fish, y, 46, state.animTime * 4 + i * 1.3, false, row.count > 0 ? 1 : 0.35);
    ctx.font = `700 20px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = row.count > 0 ? '#ffffff' : 'rgba(200,215,228,0.45)';
    ctx.fillText(species.name, cols.name, y + 1);
    ctx.textAlign = 'center';
    ctx.fillText(row.count > 0 ? `× ${row.count}` : '—', cols.count, y + 1);
    ctx.fillText(row.count > 0 ? `${row.best.toFixed(1)} kg` : '—', cols.best, y + 1);
    ctx.textAlign = 'right';
    ctx.fillStyle = row.count > 0 ? '#ffd94d' : 'rgba(200,215,228,0.45)';
    ctx.fillText(row.count > 0 ? `$${row.subtotal}` : '—', cols.sub + 40, y + 1);
  });

  const totalY = py + 130 + 7 * 38 + 14;
  ctx.strokeStyle = 'rgba(201,163,92,0.6)';
  ctx.beginPath();
  ctx.moveTo(px + 30, totalY - 18);
  ctx.lineTo(px + pw - 30, totalY - 18);
  ctx.stroke();
  ctx.font = `900 28px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Day\u2019s worth', px + 40, totalY + 14);
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`$${total}`, px + pw - 40, totalY + 14);

  // Shop rows. A repair the wallet cannot cover reads as unavailable:
  // the row dims and the shortfall is spelled out.
  const shopY = totalY + 48;
  const affordable = state.money >= REPAIR_COST;
  ctx.save();
  if (!affordable) ctx.globalAlpha = 0.45;
  panel(ctx, px + 30, shopY, pw - 60, 40, 10, affordable && state.snapsUsed > 0 ? 'rgba(47,158,95,0.35)' : 'rgba(255,255,255,0.06)');
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`[R]  Repair line — $${REPAIR_COST}   (snaps used: ${state.snapsUsed}/3)`, px + 48, shopY + 21);
  ctx.restore();
  ctx.font = `700 20px ${FONT}`;
  ctx.textAlign = 'right';
  if (affordable) {
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`You have $${state.money}`, px + pw - 48, shopY + 21);
  } else {
    ctx.fillStyle = '#d97b6c';
    ctx.fillText(`Need $${REPAIR_COST - state.money} more`, px + pw - 48, shopY + 21);
  }
  panel(ctx, px + 30, shopY + 50, pw - 60, 40, 10, 'rgba(255,255,255,0.06)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(state.dayEnded ? '[Enter]  Start the next day' : '[Enter]  Start next day      [L]  Back to fishing', px + 48, shopY + 71);
}

function drawGameOver(ctx, state, best) {
  panel(ctx, 330, 150, 620, 420, 20, 'rgba(8,20,34,0.95)');
  ctx.textAlign = 'center';
  ctx.font = `900 52px ${FONT}`;
  ctx.fillStyle = '#ff7a6b';
  ctx.fillText('GAME OVER', VIEW.width / 2, 224);
  ctx.font = `600 21px ${FONT}`;
  ctx.fillStyle = '#cfe6f5';
  ctx.fillText('The line snapped one time too many.', VIEW.width / 2, 262);
  ctx.font = `800 26px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Today's earnings: $${state.score}   Wallet: $${state.money}`, VIEW.width / 2, 322);
  ctx.fillText(`Fish caught: ${state.catchCount}`, VIEW.width / 2, 362);
  ctx.fillText(state.biggestKg > 0 ? `Biggest fish: ${state.biggestName} · ${state.biggestKg.toFixed(1)} kg` : 'Biggest fish: none', VIEW.width / 2, 402);
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`Personal best: $${Math.max(best, state.score)}`, VIEW.width / 2, 442);
  ctx.font = `800 23px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Press SPACE or click to fish again', VIEW.width / 2, 512);
}

function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(5,12,22,0.5)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  ctx.textAlign = 'center';
  ctx.font = `900 44px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('PAUSED', VIEW.width / 2, 350);
  ctx.font = `700 20px ${FONT}`;
  ctx.fillText('Press P to keep fishing', VIEW.width / 2, 392);
}
