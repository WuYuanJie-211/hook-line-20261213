// Fish drawn from code: a gradient body, wagging tail, fins and an eye, with
// a silhouette and pattern per species an angler reads at a glance. Perch
// wear dark bars, bass a lateral stripe under a spiny dorsal, walleye gold
// with a glassy eye, pike a duckbill snout with pale bean spots, muskie
// dark bars, crappie speckles, bluegill a black ear flap, trout a pink
// rainbow band, catfish whiskers, sturgeon armoured scutes and a shark
// tail, and the golden koi glows.

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
  return `rgb(${r},${g},${b})`;
}

const TALL = {
  round: 0.64, perch: 0.46, bass: 0.44, largemouth: 0.46, walleye: 0.4,
  pike: 0.27, muskie: 0.26, trout: 0.38, catfish: 0.36, sturgeon: 0.3, koi: 0.42,
};

function bodyPath(ctx, len, hgt, shape) {
  ctx.beginPath();
  if (shape === 'pike' || shape === 'muskie' || shape === 'sturgeon') {
    // Long low hull: blunt rear, tapering toward the snout.
    ctx.moveTo(-len * 0.5, -hgt * 0.1);
    ctx.quadraticCurveTo(-len * 0.1, -hgt * 0.55, len * 0.42, -hgt * 0.3);
    ctx.quadraticCurveTo(len * 0.52, 0, len * 0.42, hgt * 0.3);
    ctx.quadraticCurveTo(-len * 0.1, hgt * 0.55, -len * 0.5, hgt * 0.12);
    ctx.closePath();
  } else if (shape === 'round') {
    ctx.ellipse(-len * 0.04, 0, len * 0.46, hgt * 0.52, 0, 0, Math.PI * 2);
  } else {
    ctx.moveTo(-len * 0.5, 0);
    ctx.quadraticCurveTo(-len * 0.42, -hgt * 0.5, -len * 0.05, -hgt * 0.52);
    ctx.quadraticCurveTo(len * 0.3, -hgt * 0.45, len * 0.48, -hgt * 0.14);
    ctx.quadraticCurveTo(len * 0.52, 0, len * 0.48, hgt * 0.14);
    ctx.quadraticCurveTo(len * 0.3, hgt * 0.45, -len * 0.05, hgt * 0.52);
    ctx.quadraticCurveTo(-len * 0.42, hgt * 0.5, -len * 0.5, 0);
    ctx.closePath();
  }
}

function drawTail(ctx, species, len, hgt, wag) {
  const wagA = Math.sin(wag) * 0.3;
  const lift = wagA * len * 0.1;
  ctx.fillStyle = shade(species.color, species.id === 'perch' ? 30 : -26);
  ctx.beginPath();
  if (species.shape === 'sturgeon') {
    // Heterocercal shark tail: the upper lobe runs long.
    ctx.moveTo(len * 0.4, -hgt * 0.12);
    ctx.lineTo(len * 0.66, -hgt * 0.72 + lift);
    ctx.lineTo(len * 0.56, -hgt * 0.05 + lift * 0.6);
    ctx.lineTo(len * 0.6, hgt * 0.34 + lift);
    ctx.lineTo(len * 0.42, hgt * 0.14);
  } else if (species.shape === 'catfish' || species.shape === 'trout') {
    // Deep fork.
    ctx.moveTo(len * 0.38, 0);
    ctx.lineTo(len * 0.62, -hgt * 0.58 + lift);
    ctx.lineTo(len * 0.52, lift * 0.5);
    ctx.lineTo(len * 0.62, hgt * 0.58 + lift);
    ctx.lineTo(len * 0.38, hgt * 0.1);
  } else if (species.shape === 'koi') {
    // Flowing veil tail.
    ctx.moveTo(len * 0.36, 0);
    ctx.quadraticCurveTo(len * 0.6, -hgt * 0.5 + lift, len * 0.72, -hgt * 0.28 + lift);
    ctx.quadraticCurveTo(len * 0.58, lift * 0.4, len * 0.7, hgt * 0.34 + lift);
    ctx.quadraticCurveTo(len * 0.56, hgt * 0.42, len * 0.36, hgt * 0.1);
  } else {
    ctx.moveTo(len * 0.34, 0);
    ctx.lineTo(len * 0.6, -hgt * 0.52 + lift);
    ctx.lineTo(len * 0.52, lift * 0.5);
    ctx.lineTo(len * 0.6, hgt * 0.52 + lift);
    ctx.lineTo(len * 0.34, hgt * 0.08);
  }
  ctx.closePath();
  ctx.fill();
  if (species.id === 'walleye') {
    // The white tail tip that names the fish.
    ctx.fillStyle = 'rgba(250,250,240,0.85)';
    ctx.beginPath();
    ctx.moveTo(len * 0.55, -hgt * 0.3 + lift * 0.8);
    ctx.lineTo(len * 0.6, -hgt * 0.52 + lift);
    ctx.lineTo(len * 0.52, lift * 0.5);
    ctx.closePath();
    ctx.fill();
  }
}

