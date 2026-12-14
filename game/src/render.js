// The lake through one day: layered sky, sun and moon, hazed mountain
// ridges, two depths of pine forest, drifting volumetric clouds, and water
// with a reflection column, caustic streaks, light rays and a weedy
// lakebed. Four spots dress the same lake differently — lily pads, a dark
// deep channel, moonlit reef rocks. Everything is drawn in code and every
// animation reads state.animTime, so a seeded frame always paints the same.

import { MAX_SNAPS, PHASE, REPAIR_COST, bestComboMult, comboMult, dayPhase, rod, spot, weather } from './state.js';
import { drawFish, drawShadowFish } from './fishart.js';
import { BAITS, RODS, SPECIES, speciesById, SPOTS } from './species.js';

export const VIEW = { width: 1280, height: 720, waterY: 398 };
const DOCK = { x: 0, top: 428, width: 330 };
const HAND = { x: 262, y: 352 };
const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

// One palette per quarter of the day. Storm greys the sky and dims the sun
// on top of whichever palette is up.
const PALETTES = {
  dawn: {
    sky: ['#26356b', '#6e5589', '#d97e57', '#f7c873'],
    sun: { x: 884, y: 292, r: 30, color: '#ffd98a', glow: 'rgba(255,205,130,0.5)' },
    water: ['#41809f', '#2c6488', '#1d4a68', '#12334c'],
    hillFar: '#46587a', hillNear: '#2c4055', pineFar: '#33503e', pineNear: '#1d3527',
    cloudBase: 'rgba(255,178,140,0.5)', cloudTop: 'rgba(255,230,200,0.65)',
    reflect: 'rgba(255,214,140,', ray: 'rgba(255,224,160,',
  },
  noon: {
    sky: ['#2f6fc4', '#5ea4e0', '#a8d4f0', '#dff2fa'],
    sun: { x: 730, y: 104, r: 36, color: '#fff3c8', glow: 'rgba(255,244,190,0.45)' },
    water: ['#4d9ec4', '#357ca6', '#215c80', '#143c58'],
    hillFar: '#5d7ea3', hillNear: '#3a5a72', pineFar: '#3f6b4a', pineNear: '#26503a',
    cloudBase: 'rgba(210,230,245,0.55)', cloudTop: 'rgba(255,255,255,0.8)',
    reflect: 'rgba(255,246,200,', ray: 'rgba(255,250,220,',
  },
  dusk: {
    sky: ['#25255c', '#7a4468', '#dd6a4a', '#f7a856'],
    sun: { x: 946, y: 314, r: 34, color: '#ffb060', glow: 'rgba(255,170,90,0.55)' },
    water: ['#3d6d8c', '#2a5674', '#1a3c56', '#10273c'],
    hillFar: '#3c4668', hillNear: '#27354c', pineFar: '#2c4636', pineNear: '#18301f',
    cloudBase: 'rgba(240,150,110,0.5)', cloudTop: 'rgba(255,205,160,0.6)',
    reflect: 'rgba(255,190,110,', ray: 'rgba(255,200,140,',
  },
  night: {
    sky: ['#05081c', '#0d1634', '#182448', '#243058'],
    sun: { x: 905, y: 102, r: 25, color: '#e8eef4', glow: 'rgba(200,220,245,0.35)' },
    water: ['#1d4062', '#15314e', '#0d2138', '#071626'],
    hillFar: '#1c2946', hillNear: '#131f34', pineFar: '#16281e', pineNear: '#0b1c12',
    cloudBase: 'rgba(40,52,80,0.55)', cloudTop: 'rgba(90,108,140,0.4)',
    reflect: 'rgba(205,225,250,', ray: 'rgba(170,200,240,',
  },
};

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const shadows = [
    { x: 620, y: 492, size: 118, speed: 13, flip: false, phase: 0, species: 'perch' },
    { x: 905, y: 556, size: 168, speed: -9, flip: true, phase: 2, species: 'pike' },
    { x: 475, y: 606, size: 92, speed: 17, flip: false, phase: 4, species: 'bluegill' },
    { x: 1055, y: 468, size: 84, speed: -15, flip: true, phase: 1, species: 'bass' },
    { x: 745, y: 652, size: 205, speed: 7, flip: false, phase: 3, species: 'walleye' },
    { x: 380, y: 540, size: 70, speed: 21, flip: false, phase: 5, species: 'crappie' },
  ];
  return {
    draw(state, best) {
      drawScene(ctx, state, shadows);
      drawHud(ctx, state, best);
    },
  };
}

function palette(state) {
  return PALETTES[dayPhase(state)];
}

function drawScene(ctx, state, shadows) {
  drawSky(ctx, state);
  drawRidges(ctx, state);
  drawWater(ctx, state, shadows);
  drawDepthRuler(ctx, state);
  drawDockAndFisher(ctx, state);
  drawLineAndBobber(ctx, state);
  drawParticles(ctx, state);
  if (state.phase === PHASE.BITE) drawBiteMark(ctx, state);
  if (state.phase === PHASE.CAUGHT && state.toast) drawCaughtFish(ctx, state);
  if (weather(state) === 'storm') drawRain(ctx, state);
  if (weather(state) === 'windy') drawWind(ctx, state);
  const ph = dayPhase(state);
  if (ph === 'dusk' || ph === 'night') drawFireflies(ctx, state);
}

function drawSky(ctx, state) {
  const pal = palette(state);
  const storm = weather(state) === 'storm';
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW.waterY);
  if (storm) {
    grad.addColorStop(0, '#232b3a');
    grad.addColorStop(0.6, '#3d4759');
    grad.addColorStop(1, '#5d6470');
  } else {
    grad.addColorStop(0, pal.sky[0]);
    grad.addColorStop(0.45, pal.sky[1]);
    grad.addColorStop(0.75, pal.sky[2]);
    grad.addColorStop(1, pal.sky[3]);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW.width, VIEW.waterY);

  if (dayPhase(state) === 'night' && !storm) drawStars(ctx, state);

  // Sun or moon with a soft halo, and god-ray wedges fanning from it.
  const sun = pal.sun;
  const halo = ctx.createRadialGradient(sun.x, sun.y, 6, sun.x, sun.y, 210);
  halo.addColorStop(0, storm ? 'rgba(215,218,210,0.22)' : pal.sun.glow);
  halo.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sun.x - 220, sun.y - 220, 440, 440);
  if (!storm && dayPhase(state) !== 'night') {
    ctx.fillStyle = 'rgba(255,226,160,0.055)';
    for (let i = 0; i < 5; i += 1) {
      const spread = (i - 2) * 0.16 + Math.sin(state.animTime * 0.3 + i) * 0.012;
      ctx.beginPath();
      ctx.moveTo(sun.x, sun.y);
      ctx.lineTo(sun.x + Math.sin(spread) * 560 - 34, sun.y + Math.cos(spread) * 560);
      ctx.lineTo(sun.x + Math.sin(spread) * 560 + 34, sun.y + Math.cos(spread) * 560);
      ctx.closePath();
      ctx.fill();
    }
  }
  ctx.fillStyle = storm ? '#c9cdc6' : sun.color;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.r, 0, Math.PI * 2);
  ctx.fill();
  if (dayPhase(state) === 'night') {
    // Crescent shadow and a couple of moon maria.
    ctx.fillStyle = pal.sky[1];
    ctx.beginPath();
    ctx.arc(sun.x + 11, sun.y - 5, sun.r * 0.86, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(160,175,195,0.5)';
    ctx.beginPath();
    ctx.arc(sun.x - 8, sun.y + 4, 5, 0, Math.PI * 2);
    ctx.arc(sun.x - 2, sun.y - 9, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }
  drawClouds(ctx, state, pal, storm);
}

function drawStars(ctx, state) {
  ctx.fillStyle = '#ffffff';
  for (let i = 0; i < 70; i += 1) {
    const x = (i * 173 + 41) % 1280;
    const y = 66 + ((i * 97 + 13) % 210);
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(state.animTime * 0.8 + i * 1.7));
    ctx.globalAlpha = tw * 0.85;
    ctx.fillRect(x, y, i % 5 === 0 ? 2.4 : 1.5, i % 5 === 0 ? 2.4 : 1.5);
  }
  ctx.globalAlpha = 1;
}

