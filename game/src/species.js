// The twelve fish of Deep Waters, the four spots they haunt, and the tackle
// shop. Each species carries rarity, depth band, hook window, fight time,
// base price, weight range and the colours its art is painted from. Cast
// depth, the chosen spot, the time of day and the bait on the hook all tilt
// which fish takes the bait.

export const SPECIES = [
  { id: 'bluegill', name: 'Bluegill', rarity: 45, depthMin: 0, depthMax: 5, window: 1.2, fight: 2.0, base: 8, kgMin: 0.3, kgMax: 0.8, color: '#5a8c3e', shape: 'round' },
  { id: 'perch', name: 'Perch', rarity: 25, depthMin: 3, depthMax: 8, window: 1.0, fight: 2.5, base: 12, kgMin: 0.4, kgMax: 1.2, color: '#c8a040', shape: 'perch' },
  { id: 'crappie', name: 'Crappie', rarity: 15, depthMin: 2, depthMax: 6, window: 0.8, fight: 3.0, base: 18, kgMin: 0.5, kgMax: 1.5, color: '#7a5c9e', shape: 'round' },
  { id: 'trout', name: 'Rainbow Trout', rarity: 8, depthMin: 3, depthMax: 10, window: 0.7, fight: 3.5, base: 40, kgMin: 0.5, kgMax: 2.0, color: '#8a9a7a', shape: 'trout' },
  { id: 'bass', name: 'Smallmouth Bass', rarity: 10, depthMin: 4, depthMax: 12, window: 0.7, fight: 4.0, base: 35, kgMin: 1.0, kgMax: 2.5, color: '#3a6b4a', shape: 'bass' },
  { id: 'largemouth', name: 'Largemouth Bass', rarity: 6, depthMin: 2, depthMax: 8, window: 0.65, fight: 4.5, base: 55, kgMin: 1.2, kgMax: 3.5, color: '#4a7a3a', shape: 'largemouth' },
  { id: 'catfish', name: 'Channel Catfish', rarity: 4, depthMin: 5, depthMax: 15, window: 0.8, fight: 5.0, base: 70, kgMin: 1.5, kgMax: 5.0, color: '#5a6a7a', shape: 'catfish' },
  { id: 'walleye', name: 'Walleye', rarity: 3, depthMin: 8, depthMax: 18, window: 0.6, fight: 5.5, base: 65, kgMin: 1.5, kgMax: 3.5, color: '#e8b84a', shape: 'walleye' },
  { id: 'pike', name: 'Northern Pike', rarity: 1.5, depthMin: 6, depthMax: 20, window: 0.5, fight: 6.0, base: 90, kgMin: 2.0, kgMax: 6.0, color: '#2a7a3a', shape: 'pike' },
  { id: 'muskie', name: 'Muskellunge', rarity: 0.5, depthMin: 12, depthMax: 30, window: 0.4, fight: 8.0, base: 250, kgMin: 4.0, kgMax: 12.0, color: '#1a5a2a', shape: 'muskie' },
  { id: 'sturgeon', name: 'Lake Sturgeon', rarity: 1, depthMin: 15, depthMax: 30, window: 0.5, fight: 7.0, base: 180, kgMin: 5.0, kgMax: 15.0, color: '#7a7a6a', shape: 'sturgeon' },
  { id: 'koi', name: 'Golden Koi', rarity: 0.3, depthMin: 1, depthMax: 6, window: 0.35, fight: 6.0, base: 500, kgMin: 1.0, kgMax: 3.0, color: '#f0b830', shape: 'koi' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

// Four spots, keys 1-4. depthCap is the deepest water a full-power cast can
// reach there; weights tilt the species roll; accent names the scenery the
// renderer lays over the lake.
export const SPOTS = [
  { id: 'dock', name: 'Old Dock', key: '1', depthCap: 18, accent: 'dock', weights: {} },
  { id: 'lily', name: 'Lily Bay', key: '2', depthCap: 6, accent: 'lily', weights: { bluegill: 2.2, crappie: 2.0, largemouth: 1.6, koi: 3.0, perch: 1.3 } },
  { id: 'deep', name: 'Deep Channel', key: '3', depthCap: 30, accent: 'deep', weights: { walleye: 2.6, pike: 2.4, sturgeon: 2.8, muskie: 1.8, catfish: 1.6 } },
  { id: 'moon', name: 'Moonreef', key: '4', depthCap: 24, accent: 'moon', weights: { muskie: 2.2, koi: 2.4, walleye: 1.5, catfish: 1.4 } },
];

export function spotById(id) {
  return SPOTS.find((s) => s.id === id) || SPOTS[0];
}

// The tackle shop. A better rod reels faster and widens the safe zones on
// the tension bar; better bait shortens the wait or doubles rare odds.
// Prices are one-time unlocks paid from the wallet.
export const RODS = [
  { id: 'bamboo', name: 'Bamboo Rod', price: 0, reelBonus: 0, greenEnd: 55, redStart: 80, blurb: 'Trusty starter' },
  { id: 'carbon', name: 'Carbon Rod', price: 300, reelBonus: 0.15, greenEnd: 62, redStart: 84, blurb: '+15% reel, wider green' },
  { id: 'pro', name: 'Pro Rod', price: 800, reelBonus: 0.30, greenEnd: 68, redStart: 88, blurb: '+30% reel, widest green' },
];

export const BAITS = [
  { id: 'worm', name: 'Worm', price: 0, biteSpeed: 1, rareMult: 1, blurb: 'Free and wriggly' },
  { id: 'minnow', name: 'Minnow', price: 120, biteSpeed: 0.7, rareMult: 1, blurb: 'Bites 30% faster' },
  { id: 'lure', name: 'Golden Lure', price: 450, biteSpeed: 1, rareMult: 2, blurb: 'Rare odds x2' },
];

export function rodById(id) {
  return RODS.find((r) => r.id === id) || RODS[0];
}

export function baitById(id) {
  return BAITS.find((b) => b.id === id) || BAITS[0];
}

/**
 * Roll which species takes the bait. Depth decides the band in play; the
 * spot, the day phase (dusk and night stir the Moonreef legends) and the
 * bait tilt the odds inside it. Deeper casts tilt further toward the rare
 * end of the pool.
 */
export function rollSpecies(rng, depth, spot, phaseName, bait) {
  const inBand = SPECIES.filter((s) => depth >= s.depthMin - 1 && depth <= s.depthMax + 1);
  const pool = inBand.length > 0 ? inBand : SPECIES;
  const deepBonus = Math.max(0, (depth - 8) / 22);
  const dark = phaseName === 'dusk' || phaseName === 'night';
  let total = 0;
  const weights = pool.map((s) => {
    let w = s.rarity * (1 + deepBonus * (45 / Math.max(1, s.rarity)) * 0.35);
    w *= spot.weights[s.id] || 1;
    if (spot.id === 'moon' && dark && (s.id === 'muskie' || s.id === 'koi')) w *= 2.5;
    if (bait.rareMult > 1 && s.rarity < 10) w *= bait.rareMult;
    total += w;
    return w;
  });
  let roll = rng.next() * total;
  for (let i = 0; i < pool.length; i += 1) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function rollWeight(rng, species) {
  return Math.round(rng.range(species.kgMin, species.kgMax) * 10) / 10;
}

/** Price scales with weight inside the species range: a trophy pays 30% over base. */
export function priceFor(species, kg) {
  const t = (kg - species.kgMin) / Math.max(0.1, species.kgMax - species.kgMin);
  return Math.max(1, Math.round(species.base * (0.7 + 0.6 * t)));
}

/** Seconds until the hard dunk: common fish are quick, trophies make you wait. */
export function biteWait(rng, species, bait) {
  const rarityT = (45 - species.rarity) / 45;
  const seconds = (3 + rng.next() * 4 + rarityT * 5) * bait.biteSpeed;
  return Math.min(12, Math.max(2, seconds));
}
