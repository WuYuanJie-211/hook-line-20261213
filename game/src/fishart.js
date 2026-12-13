// Fish drawn from code: an ellipse body, a wagging triangle tail, fins and an
// eye, with a distinct silhouette per species. Pike are long with a duckbill
// jaw, muskies longer still with a double dorsal, bluegill round and tall.

function shade(hex, amount) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.max(0, Math.min(255, (n >> 16) + amount));
  const g = Math.max(0, Math.min(255, ((n >> 8) & 0xff) + amount));
  const b = Math.max(0, Math.min(255, (n & 0xff) + amount));
  return `rgb(${r},${g},${b})`;
}

/**
 * Draw one fish centred at (x, y), facing left when flip is false.
 * size is the body length in pixels; wag is the tail phase in radians.
 */
export function drawFish(ctx, species, x, y, size, wag, flip = false, alpha = 1) {
  const shape = species.shape;
  const len = size;
  const tall = shape === 'round' ? 0.62 : shape === 'pike' || shape === 'muskie' ? 0.3 : 0.42;
  const hgt = len * tall;
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.globalAlpha = alpha;

  // Tail: a forked triangle wagging around the body's rear.
  const wagA = Math.sin(wag) * 0.35;
  ctx.fillStyle = shade(species.color, -28);
  ctx.beginPath();
  ctx.moveTo(len * 0.32, 0);
  ctx.lineTo(len * 0.58, -hgt * 0.55 + wagA * len * 0.12);
  ctx.lineTo(len * 0.5, wagA * len * 0.1);
  ctx.lineTo(len * 0.58, hgt * 0.55 + wagA * len * 0.12);
  ctx.closePath();
  ctx.fill();

  // Dorsal fin(s): muskies get the double dorsal that gives them away.
  ctx.fillStyle = shade(species.color, -18);
  ctx.beginPath();
  ctx.moveTo(-len * 0.05, -hgt * 0.42);
  ctx.lineTo(len * 0.12, -hgt * 0.78);
  ctx.lineTo(len * 0.3, -hgt * 0.4);
  ctx.closePath();
  ctx.fill();
  if (shape === 'muskie') {
    ctx.beginPath();
    ctx.moveTo(len * 0.3, -hgt * 0.38);
    ctx.lineTo(len * 0.4, -hgt * 0.62);
    ctx.lineTo(len * 0.48, -hgt * 0.3);
    ctx.closePath();
    ctx.fill();
  }

  // Body.
  const grad = ctx.createLinearGradient(0, -hgt / 2, 0, hgt / 2);
  grad.addColorStop(0, shade(species.color, 26));
  grad.addColorStop(0.55, species.color);
  grad.addColorStop(1, shade(species.color, 55));
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(0, 0, len / 2, hgt / 2, 0, 0, Math.PI * 2);
  ctx.fill();

  // Pike and muskie jaws: a long flat snout past the eye.
  if (shape === 'pike' || shape === 'muskie') {
    ctx.fillStyle = shade(species.color, 8);
    ctx.beginPath();
    ctx.moveTo(-len * 0.42, -hgt * 0.16);
    ctx.lineTo(-len * 0.72, -hgt * 0.05);
    ctx.lineTo(-len * 0.7, hgt * 0.1);
    ctx.lineTo(-len * 0.4, hgt * 0.22);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = 'rgba(10,20,10,0.55)';
    ctx.lineWidth = Math.max(1, len * 0.012);
    ctx.beginPath();
    ctx.moveTo(-len * 0.7, hgt * 0.03);
    ctx.lineTo(-len * 0.42, hgt * 0.06);
    ctx.stroke();
  }

  // Perch bars and crappie speckles: the patterns an angler reads at a glance.
  if (shape === 'perch') {
    ctx.fillStyle = 'rgba(60,45,10,0.5)';
    for (let i = 0; i < 4; i += 1) {
      const bx = -len * 0.2 + i * len * 0.16;
      ctx.fillRect(bx, -hgt * 0.34, len * 0.05, hgt * 0.68);
    }
  }
  if (species.id === 'crappie') {
    ctx.fillStyle = 'rgba(30,20,50,0.45)';
    for (let i = 0; i < 7; i += 1) {
      const sx = -len * 0.3 + (i % 4) * len * 0.17;
      const sy = -hgt * 0.2 + Math.floor(i / 4) * hgt * 0.3;
      ctx.beginPath();
      ctx.arc(sx, sy, len * 0.028, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (species.id === 'bluegill') {
    ctx.fillStyle = 'rgba(15,25,15,0.7)';
    ctx.beginPath();
    ctx.arc(-len * 0.26, -hgt * 0.08, len * 0.07, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pectoral fin.
  ctx.fillStyle = shade(species.color, -34);
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, hgt * 0.12);
  ctx.lineTo(-len * 0.02, hgt * 0.42);
  ctx.lineTo(-len * 0.3, hgt * 0.34);
  ctx.closePath();
  ctx.fill();

  // Gill curve and eye (walleye eyes are famously big and glassy).
  ctx.strokeStyle = 'rgba(10,20,10,0.4)';
  ctx.lineWidth = Math.max(1, len * 0.014);
  ctx.beginPath();
  ctx.arc(-len * 0.22, 0, hgt * 0.34, -1.1, 1.1);
  ctx.stroke();
  const eyeR = shape === 'walleye' ? len * 0.055 : len * 0.038;
  ctx.fillStyle = '#f4f1e4';
  ctx.beginPath();
  ctx.arc(-len * 0.34, -hgt * 0.12, eyeR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#101510';
  ctx.beginPath();
  ctx.arc(-len * 0.35, -hgt * 0.12, eyeR * 0.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/** A dark underwater silhouette gliding beneath the surface: forked tail,
 *  dorsal fin and a pale eye dot, fainter the deeper it swims. */
export function drawShadowFish(ctx, x, y, size, wag, flip) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  // Depth fades the silhouette: near the surface it reads clearly, deep
  // down it is barely a smudge.
  const alpha = Math.max(0.16, 0.52 - (y - 460) * 0.0016);
  ctx.fillStyle = `rgba(6,24,32,${alpha})`;
  const wagA = Math.sin(wag) * size * 0.08;
  // Forked tail fin.
  ctx.beginPath();
  ctx.moveTo(size * 0.3, 0);
  ctx.lineTo(size * 0.58, -size * 0.2 + wagA);
  ctx.lineTo(size * 0.5, wagA * 0.6);
  ctx.lineTo(size * 0.58, size * 0.2 + wagA);
  ctx.closePath();
  ctx.fill();
  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-size * 0.06, -size * 0.13);
  ctx.lineTo(size * 0.1, -size * 0.26);
  ctx.lineTo(size * 0.28, -size * 0.12);
  ctx.closePath();
  ctx.fill();
  // Body.
  ctx.beginPath();
  ctx.ellipse(0, 0, size / 2, size * 0.17, 0, 0, Math.PI * 2);
  ctx.fill();
  // Pectoral fin.
  ctx.beginPath();
  ctx.moveTo(-size * 0.16, size * 0.08);
  ctx.lineTo(-size * 0.02, size * 0.24);
  ctx.lineTo(-size * 0.28, size * 0.2);
  ctx.closePath();
  ctx.fill();
  // Eye dot, just lighter than the silhouette around it.
  ctx.fillStyle = `rgba(190,225,240,${alpha * 0.85})`;
  ctx.beginPath();
  ctx.arc(-size * 0.33, -size * 0.04, Math.max(1.2, size * 0.022), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