function drawClouds(ctx, state, pal, storm) {
  const drift = state.animTime * 3.2;
  // Clusters sit low enough that even the highest crest puff clears
  // y=120, and the clip below guarantees no cloud pixel ever paints
  // behind the spot tabs (which occupy y 66-108) at any drift offset.
  const clusters = [[210, 172, 1], [580, 158, 0.8], [1010, 188, 1.15], [820, 154, 0.65]];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 120, VIEW.width, VIEW.waterY - 120);
  ctx.clip();
  // Main puffs plus smaller satellite puffs so the silhouette breaks up
  // like a real cumulus instead of reading as one flat ellipse.
  const puffs = [[0, 0, 86, 17], [-58, 5, 58, 13], [60, 4, 64, 14], [-24, -11, 52, 13], [30, -9, 46, 12], [2, -16, 38, 11], [-88, 9, 33, 9], [94, 8, 35, 10], [-42, -18, 25, 9], [54, -15, 23, 8]];
  for (let c = 0; c < clusters.length; c += 1) {
    const [cx, cy, s] = clusters[c];
    const x = (((cx + drift * (0.7 + c * 0.18)) % 1520) + 1520) % 1520 - 120;
    // Body first, with a flattened belly so the base sits level.
    ctx.fillStyle = storm ? 'rgba(30,36,48,0.88)' : pal.cloudBase;
    ctx.beginPath();
    for (const [dx, dy, rx, ry] of puffs) ctx.ellipse(x + dx * s, cy + dy * s + 5, rx * s, ry * s, 0, 0, Math.PI * 2);
    ctx.ellipse(x, cy + 12 * s, 104 * s, 8 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    // Stronger shaded underside: a darker band hugging the belly.
    ctx.fillStyle = storm ? 'rgba(10,14,22,0.55)' : 'rgba(72,84,118,0.30)';
    ctx.beginPath();
    for (const [dx, dy, rx, ry] of puffs) ctx.ellipse(x + dx * s, cy + dy * s + 10, rx * s * 0.92, ry * s * 0.66, 0, 0, Math.PI * 2);
    ctx.fill();
    // Lit tops, then small bright crests on the highest puffs.
    ctx.fillStyle = storm ? 'rgba(84,94,112,0.6)' : pal.cloudTop;
    ctx.beginPath();
    for (const [dx, dy, rx, ry] of puffs) ctx.ellipse(x + dx * s, cy + dy * s - 4, rx * s * 0.82, ry * s * 0.8, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = storm ? 'rgba(120,132,152,0.5)' : 'rgba(255,255,255,0.35)';
    ctx.beginPath();
    for (const [dx, dy, rx, ry] of puffs.slice(3, 6)) ctx.ellipse(x + dx * s, cy + dy * s - 9, rx * s * 0.5, ry * s * 0.55, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

// A fixed 0-30m ruler down the right edge of the water column, so cast
// depth reads against the lake itself. The gold marker rides at the
// current cast/hook depth; the shop modal is free to cover the ruler.
function drawDepthRuler(ctx, state) {
  const x = 1254;
  const top = 408;
  const bottom = 652;
  const yFor = (d) => top + (d / 30) * (bottom - top);
  ctx.save();
  panel(ctx, 1198, 400, 78, 262, 10, 'rgba(8,18,30,0.45)');
  ctx.textBaseline = 'middle';
  ctx.strokeStyle = 'rgba(200,230,250,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, top);
  ctx.lineTo(x, bottom);
  ctx.stroke();
  ctx.font = `700 11px ${FONT}`;
  ctx.textAlign = 'right';
  ctx.fillStyle = 'rgba(210,235,250,0.85)';
  const cap = spot(state).depthCap;
  for (let d = 0; d <= 30; d += 1) {
    const y = yFor(d);
    ctx.beginPath();
    ctx.moveTo(x - (d % 5 === 0 ? 7 : 3.5), y);
    ctx.lineTo(x, y);
    ctx.stroke();
    if (d % 5 === 0 && !(state.depth > 0 && Math.abs(d - state.depth) < 1.8) && Math.abs(d - cap) >= 1.5) ctx.fillText(`${d}m`, x - 10, y + 1);
  }
  // Reachable band: water deeper than this spot's cap is dimmed out, so
  // the ruler shows where a cast here can actually land. The overlay is
  // deliberately heavy (0.72) so the lit 0-cap band still reads as a
  // bright strip at thumbnail size; the gold cap line and its label are
  // drawn after it and stay at full strength.
  if (cap < 30) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(1198, 400, 78, 262, 10);
    ctx.clip();
    ctx.fillStyle = 'rgba(4,10,20,0.72)';
    ctx.fillRect(1198, yFor(cap), 78, 662 - yFor(cap));
    ctx.restore();
  }
  ctx.strokeStyle = '#ffd94d';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(1202, yFor(cap));
  ctx.lineTo(x, yFor(cap));
  ctx.stroke();
  ctx.font = `800 10.5px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`max ${cap}m`, 1204, yFor(cap) + (cap >= 30 ? -8 : 9));
  if (state.depth > 0) {
    const y = yFor(Math.min(30, state.depth));
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(x + 2, y);
    ctx.lineTo(x + 13, y - 6);
    ctx.lineTo(x + 13, y + 6);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#ffd94d';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(x - 14, y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.font = `800 12px ${FONT}`;
    const label = `${state.depth.toFixed(1)}m`;
    const w = ctx.measureText(label).width + 10;
    panel(ctx, x - 16 - w, y - 10, w, 20, 6, 'rgba(8,18,30,0.88)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(label, x - 16 - w / 2, y + 1);
  }
  ctx.restore();
}

function pine(ctx, x, baseY, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(x, baseY - h);
  ctx.lineTo(x - h * 0.3, baseY - h * 0.42);
  ctx.lineTo(x - h * 0.16, baseY - h * 0.44);
  ctx.lineTo(x - h * 0.36, baseY);
  ctx.lineTo(x + h * 0.36, baseY);
  ctx.lineTo(x + h * 0.16, baseY - h * 0.44);
  ctx.lineTo(x + h * 0.3, baseY - h * 0.42);
  ctx.closePath();
  ctx.fill();
}

function drawRidges(ctx, state) {
  const pal = palette(state);
  // Far mountain ridge in haze.
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  ctx.lineTo(0, 322);
  ctx.quadraticCurveTo(180, 252, 380, 300);
  ctx.quadraticCurveTo(520, 262, 700, 308);
  ctx.quadraticCurveTo(920, 352, 1280, 288);
  ctx.lineTo(1280, VIEW.waterY);
  ctx.closePath();
  ctx.fill();
  // Haze band where the ridge meets the sky.
  const haze = ctx.createLinearGradient(0, 280, 0, VIEW.waterY);
  haze.addColorStop(0, 'rgba(255,255,255,0)');
  haze.addColorStop(1, dayPhase(state) === 'night' ? 'rgba(120,150,200,0.10)' : 'rgba(255,230,200,0.16)');
  ctx.fillStyle = haze;
  ctx.fillRect(0, 280, VIEW.width, VIEW.waterY - 280);
  // Near ridge.
  ctx.fillStyle = pal.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  ctx.lineTo(0, 352);
  ctx.quadraticCurveTo(320, 316, 640, 350);
  ctx.quadraticCurveTo(960, 380, 1280, 336);
  ctx.lineTo(1280, VIEW.waterY);
  ctx.closePath();
  ctx.fill();
  // Far pine layer: small, pale, on the near ridge.
  for (let x = 14; x < 1280; x += 30) {
    const h = 22 + 9 * Math.abs(Math.sin(x * 0.37));
    pine(ctx, x, 372 + 6 * Math.sin(x * 0.021), h, pal.pineFar);
  }
  // Near pine layer: tall and dark at the water's edge, with trunks.
  for (let x = 26; x < 1280; x += 52) {
    const h = 40 + 16 * Math.abs(Math.sin(x * 0.19 + 2));
    const baseY = 398;
    ctx.fillStyle = '#241a10';
    ctx.fillRect(x - 2.5, baseY - 9, 5, 9);
    pine(ctx, x, baseY - 6, h, pal.pineNear);
  }
}

const LILY_PADS = [
  [780, 424, 30], [850, 444, 38], [930, 418, 26], [1010, 452, 42], [1090, 428, 30],
  [1160, 460, 36], [880, 478, 28], [1040, 492, 30], [1180, 410, 22], [720, 452, 22],
];
const WEEDS = [420, 500, 585, 665, 760, 850, 945, 1035, 1125, 1205, 460, 700, 900, 1080];
const ROCKS = [[520, 664, 46, 15], [640, 688, 60, 18], [820, 672, 52, 16], [980, 694, 70, 20], [1140, 668, 48, 14], [430, 692, 40, 13]];

function drawWater(ctx, state, shadows) {
  const t = state.animTime;
  const pal = palette(state);
  const storm = weather(state) === 'storm';
  const accent = spot(state).accent;
  const grad = ctx.createLinearGradient(0, VIEW.waterY, 0, VIEW.height);
  grad.addColorStop(0, pal.water[0]);
  grad.addColorStop(0.18, pal.water[1]);
  grad.addColorStop(0.55, pal.water[2]);
  grad.addColorStop(1, pal.water[3]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, VIEW.waterY, VIEW.width, VIEW.height - VIEW.waterY);
  if (storm) {
    ctx.fillStyle = 'rgba(18,28,42,0.22)';
    ctx.fillRect(0, VIEW.waterY, VIEW.width, VIEW.height - VIEW.waterY);
  }
  if (accent === 'deep') {
    // The channel: a darker trench running off to the right.
    const trench = ctx.createLinearGradient(560, 0, 1280, 0);
    trench.addColorStop(0, 'rgba(4,16,30,0)');
    trench.addColorStop(1, 'rgba(4,16,30,0.42)');
    ctx.fillStyle = trench;
    ctx.fillRect(560, VIEW.waterY, 720, VIEW.height - VIEW.waterY);
  }

  // Underwater light rays slanting from the surface.
  ctx.fillStyle = `${pal.ray}${dayPhase(state) === 'night' ? 0.05 : 0.07})`;
  for (let i = 0; i < 4; i += 1) {
    const x = 480 + i * 190 + Math.sin(t * 0.4 + i * 2) * 14;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.waterY);
    ctx.lineTo(x + 46, VIEW.waterY);
    ctx.lineTo(x + 130, 640);
    ctx.lineTo(x + 60, 640);
    ctx.closePath();
    ctx.fill();
  }

  // Sun/moon reflection column: shimmering dashes under the light.
  const sun = pal.sun;
  ctx.lineWidth = 2.6;
  ctx.lineCap = 'round';
  for (let row = 0; row < 16; row += 1) {
    const y = VIEW.waterY + 12 + row * 15;
    const spread = 26 + row * 7;
    const wob = Math.sin(t * 2.1 + row * 1.6) * (6 + row * 0.8);
    const alpha = Math.max(0, 0.5 - row * 0.028) * (storm ? 0.4 : 1);
    ctx.strokeStyle = `${pal.reflect}${alpha})`;
    ctx.beginPath();
    ctx.moveTo(sun.x - spread + wob, y);
    ctx.lineTo(sun.x + spread * (0.5 + 0.3 * Math.sin(t * 1.3 + row)) + wob, y);
    ctx.stroke();
  }

  // Caustic streaks drifting through the shallows.
  ctx.strokeStyle = `${pal.ray}0.16)`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let i = 0; i < 34; i += 1) {
    const x = ((i * 131 + t * 16) % 1340) - 30;
    const y = 428 + ((i * 61) % 250);
    const len = 14 + (i % 4) * 7;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len / 2, y - 3, x + len, y);
  }
  ctx.stroke();

  drawLakebed(ctx, state, accent);

  // Shadow fish gliding under the surface, patterned by species.
  for (const s of shadows) {
    const span = 1520;
    let x = (((s.x + t * s.speed) % span) + span) % span - 120;
    const depthScale = 1 - Math.max(0, (s.y - 460)) * 0.0006;
    drawShadowFish(ctx, x, s.y + Math.sin(t * 0.7 + s.phase) * 6, s.size * depthScale, t * 3 + s.phase, s.flip, speciesById(s.species));
  }
  if (accent === 'lily' || accent === 'moon') {
    // A golden rumour circles the pads and the reef.
    const kx = 980 + Math.sin(t * 0.35) * 90;
    const ky = 500 + Math.cos(t * 0.5) * 16;
    drawShadowFish(ctx, kx, ky, 92, t * 2.6, Math.cos(t * 0.35) < 0, speciesById('koi'));
  }
  // The fish on the hook, turning toward the bait while it waits. It
  // sits at the hook's real depth on the ruler's own mapping (408px at
  // 0m, 652px at 30m), so the picture and the ruler agree.
  if ((state.phase === PHASE.WAITING || state.phase === PHASE.BITE) && state.current) {
    const bite = state.phase === PHASE.BITE;
    const fx = state.bobber.x - (bite ? 58 : 84);
    const fy = 408 + (Math.min(30, state.depth) / 30) * 244 + Math.sin(t * 2.4) * 3;
    ctx.save();
    ctx.translate(fx, fy);
    ctx.rotate(bite ? -0.32 : -0.12);
    drawShadowFish(ctx, 0, 0, 104, t * 5, true, state.current.species);
    ctx.restore();
  }

  // Wave strips: choppier and brighter in wind and storm.
  const chop = weather(state) === 'storm' ? 5.5 : weather(state) === 'windy' ? 4 : 2.4;
  for (let row = 0; row < 9; row += 1) {
    const y = VIEW.waterY + 12 + row * 34;
    ctx.strokeStyle = `rgba(190,225,245,${0.15 - row * 0.011 + (storm ? 0.06 : 0)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    for (let x = 0; x <= VIEW.width; x += 16) {
      const yy = y + Math.sin(x * 0.02 + t * 1.7 + row * 1.3) * chop;
      if (x === 0) ctx.moveTo(x, yy);
      else ctx.lineTo(x, yy);
    }
    ctx.stroke();
  }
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

  // Lily pads: a full bed at Lily Bay, a stray few elsewhere.
  const pads = accent === 'lily' ? LILY_PADS : accent === 'dock' ? LILY_PADS.slice(0, 2) : [];
  for (let i = 0; i < pads.length; i += 1) {
    const [x, y, r] = pads[i];
    const bobY = y + Math.sin(t * 1.4 + i * 1.9) * 1.6;
    ctx.fillStyle = i % 2 ? '#2e6b34' : '#357a3c';
    ctx.beginPath();
    ctx.ellipse(x, bobY, r, r * 0.32, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(x, bobY);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,50,24,0.5)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(x, bobY);
    ctx.lineTo(x + r * 0.7, bobY - r * 0.1);
    ctx.stroke();
    if (i % 3 === 0) {
      ctx.fillStyle = '#f2a7c3';
      ctx.beginPath();
      ctx.arc(x - r * 0.3, bobY - 3, 4.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffd94d';
      ctx.beginPath();
      ctx.arc(x - r * 0.3, bobY - 3, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Surface line and ripples.
  ctx.strokeStyle = 'rgba(230,245,255,0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, VIEW.waterY);
  for (let x = 0; x <= VIEW.width; x += 16) ctx.lineTo(x, VIEW.waterY + Math.sin(x * 0.03 + t * 2) * 1.6);
  ctx.stroke();
  for (const r of state.ripples) {
    const p = r.age / r.life;
    ctx.strokeStyle = `rgba(220,240,255,${0.55 * (1 - p)})`;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 8 + p * 46, 2.5 + p * 9, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = `rgba(220,240,255,${0.3 * (1 - p)})`;
    ctx.beginPath();
    ctx.ellipse(r.x, r.y, 4 + p * 26, 1.6 + p * 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawLakebed(ctx, state, accent) {
  const t = state.animTime;
  // Dark bed band along the bottom.
  const bed = ctx.createLinearGradient(0, 630, 0, VIEW.height);
  bed.addColorStop(0, 'rgba(6,20,30,0)');
  bed.addColorStop(1, 'rgba(6,20,30,0.55)');
  ctx.fillStyle = bed;
  ctx.fillRect(0, 630, VIEW.width, VIEW.height - 630);
  // Rocks.
  for (const [x, y, rx, ry] of ROCKS) {
    ctx.fillStyle = accent === 'moon' && x > 800 ? '#2c3a4c' : '#24343e';
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(190,220,240,0.12)';
    ctx.beginPath();
    ctx.ellipse(x - rx * 0.3, y - ry * 0.5, rx * 0.4, ry * 0.4, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  if (accent === 'moon') {
    // Reef boulders stacked on the right, catching the moonlight.
    for (const [x, y, r] of [[1010, 610, 34], [1075, 588, 26], [1145, 618, 30], [1045, 640, 22]]) {
      ctx.fillStyle = '#33455c';
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.62, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(205,228,250,0.2)';
      ctx.beginPath();
      ctx.ellipse(x - r * 0.3, y - r * 0.3, r * 0.45, r * 0.24, -0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Swaying weeds.
  ctx.lineCap = 'round';
  for (let i = 0; i < WEEDS.length; i += 1) {
    const x = WEEDS[i];
    const h = 54 + (i % 4) * 16;
    const sway = Math.sin(t * 1.2 + i * 1.4) * 9;
    ctx.strokeStyle = i % 2 ? 'rgba(46,110,60,0.75)' : 'rgba(34,92,52,0.8)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(x, VIEW.height);
    ctx.quadraticCurveTo(x + sway * 0.4, VIEW.height - h * 0.55, x + sway, VIEW.height - h);
    ctx.stroke();
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(x + 7, VIEW.height);
    ctx.quadraticCurveTo(x + 7 - sway * 0.3, VIEW.height - h * 0.4, x + 7 - sway * 0.7, VIEW.height - h * 0.72);
    ctx.stroke();
  }
}

function drawRain(ctx, state) {
  const t = state.animTime * 620;
  // Rain is clipped below the top HUD bar so the numbers stay clean.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 62, VIEW.width, VIEW.height - 62);
  ctx.clip();
  ctx.strokeStyle = 'rgba(205,220,235,0.5)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i < 80; i += 1) {
    const x = ((i * 173 + t * 0.35) % 1320) - 20;
    const y = 62 + ((i * 97 + t) % 658);
    ctx.moveTo(x, y);
    ctx.lineTo(x - 6, y + 19);
  }
  ctx.stroke();
  ctx.restore();
  drawWind(ctx, state);
}

function drawWind(ctx, state) {
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 62, VIEW.width, 340);
  ctx.clip();
  ctx.strokeStyle = 'rgba(215,230,242,0.26)';
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let i = 0; i < 7; i += 1) {
    const x = ((i * 311 + state.animTime * 260) % 1500) - 120;
    const y = 96 + i * 40 + Math.sin(state.animTime * 2 + i) * 5;
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + 55, y - 6, x + 118, y + 2);
  }
  ctx.stroke();
  ctx.restore();
}

function drawFireflies(ctx, state) {
  const t = state.animTime;
  for (let i = 0; i < 16; i += 1) {
    const x = 90 + ((i * 211) % 1100) + Math.sin(t * 0.6 + i * 2.3) * 22;
    const y = 330 + ((i * 67) % 130) + Math.cos(t * 0.8 + i * 1.7) * 12;
    const glow = 0.25 + 0.75 * Math.abs(Math.sin(t * 1.4 + i * 2.9));
    ctx.fillStyle = `rgba(255,230,130,${0.16 * glow})`;
    ctx.beginPath();
    ctx.arc(x, y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `rgba(255,238,160,${0.9 * glow})`;
    ctx.beginPath();
    ctx.arc(x, y, 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

function rodTip(state) {
  const bend = state.phase === PHASE.REELING ? state.tension / 100 : state.phase === PHASE.CHARGING ? state.power * 0.5 : 0.12;
  return {
    x: HAND.x + 122 - bend * 52,
    y: HAND.y - 122 + bend * 58,
    bend,
  };
}

function drawDockAndFisher(ctx, state) {
  const t = state.animTime;
  // Posts going into the water, with ripple rings around them.
  ctx.fillStyle = '#43301d';
  for (const px of [36, 150, 264]) ctx.fillRect(px, DOCK.top, 16, 130);
  ctx.strokeStyle = 'rgba(220,240,255,0.35)';
  ctx.lineWidth = 1.8;
  for (const px of [44, 158, 272]) {
    const p = (t * 0.5 + px * 0.01) % 1;
    ctx.beginPath();
    ctx.ellipse(px, 404, 10 + p * 16, 3 + p * 4, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Planks with grain.
  ctx.fillStyle = '#6e4f2e';
  ctx.fillRect(0, DOCK.top, DOCK.width, 16);
  ctx.fillStyle = '#7d5a35';
  for (let x = 4; x < DOCK.width; x += 44) ctx.fillRect(x, DOCK.top + 2, 38, 5);
  ctx.strokeStyle = 'rgba(30,18,8,0.55)';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let x = 42; x < DOCK.width; x += 44) { ctx.moveTo(x, DOCK.top); ctx.lineTo(x, DOCK.top + 16); }
  for (let x = 10; x < DOCK.width; x += 22) { ctx.moveTo(x, DOCK.top + 11); ctx.lineTo(x + 12, DOCK.top + 11); }
  ctx.stroke();
  // Tackle box and bucket.
  ctx.fillStyle = '#a83a2e';
  ctx.fillRect(84, DOCK.top - 20, 46, 20);
  ctx.fillStyle = '#7e2a20';
  ctx.fillRect(84, DOCK.top - 24, 46, 6);
  ctx.fillStyle = '#d8b25c';
  ctx.fillRect(102, DOCK.top - 13, 10, 5);
  ctx.fillStyle = '#8b95a1';
  ctx.beginPath();
  ctx.moveTo(150, DOCK.top - 18);
  ctx.lineTo(176, DOCK.top - 18);
  ctx.lineTo(172, DOCK.top);
  ctx.lineTo(154, DOCK.top);
  ctx.closePath();
  ctx.fill();
  // Lantern on the end post: framed glass with cross bars, lit at dusk
  // and night, cold grey glass by day.
  const ph = dayPhase(state);
  const lit = ph === 'dusk' || ph === 'night';
  const lx = 309;
  const ly = DOCK.top - 46;
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(306, DOCK.top - 34, 6, 34);
  if (lit) {
    const glow = ctx.createRadialGradient(lx, ly, 2, lx, ly, 64);
    glow.addColorStop(0, 'rgba(255,205,110,0.5)');
    glow.addColorStop(1, 'rgba(255,205,110,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(lx - 64, ly - 64, 128, 128);
  }
  const glass = ctx.createLinearGradient(0, ly - 12, 0, ly + 12);
  if (lit) {
    glass.addColorStop(0, '#ffe9a8');
    glass.addColorStop(0.55, '#ffc95e');
    glass.addColorStop(1, '#f59b3c');
  } else {
    glass.addColorStop(0, '#6a7684');
    glass.addColorStop(0.55, '#525e6a');
    glass.addColorStop(1, '#454f5a');
  }
  ctx.fillStyle = glass;
  ctx.fillRect(lx - 8, ly - 12, 16, 24);
  if (lit) {
    ctx.fillStyle = '#fff3c8';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 2, 3.2, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb060';
    ctx.beginPath();
    ctx.ellipse(lx, ly + 4, 1.8, 3.2, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = '#2c2118';
  ctx.lineWidth = 2;
  ctx.strokeRect(lx - 8, ly - 12, 16, 24);
  ctx.beginPath();
  ctx.moveTo(lx, ly - 12);
  ctx.lineTo(lx, ly + 12);
  ctx.moveTo(lx - 8, ly);
  ctx.lineTo(lx + 8, ly);
  ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.beginPath();
  ctx.moveTo(lx - 10, ly - 12);
  ctx.lineTo(lx + 10, ly - 12);
  ctx.lineTo(lx + 6, ly - 17);
  ctx.lineTo(lx - 6, ly - 17);
  ctx.closePath();
  ctx.fill();
  ctx.fillRect(lx - 2, ly - 21, 4, 4);
  ctx.fillRect(lx - 10, ly + 12, 20, 4);
  // The dock sign carries the game's name in the world, kept small and
  // dark so it stays scenery rather than competing with the playfield.
  ctx.fillStyle = '#43301d';
  ctx.fillRect(18, DOCK.top - 64, 7, 64);
  ctx.fillStyle = '#4a3319';
  ctx.beginPath();
  ctx.roundRect(12, DOCK.top - 90, 136, 33, 5);
  ctx.fill();
  ctx.strokeStyle = '#241708';
  ctx.lineWidth = 2;
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e8c98a';
  ctx.font = `900 14px ${FONT}`;
  ctx.fillText('HOOK & LINE', 80, DOCK.top - 79);
  ctx.font = `800 10px ${FONT}`;
  ctx.fillStyle = '#a9c4d6';
  ctx.fillText('· DEEP WATERS ·', 80, DOCK.top - 66);

  drawFisher(ctx, state);
  drawRod(ctx, state);
}

function drawFisher(ctx, state) {
  const x = 228;
  const feetY = DOCK.top;
  const lean = state.phase === PHASE.REELING ? -7 : state.phase === PHASE.CHARGING ? 4 : 0;
  ctx.save();
  ctx.translate(lean, 0);
  // Waders: dark olive legs to the knee, then boots.
  ctx.fillStyle = '#3d4a33';
  ctx.fillRect(x - 12, feetY - 54, 11, 50);
  ctx.fillRect(x + 4, feetY - 54, 11, 50);
  ctx.fillStyle = '#2c3625';
  ctx.fillRect(x - 12, feetY - 24, 11, 5);
  ctx.fillRect(x + 4, feetY - 24, 11, 5);
  ctx.fillStyle = '#22252a';
  ctx.fillRect(x - 15, feetY - 6, 16, 6);
  ctx.fillRect(x + 3, feetY - 6, 16, 6);
  // Shirt, then the fishing vest over it with pockets and a fly patch.
  ctx.fillStyle = '#7a4a2a';
  ctx.beginPath();
  ctx.moveTo(x - 16, feetY - 54);
  ctx.lineTo(x - 13, feetY - 98);
  ctx.lineTo(x + 14, feetY - 98);
  ctx.lineTo(x + 17, feetY - 54);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#b45a2e';
  ctx.beginPath();
  ctx.moveTo(x - 13, feetY - 96);
  ctx.lineTo(x + 12, feetY - 96);
  ctx.lineTo(x + 15, feetY - 56);
  ctx.lineTo(x - 12, feetY - 56);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(60,26,8,0.3)';
  ctx.fillRect(x + 4, feetY - 96, 9, 40);
  ctx.strokeStyle = 'rgba(60,26,8,0.55)';
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x - 10, feetY - 88, 10, 9);
  ctx.strokeRect(x - 10, feetY - 72, 10, 9);
  ctx.fillStyle = '#e8e2d2';
  ctx.fillRect(x + 6, feetY - 86, 6, 8);
  // Head, beard, and a wide-brim hat.
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath();
  ctx.arc(x + 2, feetY - 109, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath();
  ctx.arc(x + 7, feetY - 101, 7.5, 0.2, Math.PI * 0.95);
  ctx.fill();
  ctx.fillStyle = '#2e5a3a';
  ctx.beginPath();
  ctx.ellipse(x + 2, feetY - 117, 21, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x + 2, feetY - 117, 12.5, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#17301f';
  ctx.fillRect(x - 10, feetY - 119, 25, 3.5);
  // Arms reaching to the rod grip, sleeves rolled.
  ctx.strokeStyle = '#7a4a2a';
  ctx.lineWidth = 9.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x + 10, feetY - 91);
  ctx.lineTo(HAND.x - 16, HAND.y + 3);
  ctx.stroke();
  ctx.strokeStyle = '#e8b48c';
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(x + 5, feetY - 84);
  ctx.lineTo(HAND.x - 27, HAND.y + 13);
  ctx.stroke();
  ctx.restore();
}

function drawRod(ctx, state) {
  const tip = rodTip(state);
  const bend = tip.bend;
  // Butt and grip.
  ctx.strokeStyle = '#241a10';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(HAND.x - 36, HAND.y + 17);
  ctx.lineTo(HAND.x - 4, HAND.y - 6);
  ctx.stroke();
  // Blank: bends harder as tension climbs, control point dragged down.
  const cx = HAND.x + 44 - bend * 18;
  const cy = HAND.y - 66 + bend * 30;
  ctx.strokeStyle = rod(state).id === 'bamboo' ? '#8a6a3a' : '#2c3440';
  ctx.lineWidth = 4.4;
  ctx.beginPath();
  ctx.moveTo(HAND.x - 6, HAND.y - 4);
  ctx.quadraticCurveTo(cx, cy, tip.x, tip.y);
  ctx.stroke();
  ctx.strokeStyle = rod(state).id === 'bamboo' ? '#a8874e' : '#4a586a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(HAND.x - 4, HAND.y - 6);
  ctx.quadraticCurveTo(cx + 2, cy - 2, tip.x, tip.y);
  ctx.stroke();
  // Line guides along the blank.
  ctx.strokeStyle = 'rgba(220,228,238,0.85)';
  ctx.lineWidth = 1.4;
  for (const gt of [0.3, 0.55, 0.8]) {
    const gx = (1 - gt) * (1 - gt) * (HAND.x - 6) + 2 * (1 - gt) * gt * cx + gt * gt * tip.x;
    const gy = (1 - gt) * (1 - gt) * (HAND.y - 4) + 2 * (1 - gt) * gt * cy + gt * gt * tip.y;
    ctx.beginPath();
    ctx.arc(gx, gy + 3, 2.6, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Reel with a handle that spins while reeling.
  ctx.fillStyle = '#20262e';
  ctx.beginPath();
  ctx.arc(HAND.x - 12, HAND.y + 14, 8.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#c8cfd8';
  ctx.beginPath();
  ctx.arc(HAND.x - 12, HAND.y + 14, 3.6, 0, Math.PI * 2);
  ctx.fill();
  const spin = state.phase === PHASE.REELING ? state.animTime * 16 : 0.7;
  ctx.strokeStyle = '#c8cfd8';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(HAND.x - 12, HAND.y + 14);
  ctx.lineTo(HAND.x - 12 + Math.cos(spin) * 9, HAND.y + 14 + Math.sin(spin) * 9);
  ctx.stroke();
}

function castPoint(state, t) {
  const x = state.castFrom.x + (state.castTo.x - state.castFrom.x) * t;
  const y = state.castFrom.y + (state.castTo.y - state.castFrom.y) * t - Math.sin(t * Math.PI) * 150;
  return { x, y };
}

function mouthOffset(species) {
  if (species.shape === 'pike' || species.shape === 'muskie') return 0.7;
  if (species.shape === 'sturgeon') return 0.62;
  return 0.46;
}

function lineEnd(state) {
  if (state.phase === PHASE.FLYING) return castPoint(state, Math.min(1, state.castT));
  if (state.phase === PHASE.REELING && state.current) {
    const size = 90 + state.current.kg * 22;
    return { x: state.fishPos.x - size * mouthOffset(state.current.species), y: state.fishPos.y + size * 0.03 };
  }
  if (state.phase === PHASE.WAITING || state.phase === PHASE.BITE) return { x: state.bobber.x, y: state.bobber.y - 4 };
  return null;
}

function drawLineAndBobber(ctx, state) {
  const tip = rodTip(state);
  const end = lineEnd(state);
  if (end) {
    // Cast trail: fading ghosts of the bobber along its arc.
    if (state.phase === PHASE.FLYING) {
      for (let i = 1; i <= 5; i += 1) {
        const tt = state.castT - i * 0.05;
        if (tt <= 0) break;
        const p = castPoint(state, tt);
        ctx.fillStyle = `rgba(245,250,255,${0.5 - i * 0.08})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.2 - i * 0.5, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    // The line sags in a catenary curve; tension pulls it straight.
    const sag = state.phase === PHASE.REELING
      ? (1 - state.tension / 100) * 40
      : state.phase === PHASE.FLYING ? -70 : 48;
    ctx.strokeStyle = 'rgba(245,250,255,0.92)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(tip.x, tip.y);
    ctx.quadraticCurveTo((tip.x + end.x) / 2, (tip.y + end.y) / 2 + sag, end.x, end.y);
    ctx.stroke();
    if (state.phase === PHASE.WAITING || state.phase === PHASE.BITE) {
      // The leader runs from the bobber all the way down to the fish's
      // mouth at hook depth — the same depth-mapped y the fish is
      // drawn at in drawWater.
      const bite = state.phase === PHASE.BITE;
      const fx = state.bobber.x - (bite ? 58 : 84);
      const fy = 408 + (Math.min(30, state.depth) / 30) * 244 + Math.sin(state.animTime * 2.4) * 3;
      const mouthX = state.current ? fx + 104 * mouthOffset(state.current.species) : end.x + 4;
      const mouthY = state.current ? fy - 104 * 0.06 : end.y + 52;
      ctx.strokeStyle = 'rgba(220,240,255,0.55)';
      ctx.beginPath();
      ctx.moveTo(end.x, end.y + 4);
      ctx.lineTo(mouthX, mouthY);
      ctx.stroke();
      // The bait itself, a pale speck at the hook.
      ctx.fillStyle = 'rgba(245,230,190,0.9)';
      ctx.beginPath();
      ctx.arc(mouthX, mouthY, 3, 0, Math.PI * 2);
      ctx.fill();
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
    const mouthX = state.fishPos.x - size * mouthOffset(state.current.species);
    const tailX = state.fishPos.x + size * 0.52;
    if (fishBottom > VIEW.waterY) {
      // Spray bursts off the mouth and the tail — never over the eye.
      ctx.strokeStyle = 'rgba(235,248,255,0.75)';
      ctx.lineWidth = 2;
      for (const [sx, dir] of [[mouthX, -1], [tailX, 1]]) {
        ctx.beginPath();
        for (let i = 0; i < 4; i += 1) {
          const a = -0.5 - i * 0.35;
          ctx.moveTo(sx, VIEW.waterY + 1);
          ctx.lineTo(sx + dir * Math.cos(a) * 16, VIEW.waterY + 1 + Math.sin(a) * 14);
        }
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(235,248,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(state.fishPos.x, VIEW.waterY + 2, size * 0.52, 6, 0, Math.PI, Math.PI * 2);
      ctx.stroke();
    }
    drawFish(ctx, state.current.species, state.fishPos.x, state.fishPos.y, size, wag, false);
    if (fishBottom > VIEW.waterY) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(state.fishPos.x, state.fishPos.y, size * 0.52, size * 0.23, 0, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = 'rgba(24,66,96,0.5)';
      ctx.fillRect(state.fishPos.x - size * 0.62, VIEW.waterY + 2, size * 1.24, fishBottom - VIEW.waterY);
      ctx.restore();
      ctx.strokeStyle = 'rgba(235,248,255,0.65)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.ellipse(state.fishPos.x, VIEW.waterY + 2, size * 0.42, 5, 0, 0, 2.35);
      ctx.stroke();
    }
    // Depth tag pinned under the fish, riding with it. The fish is at
    // the surface being landed, so the tag names where it was hooked.
    const tag = `Hooked at ${state.depth.toFixed(1)}m`;
    ctx.font = `700 14px ${FONT}`;
    const tw = ctx.measureText(tag).width + 18;
    const tx = Math.min(VIEW.width - tw - 8, Math.max(8, state.fishPos.x - tw / 2));
    const ty = state.fishPos.y + size * 0.3 + 12;
    panel(ctx, tx, ty, tw, 24, 7, 'rgba(8,18,30,0.72)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cfe6f5';
    ctx.fillText(tag, tx + tw / 2, ty + 12.5);
  }

  if (state.phase === PHASE.WAITING || state.phase === PHASE.BITE) {
    const tag = `Depth ${state.depth.toFixed(1)}m`;
    ctx.font = `700 14px ${FONT}`;
    const tw = ctx.measureText(tag).width + 18;
    const tx = Math.min(VIEW.width - tw - 8, Math.max(8, state.bobber.x - tw / 2));
    panel(ctx, tx, 478, tw, 24, 7, 'rgba(8,18,30,0.66)');
    ctx.textAlign = 'center';
    ctx.fillStyle = '#cfe6f5';
    ctx.fillText(tag, tx + tw / 2, 490.5);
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
  const pulse = 1 + 0.13 * Math.sin(state.animTime * 14);
  const y = VIEW.waterY - 62 + Math.sin(state.animTime * 10) * 3;
  // Shockwave ring rolling out from the dunked bobber.
  const ringP = (state.animTime * 1.6) % 1;
  ctx.strokeStyle = `rgba(255,120,100,${0.65 * (1 - ringP)})`;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(x, VIEW.waterY + 2, 12 + ringP * 64, 3 + ringP * 13, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(pulse, pulse);
  ctx.font = '900 66px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 8;
  ctx.strokeStyle = '#5a0d08';
  ctx.strokeText('!', 0, 0);
  ctx.fillStyle = '#ff3b2e';
  ctx.fillText('!', 0, 0);
  ctx.restore();
  // The caption sits at the action locus above the bobber; the bottom
  // pill keeps the shorter "Hook it now!" so the two never duplicate.
  ctx.font = '800 21px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.lineWidth = 5;
  ctx.strokeStyle = '#5a0d08';
  ctx.strokeText('SPACE!', x, y + 30);
  ctx.fillStyle = '#ffffff';
  ctx.fillText('SPACE!', x, y + 30);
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
  ctx.lineTo(430 - size * mouthOffset(toast.species), 324);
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

const PHASE_LABEL = { dawn: 'Dawn', noon: 'Noon', dusk: 'Dusk', night: 'Night' };
const WEATHER_LABEL = { calm: 'Calm', windy: 'Windy', storm: 'Storm' };

export function spotTabRects() {
  const w = 172;
  const gap = 8;
  const total = SPOTS.length * w + (SPOTS.length - 1) * gap;
  const x0 = VIEW.width / 2 - total / 2;
  return SPOTS.map((s, i) => ({ spotId: s.id, x: x0 + i * (w + gap), y: 66, w, h: 42 }));
}

function drawHud(ctx, state, best) {
  ctx.save();
  if (state.phase === PHASE.TITLE) { ctx.fillStyle = 'rgba(5,12,22,0.45)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
  if (state.logOpen) { ctx.fillStyle = 'rgba(5,12,22,0.52)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
  if (state.phase === PHASE.GAMEOVER) { ctx.fillStyle = 'rgba(5,12,22,0.55)'; ctx.fillRect(0, 0, VIEW.width, VIEW.height); }
  panel(ctx, 0, 0, VIEW.width, 60, 0, 'rgba(8,18,30,0.8)');
  ctx.textBaseline = 'middle';
  const modal = state.logOpen;

  if (!modal) {
    ctx.font = `700 19px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillStyle = '#cfe6f5';
    ctx.fillText(`${PHASE_LABEL[dayPhase(state)]} · ${WEATHER_LABEL[weather(state)]}`, 16, 31);
  }
  ctx.textAlign = 'center';
  ctx.font = `800 27px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  // Once the day is sold, Wallet / Day's worth / Banked already carry
  // the total, so the top bar drops "Today: $…" instead of repeating
  // the same figure a fourth time. Catch count and Day/timer stay.
  ctx.fillText(state.dayEnded ? `🐟 Catch: ${state.catchCount}` : `🐟 Catch: ${state.catchCount}    Today: $${state.score}`, VIEW.width / 2, 31);
  ctx.textAlign = 'right';
  ctx.font = `800 24px ${FONT}`;
  ctx.fillStyle = state.dayTime < 20 && state.phase !== PHASE.TITLE ? '#ff7a6b' : '#ffe9a8';
  ctx.fillText(`Day ${state.day}   ⏱ ${formatTime(state.dayTime)}`, VIEW.width - 16, 31);

  if (!modal && state.phase !== PHASE.TITLE) {
    drawSpotTabs(ctx, state);
    drawBonusPill(ctx, state);
    drawComboPill(ctx, state);
    drawWalletPill(ctx, state);
    drawTacklePill(ctx, state);
    drawLineIcons(ctx, state);
    drawControlsHint(ctx);
  }
  // The banked pill sits below the shop panel, so it stays up in the
  // modal too and the day-end banked total reads beside the shop.
  if (modal) drawWalletPill(ctx, state);
  drawPhaseHint(ctx, state);
  if (state.phase === PHASE.CHARGING || state.phase === PHASE.FLYING) drawPowerMeter(ctx, state);
  if (state.phase === PHASE.REELING) drawTensionBar(ctx, state);
  if (state.toast && !modal) drawToast(ctx, state);
  if (state.messageTime > 0 && state.message && !modal) drawMessage(ctx, state);

  if (state.phase === PHASE.TITLE) drawTitle(ctx, state, best);
  if (state.logOpen) drawLogShopPanel(ctx, state);
  if (state.phase === PHASE.GAMEOVER) drawGameOver(ctx, state, best);
  if (state.paused) drawPaused(ctx);
  ctx.restore();
}

function drawSpotTabs(ctx, state) {
  for (const r of spotTabRects()) {
    const s = SPOTS.find((sp) => sp.id === r.spotId);
    const active = state.spotId === r.spotId;
    panel(ctx, r.x, r.y, r.w, r.h, 9, active ? 'rgba(201,163,92,0.92)' : 'rgba(8,18,30,0.66)');
    ctx.strokeStyle = active ? '#ffe9a8' : 'rgba(160,190,215,0.4)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(r.x, r.y, r.w, r.h, 9);
    ctx.stroke();
    ctx.textAlign = 'center';
    ctx.font = `800 15.5px ${FONT}`;
    ctx.fillStyle = active ? '#241a08' : '#d8e8f4';
    ctx.fillText(`${s.key} ${s.name}`, r.x + r.w / 2, r.y + 16);
    // The spot's reachable depth band, straight from its depth cap.
    ctx.font = `700 12px ${FONT}`;
    ctx.fillStyle = active ? 'rgba(36,26,8,0.78)' : '#9fd8f0';
    ctx.fillText(`0–${s.depthCap}m`, r.x + r.w / 2, r.y + 33);
  }
}

function drawBonusPill(ctx, state) {
  const bonus = speciesById(state.bonusId);
  ctx.font = `700 16px ${FONT}`;
  const bonusText = state.bonusLeft > 0
    ? `★ Bonus: ${bonus.name} ×2 · ${state.bonusLeft} to go`
    : `★ Bonus done: ${bonus.name} ×2`;
  const w = ctx.measureText(bonusText).width + 22;
  panel(ctx, 12, 68, w, 32, 8, 'rgba(8,18,30,0.66)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(bonusText, 23, 85);
}

function drawFlame(ctx, x, y, s) {
  ctx.fillStyle = '#ff8a3c';
  ctx.beginPath();
  ctx.moveTo(x, y - s);
  ctx.quadraticCurveTo(x + s * 0.55, y - s * 0.3, x + s * 0.4, y + s * 0.35);
  ctx.quadraticCurveTo(x + s * 0.3, y + s * 0.8, x, y + s * 0.8);
  ctx.quadraticCurveTo(x - s * 0.3, y + s * 0.8, x - s * 0.4, y + s * 0.35);
  ctx.quadraticCurveTo(x - s * 0.55, y - s * 0.3, x, y - s);
  ctx.fill();
  ctx.fillStyle = '#ffd94d';
  ctx.beginPath();
  ctx.moveTo(x, y - s * 0.3);
  ctx.quadraticCurveTo(x + s * 0.28, y + s * 0.1, x + s * 0.18, y + s * 0.5);
  ctx.quadraticCurveTo(x, y + s * 0.75, x - s * 0.18, y + s * 0.5);
  ctx.quadraticCurveTo(x - s * 0.28, y + s * 0.1, x, y - s * 0.3);
  ctx.fill();
}

function drawComboPill(ctx, state) {
  const mult = comboMult(state);
  const text = `COMBO ×${mult.toFixed(1)} · streak ${state.comboStreak}`;
  ctx.font = `800 17px ${FONT}`;
  const w = ctx.measureText(text).width + 44;
  const x = VIEW.width - 12 - w;
  panel(ctx, x, 68, w, 32, 8, state.comboStreak > 0 ? 'rgba(70,30,8,0.78)' : 'rgba(8,18,30,0.66)');
  drawFlame(ctx, x + 16, 84, 9);
  ctx.textAlign = 'left';
  ctx.fillStyle = state.comboStreak > 0 ? '#ffb060' : '#9fb4c4';
  ctx.fillText(text, x + 30, 85);
}

function drawWalletPill(ctx, state) {
  panel(ctx, 12, VIEW.height - 58, 252, 46, 10, 'rgba(8,18,30,0.74)');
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
  // Banked money only: today's score joins the wallet as it is earned,
  // so the banked part is the wallet minus today until the day ends.
  const banked = state.dayEnded ? state.money : state.money - state.score;
  ctx.fillText(`Banked $${banked}`, 60, VIEW.height - 34);
}

function drawTacklePill(ctx, state) {
  const text = `Rod: ${rod(state).name.replace(' Rod', '')} · Bait: ${state.baitId === 'worm' ? 'Worm' : state.baitId === 'minnow' ? 'Minnow' : 'Golden Lure'}`;
  ctx.font = `700 15px ${FONT}`;
  const w = ctx.measureText(text).width + 22;
  panel(ctx, 12, VIEW.height - 104, w, 36, 9, 'rgba(8,18,30,0.66)');
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe6f5';
  ctx.fillText(text, 23, VIEW.height - 85);
}

function drawLineIcons(ctx, state) {
  const baseX = VIEW.width - 176;
  const baseY = VIEW.height - 58;
  panel(ctx, baseX - 12, baseY, 176, 46, 10, 'rgba(8,18,30,0.74)');
  ctx.font = `700 13px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillStyle = '#cfe6f5';
  ctx.fillText('LINE', baseX, baseY + 14);
  // The snap count beside the arcs, so a combo reset has a visible cause.
  ctx.font = `800 13px ${FONT}`;
  ctx.fillStyle = state.snapsUsed > 0 ? '#ffb060' : '#cfe6f5';
  ctx.fillText(`Snaps ${state.snapsUsed}/${MAX_SNAPS}`, baseX + 44, baseY + 14);
  for (let i = 0; i < 3; i += 1) {
    const alive = i >= state.snapsUsed;
    const x = baseX + 52 + i * 38;
    const y = baseY + 30;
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

function drawControlsHint(ctx) {
  // On its own dark plate so the hint stays readable over bright water.
  ctx.font = `700 14px ${FONT}`;
  const text = 'Hold SPACE cast · 1-4 spot · B shop · L log';
  const w = ctx.measureText(text).width + 28;
  panel(ctx, VIEW.width / 2 - w / 2, VIEW.height - 78, w, 27, 8, 'rgba(8,18,30,0.66)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#e6f2fa';
  ctx.fillText(text, VIEW.width / 2, VIEW.height - 64);
}

function drawPhaseHint(ctx, state) {
  if (state.phase === PHASE.TITLE || state.phase === PHASE.GAMEOVER || state.logOpen) return;
  const gear = rod(state);
  const reelHint = state.tension >= gear.redStart
    ? 'LET GO — red zone!'
    : state.tension > gear.greenEnd
      ? 'Ease off — yellow zone!'
      : 'Hold SPACE to reel!';
  const hints = {
    [PHASE.IDLE]: 'Hold SPACE to charge your cast',
    [PHASE.CHARGING]: 'Release to cast — deeper water, rarer fish!',
    [PHASE.FLYING]: 'Watch the bobber…',
    [PHASE.WAITING]: 'Watch the bobber… wait for the hard dunk',
    [PHASE.BITE]: 'Hook it now!',
    [PHASE.REELING]: reelHint,
    [PHASE.CAUGHT]: 'Landed!',
  };
  const text = hints[state.phase];
  if (!text) return;
  ctx.font = `800 20px ${FONT}`;
  const w = ctx.measureText(text).width + 36;
  panel(ctx, VIEW.width / 2 - w / 2, VIEW.height - 50, w, 38, 10, 'rgba(8,18,30,0.74)');
  ctx.textAlign = 'center';
  ctx.fillStyle = state.phase === PHASE.BITE ? '#ff8a7a' : '#ffffff';
  ctx.fillText(text, VIEW.width / 2, VIEW.height - 30);
}

function drawPowerMeter(ctx, state) {
  const x = 430;
  const y = 520;
  const w = 360;
  const h = 24;
  ctx.font = `800 18px ${FONT}`;
  const title = `CAST POWER  ·  Power ${Math.round(state.power * 100)}% → ${(state.power * spot(state).depthCap).toFixed(1)}m at ${spot(state).name}`;
  const pw = Math.max(w + 24, ctx.measureText(title).width + 32);
  panel(ctx, x + w / 2 - pw / 2, y - 40, pw, 86, 12, 'rgba(8,18,30,0.8)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, x + w / 2, y - 20);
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
  const gear = rod(state);
  const tension = Math.round(state.tension);
  const zone = tension >= gear.redStart ? 'RED — LET GO!' : tension > gear.greenEnd ? 'YELLOW — ease off' : 'GREEN — reel!';
  panel(ctx, x - 14, y - 62, w + 28, 122, 12, 'rgba(8,18,30,0.84)');
  ctx.textAlign = 'center';
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  const name = state.current ? `${state.current.species.name} · ${state.current.kg.toFixed(1)} kg` : '';
  ctx.fillText(name, x + w / 2, y - 42);
  // Fish progress with its percentage. Blue, so it never reads as the
  // tension bar's green zone below it.
  ctx.fillStyle = 'rgba(255,255,255,0.15)';
  ctx.fillRect(x, y - 30, w, 10);
  ctx.fillStyle = '#57a7c7';
  ctx.fillRect(x, y - 30, w * state.progress, 10);
  ctx.font = `700 13px ${FONT}`;
  ctx.fillStyle = '#cfe6f5';
  ctx.fillText(`LANDED ${Math.round(state.progress * 100)}%`, x + w / 2, y - 12);
  // Tension zones from the equipped rod: green, yellow, red.
  ctx.fillStyle = '#2f9e5f';
  ctx.fillRect(x, y, (w * gear.greenEnd) / 100, h);
  ctx.fillStyle = '#e8c53a';
  ctx.fillRect(x + (w * gear.greenEnd) / 100, y, (w * (gear.redStart - gear.greenEnd)) / 100, h);
  ctx.fillStyle = '#d63a2e';
  ctx.fillRect(x + (w * gear.redStart) / 100, y, (w * (100 - gear.redStart)) / 100, h);
  ctx.strokeStyle = 'rgba(255,255,255,0.75)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x, y, w, h);
  // Tick marks at the rod's zone boundaries, so the safe window is
  // readable before the needle reaches it.
  ctx.fillStyle = 'rgba(255,255,255,0.92)';
  for (const boundary of [gear.greenEnd, gear.redStart]) {
    ctx.fillRect(x + (w * boundary) / 100 - 1, y - 6, 2, h + 12);
  }
  const nx = x + (w * state.tension) / 100;
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(nx - 10, y - 12);
  ctx.lineTo(nx + 10, y - 12);
  ctx.lineTo(nx, y + 3);
  ctx.closePath();
  ctx.fill();
  // White stem through the full bar height, so the needle position is
  // unmistakable against whichever zone it sits in.
  ctx.fillRect(nx - 2, y, 4, h);
  ctx.font = `900 18px ${FONT}`;
  ctx.fillStyle = tension >= gear.redStart ? '#ff8a7a' : tension > gear.greenEnd ? '#ffd94d' : '#ffffff';
  ctx.fillText(`TENSION ${tension}% · ${zone}`, x + w / 2, y + h + 17);
}

function drawToast(ctx, state) {
  const toast = state.toast;
  const rise = Math.min(1, toast.age * 3);
  const y = 148 - rise * 10;
  const combo = toast.mult > 1 ? `  ×${toast.mult.toFixed(1)} combo` : '';
  const text = `+ ${toast.species.name}  ${toast.kg.toFixed(1)} kg  $${toast.price}${toast.bonus ? '  ★ BONUS ×2' : ''}${combo}`;
  ctx.font = `800 23px ${FONT}`;
  const w = ctx.measureText(text).width + 90;
  panel(ctx, VIEW.width / 2 - w / 2, y - 26, w, 52, 12, 'rgba(10,40,24,0.9)');
  drawFish(ctx, toast.species, VIEW.width / 2 - w / 2 + 34, y, 44, state.animTime * 8, false);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#d8ffd8';
  ctx.fillText(text, VIEW.width / 2 + 24, y + 1);
}

function drawMessage(ctx, state) {
  ctx.font = `700 18px ${FONT}`;
  const w = ctx.measureText(state.message).width + 36;
  panel(ctx, VIEW.width / 2 - w / 2, 108, w, 36, 10, 'rgba(8,18,30,0.72)');
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(state.message, VIEW.width / 2, 127);
}

function drawTitle(ctx, state, best) {
  panel(ctx, 270, 108, 740, 430, 20, 'rgba(8,20,34,0.93)');
  ctx.textAlign = 'center';
  ctx.font = `900 56px ${FONT}`;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText('HOOK & LINE', VIEW.width / 2, 182);
  ctx.font = `800 30px ${FONT}`;
  ctx.fillStyle = '#9fd8f0';
  ctx.fillText('· DEEP WATERS ·', VIEW.width / 2, 224);
  ctx.font = `600 19.5px ${FONT}`;
  ctx.fillStyle = '#e8f2f8';
  const lines = [
    'Hold SPACE to charge, release to cast. Hook on the hard dunk.',
    'Reel against the tension bar — red snaps, slack loses the fish.',
    '12 species, 4 spots (keys 1-4), a tackle shop (B) and combos.',
    'Sell the day\u2019s catch. A 4th snap ends the run.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, VIEW.width / 2, 278 + i * 31));
  ctx.font = `800 24px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText('Press SPACE or click to start fishing', VIEW.width / 2, 436);
  if (best > 0) {
    ctx.font = `700 19px ${FONT}`;
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`Personal best day: $${best}`, VIEW.width / 2, 470);
  }
  const ids = ['bluegill', 'perch', 'trout', 'bass', 'walleye', 'pike', 'koi'];
  ids.forEach((id, i) => {
    drawFish(ctx, speciesById(id), 402 + i * 80, 512, 60, state.animTime * 5 + i, false);
  });
}

// ---- Logbook + shop overlay ----------------------------------------------

const SHOP_PANEL = { x: 86, y: 70, w: 1108, h: 582 };

export function shopRows(state) {
  const rows = [];
  const sx = SHOP_PANEL.x + 656;
  const sw = SHOP_PANEL.w - 656 - 24;
  let y = SHOP_PANEL.y + 118;
  for (const r of RODS) { rows.push({ action: 'rod', id: r.id, x: sx, y, w: sw, h: 44 }); y += 50; }
  y += 22;
  for (const b of BAITS) { rows.push({ action: 'bait', id: b.id, x: sx, y, w: sw, h: 44 }); y += 50; }
  y += 12;
  rows.push({ action: 'repair', id: 'repair', x: sx, y, w: sw, h: 44 });
  y += 50;
  rows.push({ action: 'nextday', id: 'nextday', x: sx, y, w: sw, h: 44 });
  return rows;
}

function drawLogShopPanel(ctx, state) {
  const { x: px, y: py, w: pw, h: ph } = SHOP_PANEL;
  panel(ctx, px, py, pw, ph, 18, 'rgba(14,28,42,0.97)');
  ctx.strokeStyle = '#c9a35c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.roundRect(px, py, pw, ph, 18);
  ctx.stroke();
  ctx.textAlign = 'center';
  ctx.font = `900 31px ${FONT}`;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(state.dayEnded ? `DAY ${state.day} COMPLETE — CATCH SOLD` : `CATCH LOG & SHOP — DAY ${state.day}`, VIEW.width / 2, py + 40);

  drawLogbook(ctx, state, px + 24, py + 62, 608);
  drawShop(ctx, state, px + 656, py + 62, pw - 656 - 24);

  ctx.font = `700 16px ${FONT}`;
  ctx.textAlign = 'center';
  ctx.fillStyle = '#9fd8f0';
  ctx.fillText(state.dayEnded ? 'Click a shop row or press 5-9, 0, R to buy' : '[L] Back to fishing      [Enter] Sell & start next day      Click a shop row or press 5-9, 0, R to buy', VIEW.width / 2, py + ph - 18);
}

function drawLogbook(ctx, state, x, y, w) {
  ctx.textAlign = 'left';
  ctx.font = `800 19px ${FONT}`;
  ctx.fillStyle = '#9fd8f0';
  const caughtCount = SPECIES.filter((s) => state.log[s.id].count > 0).length;
  ctx.fillText(`LOGBOOK — ${caughtCount}/12 species`, x, y + 8);
  const colW = (w - 10) / 2;
  const rowH = 62;
  SPECIES.forEach((species, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const cx = x + col * (colW + 10);
    const cy = y + 22 + row * (rowH + 6);
    const entry = state.log[species.id];
    const caught = entry.count > 0;
    const isTrophy = caught && state.biggestName === species.name && entry.best >= state.biggestKg;
    panel(ctx, cx, cy, colW, rowH, 9, caught ? 'rgba(255,255,255,0.07)' : 'rgba(255,255,255,0.03)');
    if (isTrophy) {
      ctx.strokeStyle = '#ffd94d';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(cx, cy, colW, rowH, 9);
      ctx.stroke();
    }
    // Fit the whole fish inside the card: the longest snout (pike and
    // muskie) reaches 0.74 of body length left of centre, catfish
    // whiskers 0.70, and the koi's veil tail 0.72 right, so a 52px fish
    // centred at cx+46 keeps every species clear of the card's left
    // border and of the name text starting at cx+86.
    drawFish(ctx, species, cx + 46, cy + rowH / 2, 52, state.animTime * 4 + i * 1.3, false, 1, !caught);
    ctx.textAlign = 'left';
    ctx.font = `800 16.5px ${FONT}`;
    ctx.fillStyle = caught ? '#ffffff' : 'rgba(190,205,220,0.55)';
    ctx.fillText(caught ? species.name : '???', cx + 86, cy + 20);
    ctx.font = `600 14.5px ${FONT}`;
    ctx.fillStyle = caught ? '#cfe6f5' : 'rgba(190,205,220,0.45)';
    ctx.fillText(caught ? `Best ${entry.best.toFixed(1)}kg · ×${entry.count}` : 'Not caught yet', cx + 86, cy + 40);
    // Once the day's bonus is fully claimed, the bonus species row
    // carries the receipt so the x2 payouts in its subtotal explain
    // themselves.
    if (caught && species.id === state.bonusId && state.bonusLeft === 0) {
      ctx.font = `700 12px ${FONT}`;
      ctx.fillStyle = '#ffd94d';
      ctx.fillText('★ x2 bonus claimed', cx + 86, cy + 55);
    }
    if (caught) {
      ctx.textAlign = 'right';
      ctx.font = `800 16px ${FONT}`;
      ctx.fillStyle = '#ffd94d';
      ctx.fillText(`$${entry.subtotal}`, cx + colW - 10, cy + 20);
      if (isTrophy) {
        ctx.font = `700 13px ${FONT}`;
        ctx.fillStyle = '#ffd94d';
        ctx.fillText('♛ PB', cx + colW - 10, cy + 40);
      }
    }
  });
  const totalY = y + 22 + 6 * (rowH + 6) + 8;
  ctx.textAlign = 'left';
  ctx.font = `900 22px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(`Day\u2019s worth $${state.score}`, x, totalY);
  ctx.font = `700 16px ${FONT}`;
  ctx.fillStyle = '#ffb060';
  ctx.fillText(`Best combo today: ×${bestComboMult(state).toFixed(1)}`, x + 230, totalY);
}

function shopRow(ctx, row, title, detail, right, tone) {
  const fills = {
    buy: 'rgba(47,158,95,0.32)',
    equipped: 'rgba(201,163,92,0.22)',
    owned: 'rgba(255,255,255,0.08)',
    poor: 'rgba(255,255,255,0.04)',
    plain: 'rgba(255,255,255,0.06)',
  };
  panel(ctx, row.x, row.y, row.w, row.h, 9, fills[tone] || fills.plain);
  // Green border: affordable now. Gold border: equipped or on the hook.
  if (tone === 'buy' || tone === 'equipped') {
    ctx.strokeStyle = tone === 'buy' ? '#57c785' : '#ffd94d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(row.x, row.y, row.w, row.h, 9);
    ctx.stroke();
  }
  ctx.save();
  if (tone === 'poor') ctx.globalAlpha = 0.5;
  ctx.textAlign = 'left';
  ctx.font = `800 18px ${FONT}`;
  ctx.fillStyle = '#ffffff';
  ctx.fillText(title, row.x + 14, row.y + 17);
  ctx.font = `600 14px ${FONT}`;
  ctx.fillStyle = '#cfe6f5';
  ctx.fillText(detail, row.x + 14, row.y + 35);
  ctx.textAlign = 'right';
  ctx.font = `900 19px ${FONT}`;
  ctx.fillStyle = tone === 'buy' ? '#8ff0b3' : tone === 'owned' || tone === 'equipped' ? '#ffd94d' : '#d8e8f4';
  ctx.fillText(right, row.x + row.w - 14, row.y + 23);
  ctx.restore();
}

function drawShop(ctx, state, x, y, w) {
  ctx.textAlign = 'left';
  ctx.font = `800 19px ${FONT}`;
  ctx.fillStyle = '#9fd8f0';
  ctx.fillText('TACKLE SHOP', x, y + 8);
  ctx.textAlign = 'right';
  ctx.font = `800 19px ${FONT}`;
  ctx.fillStyle = '#ffd94d';
  ctx.fillText(`Wallet $${state.money}`, x + w, y + 8);
  ctx.textAlign = 'left';
  ctx.font = `700 14px ${FONT}`;
  ctx.fillStyle = '#8fb4cc';
  ctx.fillText('RODS', x, y + 34);
  const rows = shopRows(state);
  const rodRows = rows.filter((r) => r.action === 'rod');
  RODS.forEach((item, i) => {
    const owned = state.ownedRods[item.id];
    const equipped = state.rodId === item.id;
    const afford = state.money >= item.price;
    const detail = afford || owned ? item.blurb : `${item.blurb} · need $${item.price - state.money} more`;
    shopRow(ctx, rodRows[i], `[${5 + i}] ${item.name}`, detail,
      equipped ? 'EQUIPPED' : owned ? 'OWNED' : `$${item.price}`,
      equipped ? 'equipped' : owned ? 'owned' : afford ? 'buy' : 'poor');
  });
  const baitLabelY = rodRows[2].y + 58;
  ctx.font = `700 14px ${FONT}`;
  ctx.fillStyle = '#8fb4cc';
  ctx.fillText('BAIT', x, baitLabelY);
  const baitRows = rows.filter((r) => r.action === 'bait');
  BAITS.forEach((item, i) => {
    const owned = state.ownedBaits[item.id];
    const equipped = state.baitId === item.id;
    const afford = state.money >= item.price;
    const detail = afford || owned ? item.blurb : `${item.blurb} · need $${item.price - state.money} more`;
    shopRow(ctx, baitRows[i], `[${['8', '9', '0'][i]}] ${item.name}`, detail,
      equipped ? 'ON HOOK' : owned ? 'OWNED' : `$${item.price}`,
      equipped ? 'equipped' : owned ? 'owned' : afford ? 'buy' : 'poor');
  });
  const repairRow = rows.find((r) => r.action === 'repair');
  const canRepair = state.snapsUsed > 0 && state.money >= REPAIR_COST;
  shopRow(ctx, repairRow, '[R] Repair line', `Snaps used: ${state.snapsUsed}/${MAX_SNAPS}${state.money < REPAIR_COST ? ` · need $${REPAIR_COST - state.money} more` : ''}`,
    `$${REPAIR_COST}`, canRepair ? 'buy' : 'poor');
  const nextRow = rows.find((r) => r.action === 'nextday');
  shopRow(ctx, nextRow, state.dayEnded ? '[Enter] Start next day' : '[Enter] Sell & next day',
    state.dayEnded ? `Day ${state.day} complete` : `Bank today\u2019s $${state.score} and sleep`, '▶', 'plain');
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
  ctx.fillText(`Fish caught: ${state.catchCount}   Best combo: ×${bestComboMult(state).toFixed(1)}`, VIEW.width / 2, 362);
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