function drawDorsal(ctx, species, len, hgt) {
  const shape = species.shape;
  ctx.fillStyle = shade(species.color, -20);
  if (shape === 'bass' || shape === 'largemouth') {
    // Spiny dorsal: a sawtooth sail.
    ctx.beginPath();
    ctx.moveTo(-len * 0.16, -hgt * 0.44);
    for (let i = 0; i < 5; i += 1) {
      const x = -len * 0.16 + i * len * 0.09;
      ctx.lineTo(x + len * 0.045, -hgt * 0.82);
      ctx.lineTo(x + len * 0.09, -hgt * 0.48);
    }
    ctx.lineTo(len * 0.34, -hgt * 0.36);
    ctx.closePath();
    ctx.fill();
    return;
  }
  if (shape === 'catfish') {
    ctx.beginPath();
    ctx.moveTo(-len * 0.2, -hgt * 0.4);
    ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.85, len * 0.08, -hgt * 0.42);
    ctx.closePath();
    ctx.fill();
    return;
  }
  ctx.beginPath();
  ctx.moveTo(-len * 0.08, -hgt * 0.44);
  ctx.lineTo(len * 0.1, -hgt * 0.8);
  ctx.lineTo(len * 0.3, -hgt * 0.42);
  ctx.closePath();
  ctx.fill();
  if (shape === 'muskie' || shape === 'sturgeon') {
    // The rear dorsal that gives muskies and sturgeon away.
    ctx.beginPath();
    ctx.moveTo(len * 0.3, -hgt * 0.36);
    ctx.lineTo(len * 0.4, -hgt * 0.6);
    ctx.lineTo(len * 0.47, -hgt * 0.28);
    ctx.closePath();
    ctx.fill();
  }
}

