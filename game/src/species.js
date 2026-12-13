// The seven fish of Deep Waters: rarity, depth band, hook window, fight time,
// base price, weight range and colour. Cast depth decides which bands are in
// play; deeper water rolls the rarer, richer species.

export const SPECIES = [
  { id: 'bluegill', name: 'Bluegill', rarity: 45, depthMin: 0, depthMax: 5, window: 1.2, fight: 2.0, base: 8, kgMin: 0.3, kgMax: 0.8, color: '#4a7c3a', shape: 'round' },
  { id: 'perch', name: 'Perch', rarity: 25, depthMin: 3, depthMax: 8, window: 1.0, fight: 2.5, base: 12, kgMin: 0.4, kgMax: 1.2, color: '#c8a040', shape: 'perch' },
  { id: 'crappie', name: 'Crappie', rarity: 15, depthMin: 2, depthMax: 6, window: 0.8, fight: 3.0, base: 18, kgMin: 0.5, kgMax: 1.5, color: '#7a5c9e', shape: 'round' },
  { id: 'bass', name: 'Smallmouth Bass', rarity: 10, depthMin: 4, depthMax: 12, window: 0.7, fight: 4.0, base: 35, kgMin: 1.0, kgMax: 2.5, color: '#3a6b4a', shape: 'bass' },
  { id: 'walleye', name: 'Walleye', rarity: 3, depthMin: 8, depthMax: 18, window: 0.6, fight: 5.5, base: 65, kgMin: 1.5, kgMax: 3.5, color: '#e8b84a', shape: 'walleye' },
  { id: 'pike', name: 'Northern Pike', rarity: 1.5, depthMin: 6, depthMax: 20, window: 0.5, fight: 6.0, base: 90, kgMin: 2.0, kgMax: 6.0, color: '#2a7a3a', shape: 'pike' },
  { id: 'muskie', name: 'Muskellunge', rarity: 0.5, depthMin: 12, depthMax: 30, window: 0.4, fight: 8.0, base: 250, kgMin: 4.0, kgMax: 12.0, color: '#1a5a2a', shape: 'muskie' },
];

export function speciesById(id) {
  return SPECIES.find((s) => s.id === id) || SPECIES[0];
}

/** Roll which species takes the bait at a given cast depth (metres). */
export function rollSpecies(rng, depth) {
  const inBand = SPECIES.filter((s) => depth >= s.depthMin - 1 && depth <= s.depthMax + 1);
  const pool = inBand.length > 0 ? inBand : SPECIES;
  // Deeper casts tilt the odds toward the rare end of the pool.
  const deepBonus = Math.max(0, (depth - 8) / 22);
  let total = 0;
  const weights = pool.map((s) => {
    const w = s.rarity * (1 + deepBonus * (45 / Math.max(1, s.rarity)) * 0.35);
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
export function biteWait(rng, species) {
  const rarityT = (45 - species.rarity) / 45;
  const seconds = 3 + rng.next() * 4 + rarityT * 5;
  return Math.min(12, Math.max(3, seconds));
}
