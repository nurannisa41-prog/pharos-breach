// PHAROS BREACH upgrades — between-wave draft: pick 1 of 3 keeper upgrades.
export const UPGRADE_POOL = [
  { id: 'lens', name: 'FOCUSED LENS', desc: '+30% focus-lance damage', apply(w) { w.mods.dpsMul *= 1.3; } },
  { id: 'wide', name: 'WIDE BEAM', desc: '+18% searchlight cone', apply(w) { w.mods.coneMul *= 1.18; } },
  { id: 'oil', name: 'OIL RESERVE', desc: 'flares recharge 35% faster', apply(w) { w.mods.flareCdMul *= 0.65; } },
  { id: 'steam', name: 'STEAM TANKS', desc: '+50 max steam, +50 now', apply(w) { w.mods.steamMax += 50; w.steam += 50; } },
  { id: 'lamp', name: 'REINFORCED LAMP', desc: '+1 beacon life', apply(w) { w.lives = Math.min(5, w.lives + 1); } },
  { id: 'magnet', name: 'MAGNET COIL', desc: 'salvage flies to you from farther', apply(w) { w.mods.magnetR += 90; } },
  { id: 'chain', name: 'CHAIN FORGE', desc: 'combo chain lasts 1.2s longer', apply(w) { w.mods.chainDecay += 1.2; } },
  { id: 'spikes', name: 'REEF SPIKES', desc: 'reef wrecks score +60%', apply(w) { w.mods.reefMul *= 1.6; } },
];
export function pickUpgradeOptions(w) {
  const pool = UPGRADE_POOL.filter((u) => u.id !== 'lamp' || w.lives < 5);
  const picks = [];
  while (picks.length < 3) {
    const u = pool[Math.floor(w.rng() * pool.length)];
    if (!picks.includes(u)) picks.push(u);
  }
  return picks;
}
export function applyUpgrade(w, upgrade) {
  upgrade.apply(w);
  w.upgradesTaken.push(upgrade.id);
}