function drawPattern(ctx, species, len, hgt) {
  ctx.save();
  bodyPath(ctx, len, hgt, species.shape);
  ctx.clip();
  const id = species.id;
  if (id === 'perch') {
    ctx.fillStyle = 'rgba(52,40,8,0.55)';
    for (let i = 0; i < 5; i += 1) {
      const bx = -len * 0.24 + i * len * 0.14;
      ctx.beginPath();
      ctx.moveTo(bx, -hgt * 0.5);
      ctx.lineTo(bx + len * 0.05, -hgt * 0.5);
      ctx.lineTo(bx + len * 0.03, hgt * 0.4);
      ctx.lineTo(bx - len * 0.02, hgt * 0.4);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(230,110,40,0.5)';
    ctx.fillRect(-len * 0.5, hgt * 0.3, len, hgt * 0.2);
  } else if (id === 'bass' || id === 'largemouth') {
    ctx.fillStyle = 'rgba(16,34,18,0.6)';
    ctx.fillRect(-len * 0.5, -hgt * 0.07, len, hgt * 0.16);
    ctx.fillStyle = 'rgba(220,235,200,0.35)';
    ctx.fillRect(-len * 0.5, hgt * 0.16, len, hgt * 0.3);
  } else if (id === 'walleye') {
    ctx.fillStyle = 'rgba(120,86,16,0.4)';
    for (let i = 0; i < 4; i += 1) {
      ctx.beginPath();
      ctx.ellipse(-len * 0.2 + i * len * 0.16, -hgt * 0.18, len * 0.05, hgt * 0.16, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'pike') {
    ctx.fillStyle = 'rgba(215,235,180,0.55)';
    for (let i = 0; i < 9; i += 1) {
      const sx = -len * 0.32 + (i % 5) * len * 0.16;
      const sy = -hgt * 0.22 + Math.floor(i / 5) * hgt * 0.34 + (i % 2) * hgt * 0.08;
      ctx.beginPath();
      ctx.ellipse(sx, sy, len * 0.035, hgt * 0.1, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'muskie') {
    ctx.fillStyle = 'rgba(10,30,14,0.55)';
    for (let i = 0; i < 6; i += 1) {
      const bx = -len * 0.3 + i * len * 0.13;
      ctx.fillRect(bx, -hgt * 0.5, len * 0.045, hgt);
    }
  } else if (id === 'crappie') {
    ctx.fillStyle = 'rgba(28,18,48,0.5)';
    for (let i = 0; i < 14; i += 1) {
      const sx = -len * 0.34 + (i % 5) * len * 0.15 + ((i * 7) % 3) * len * 0.02;
      const sy = -hgt * 0.3 + Math.floor(i / 5) * hgt * 0.28;
      ctx.beginPath();
      ctx.arc(sx, sy, len * 0.026, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'bluegill') {
    ctx.fillStyle = 'rgba(20,40,20,0.28)';
    for (let i = 0; i < 4; i += 1) ctx.fillRect(-len * 0.18 + i * len * 0.14, -hgt * 0.5, len * 0.04, hgt);
    ctx.fillStyle = 'rgba(235,140,50,0.55)';
    ctx.beginPath();
    ctx.ellipse(-len * 0.28, hgt * 0.3, len * 0.16, hgt * 0.2, 0, 0, Math.PI * 2);
    ctx.fill();
  } else if (id === 'trout') {
    const band = ctx.createLinearGradient(0, -hgt * 0.2, 0, hgt * 0.2);
    band.addColorStop(0, 'rgba(220,90,130,0)');
    band.addColorStop(0.5, 'rgba(230,110,150,0.75)');
    band.addColorStop(1, 'rgba(220,90,130,0)');
    ctx.fillStyle = band;
    ctx.fillRect(-len * 0.5, -hgt * 0.2, len, hgt * 0.4);
    ctx.fillStyle = 'rgba(30,40,30,0.5)';
    for (let i = 0; i < 10; i += 1) {
      ctx.beginPath();
      ctx.arc(-len * 0.3 + (i % 5) * len * 0.14, -hgt * 0.28 + Math.floor(i / 5) * hgt * 0.3, len * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (id === 'sturgeon') {
    // Rows of bony scutes down the flank.
    ctx.fillStyle = 'rgba(240,238,220,0.65)';
    for (let i = 0; i < 6; i += 1) {
      const sx = -len * 0.28 + i * len * 0.13;
      ctx.beginPath();
      ctx.moveTo(sx, -hgt * 0.3);
      ctx.lineTo(sx + len * 0.04, -hgt * 0.18);
      ctx.lineTo(sx, -hgt * 0.06);
      ctx.lineTo(sx - len * 0.04, -hgt * 0.18);
      ctx.closePath();
      ctx.fill();
    }
  } else if (id === 'koi') {
    ctx.fillStyle = 'rgba(255,252,240,0.7)';
    ctx.beginPath();
    ctx.ellipse(-len * 0.12, -hgt * 0.12, len * 0.13, hgt * 0.22, 0.3, 0, Math.PI * 2);
    ctx.ellipse(len * 0.18, hgt * 0.1, len * 0.1, hgt * 0.18, -0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Scale sheen: two soft arcs of light along the flank.
  ctx.strokeStyle = 'rgba(255,255,255,0.18)';
  ctx.lineWidth = Math.max(1, len * 0.02);
  ctx.beginPath();
  ctx.arc(-len * 0.05, 0, hgt * 0.34, -1.2, 1.2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(len * 0.12, 0, hgt * 0.3, -1.2, 1.2);
  ctx.stroke();
  ctx.restore();
}

function drawHead(ctx, species, len, hgt) {
  const shape = species.shape;
  // Snouts: pike and muskie jaws run long past the eye; sturgeon point;
  // largemouth jaws hinge behind the eye.
  if (shape === 'pike' || shape === 'muskie') {
    ctx.fillStyle = shade(species.color, 10);
    ctx.beginPath();
    ctx.moveTo(-len * 0.44, -hgt * 0.18);
    ctx.lineTo(-len * 0.74, -hgt * 0.06);
    ctx.lineTo(-len * 0.72, hgt * 0.1);
    ctx.lineTo(-len * 0.42, hgt * 0.24);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,20,10,0.6)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    ctx.beginPath();
    ctx.moveTo(-len * 0.72, hgt * 0.02);
    ctx.lineTo(-len * 0.44, hgt * 0.07);
    ctx.stroke();
  } else if (shape === 'sturgeon') {
    ctx.fillStyle = shade(species.color, 6);
    ctx.beginPath();
    ctx.moveTo(-len * 0.46, -hgt * 0.14);
    ctx.lineTo(-len * 0.66, 0);
    ctx.lineTo(-len * 0.46, hgt * 0.16);
    ctx.closePath();
    ctx.fill();
  } else if (shape === 'largemouth') {
    ctx.strokeStyle = 'rgba(12,26,12,0.65)';
    ctx.lineWidth = Math.max(1.2, len * 0.016);
    ctx.beginPath();
    ctx.moveTo(-len * 0.48, hgt * 0.06);
    ctx.quadraticCurveTo(-len * 0.3, hgt * 0.2, -len * 0.14, hgt * 0.1);
    ctx.stroke();
  } else {
    ctx.strokeStyle = 'rgba(12,24,12,0.5)';
    ctx.lineWidth = Math.max(1, len * 0.013);
    ctx.beginPath();
    ctx.moveTo(-len * 0.48, hgt * 0.02);
    ctx.quadraticCurveTo(-len * 0.4, hgt * 0.12, -len * 0.3, hgt * 0.1);
    ctx.stroke();
  }
  // Catfish whiskers.
  if (shape === 'catfish') {
    ctx.strokeStyle = 'rgba(220,228,235,0.85)';
    ctx.lineWidth = Math.max(1.2, len * 0.014);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-len * 0.46, hgt * 0.02);
    ctx.quadraticCurveTo(-len * 0.62, hgt * 0.1, -len * 0.7, hgt * 0.3);
    ctx.moveTo(-len * 0.44, hgt * 0.1);
    ctx.quadraticCurveTo(-len * 0.56, hgt * 0.3, -len * 0.58, hgt * 0.48);
    ctx.moveTo(-len * 0.46, -hgt * 0.04);
    ctx.quadraticCurveTo(-len * 0.6, -hgt * 0.1, -len * 0.68, -hgt * 0.02);
    ctx.stroke();
  }
  // Gill curve.
  ctx.strokeStyle = 'rgba(10,20,10,0.4)';
  ctx.lineWidth = Math.max(1, len * 0.014);
  ctx.beginPath();
  ctx.arc(-len * 0.2, 0, hgt * 0.36, -1.1, 1.1);
  ctx.stroke();
  // Bluegill ear flap.
  if (species.id === 'bluegill') {
    ctx.fillStyle = 'rgba(12,22,14,0.85)';
    ctx.beginPath();
    ctx.ellipse(-len * 0.22, -hgt * 0.1, len * 0.055, hgt * 0.14, 0.2, 0, Math.PI * 2);
    ctx.fill();
  }
  // Eye: walleye glassy and big, bass red-tinted, koi dark on gold.
  const eyeR = shape === 'walleye' ? len * 0.056 : len * 0.038;
  ctx.fillStyle = shape === 'walleye' ? '#eef3e2' : '#f4f1e4';
  ctx.beginPath();
  ctx.arc(-len * 0.34, -hgt * 0.13, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = species.id === 'bass' || species.id === 'largemouth' ? '#7a1e12' : '#101510';
  ctx.beginPath();
  ctx.arc(-len * 0.35, -hgt * 0.13, eyeR * 0.55, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath();
  ctx.arc(-len * 0.36, -hgt * 0.16, eyeR * 0.2, 0, Math.PI * 2);
  ctx.fill();
}

/**
 * Draw one fish centred at (x, y), facing left when flip is false.
 * size is the body length in pixels; wag is the tail phase in radians.
 * silhouette paints a flat dark shape (the uncaught logbook entry).
 */
export function drawFish(ctx, species, x, y, size, wag, flip = false, alpha = 1, silhouette = false) {
  const len = size;
  const hgt = len * (TALL[species.shape] || 0.42);
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;
  if (species.id === 'koi' && !silhouette) {
    ctx.shadowColor = 'rgba(255,200,60,0.85)';
    ctx.shadowBlur = len * 0.16;
  }
  if (silhouette) {
    ctx.fillStyle = 'rgba(56,80,104,0.95)';
    drawTailSilhouette(ctx, len, hgt, wag);
    // Dorsal fin so the uncaught shape still hints at the species.
    ctx.beginPath();
    ctx.moveTo(-len * 0.08, -hgt * 0.42);
    ctx.lineTo(len * 0.1, -hgt * 0.8);
    ctx.lineTo(len * 0.3, -hgt * 0.4);
    ctx.closePath();
    ctx.fill();
    bodyPath(ctx, len, hgt, species.shape);
    ctx.fill();
    ctx.strokeStyle = 'rgba(150,180,205,0.35)';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.shadowBlur = 0;
    ctx.restore();
    return;
  }
  drawTail(ctx, species, len, hgt, wag);
  drawDorsal(ctx, species, len, hgt);
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, shade(species.color, 24));
  grad.addColorStop(0.55, species.color);
  grad.addColorStop(1, shade(species.color, 58));
  ctx.fillStyle = grad;
  bodyPath(ctx, len, hgt, species.shape);
  ctx.fill();
  ctx.shadowBlur = 0;
  drawPattern(ctx, species, len, hgt);
  // Pectoral fin.
  ctx.fillStyle = shade(species.color, species.id === 'perch' ? 34 : -32);
  ctx.beginPath();
  ctx.moveTo(-len * 0.16, hgt * 0.14);
  ctx.lineTo(-len * 0.0, hgt * 0.46);
  ctx.lineTo(-len * 0.28, hgt * 0.36);
  ctx.closePath();
  ctx.fill();
  // Anal fin.
  ctx.beginPath();
  ctx.moveTo(len * 0.16, hgt * 0.34);
  ctx.lineTo(len * 0.3, hgt * 0.52);
  ctx.lineTo(len * 0.34, hgt * 0.3);
  ctx.closePath();
  ctx.fill();
  drawHead(ctx, species, len, hgt);
  ctx.restore();
}

function drawTailSilhouette(ctx, len, hgt, wag) {
  const lift = Math.sin(wag) * len * 0.03;
  ctx.beginPath();
  ctx.moveTo(len * 0.34, 0);
  ctx.lineTo(len * 0.6, -hgt * 0.52 + lift);
  ctx.lineTo(len * 0.52, lift * 0.5);
  ctx.lineTo(len * 0.6, hgt * 0.52 + lift);
  ctx.closePath();
  ctx.fill();
}

/**
 * An underwater shadow fish: forked tail, dorsal fin, eye dot and the faint
 * ghost of its pattern. Deeper fish read smaller and paler. species may be
 * null for a generic shadow.
 */
export function drawShadowFish(ctx, x, y, size, wag, flip, species = null) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  const depthT = Math.max(0, Math.min(1, (y - 430) / 260));
  const alpha = 0.5 - depthT * 0.3;
  const hgt = size * 0.34;
  const lift = Math.sin(wag) * size * 0.07;
  ctx.fillStyle = `rgba(6,26,38,${alpha})`;
  // Forked tail.
  ctx.beginPath();
  ctx.moveTo(size * 0.32, 0);
  ctx.lineTo(size * 0.6, -hgt * 0.62 + lift);
  ctx.lineTo(size * 0.52, lift * 0.5);
  ctx.lineTo(size * 0.6, hgt * 0.62 + lift);
  ctx.closePath();
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-size * 0.06, -hgt * 0.4);
  ctx.lineTo(size * 0.1, -hgt * 0.78);
  ctx.lineTo(size * 0.28, -hgt * 0.36);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.beginPath();
  ctx.ellipse(0, 0, size / 2, hgt / 2, 0, 0, Math.PI * 2);
  ctx.fill();
  // Pectoral fin.
  ctx.beginPath();
  ctx.moveTo(-size * 0.16, hgt * 0.24);
  ctx.lineTo(-size * 0.02, hgt * 0.62);
  ctx.lineTo(-size * 0.28, hgt * 0.5);
  ctx.closePath();
  ctx.fill();
  // Pattern ghost: bars, stripe or spots at low alpha.
  if (species) {
    ctx.fillStyle = `rgba(190,225,240,${alpha * 0.35})`;
    if (species.id === 'perch' || species.id === 'muskie') {
      for (let i = 0; i < 4; i += 1) ctx.fillRect(-size * 0.2 + i * size * 0.13, -hgt * 0.42, size * 0.04, hgt * 0.84);
    } else if (species.id === 'bass' || species.id === 'largemouth' || species.id === 'trout') {
      ctx.fillRect(-size * 0.5, -hgt * 0.06, size, hgt * 0.13);
    } else if (species.id === 'pike' || species.id === 'crappie') {
      for (let i = 0; i < 5; i += 1) {
        ctx.beginPath();
        ctx.arc(-size * 0.28 + (i % 3) * size * 0.2, -hgt * 0.16 + Math.floor(i / 3) * hgt * 0.3, size * 0.03, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.id === 'koi') {
      ctx.fillStyle = `rgba(255,205,80,${alpha * 0.8})`;
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.3, hgt * 0.3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  // Eye dot, just lighter than the silhouette around it.
  ctx.fillStyle = `rgba(200,232,248,${alpha * 0.9})`;
  ctx.beginPath();
  ctx.arc(-size * 0.34, -hgt * 0.12, Math.max(1.3, size * 0.024), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
