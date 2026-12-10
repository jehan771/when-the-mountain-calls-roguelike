// map.js — the seeded mountain pass: nine connected regions, room grids,
// hazards, gear placements, and how the pass changes on the way back.
import { makeRng } from './rng.js';

export const REGION_DEFS = [
  { name: 'Pine Gate', terrain: 'forest', glyph: 'T', hazard: null, gear: 'Torch', enemy: 'Wolf', desc: 'pine trees crowd the trailhead' },
  { name: 'Stone Stair', terrain: 'stairs', glyph: '#', hazard: null, gear: null, enemy: 'Goat', desc: 'worn steps climb the first ridge' },
  { name: 'Wind Hollow', terrain: 'wind', glyph: '~', hazard: 'gale', gear: 'Rope', enemy: 'Harpy', desc: 'a gale screams through the hollow' },
  { name: 'Dark Hollow', terrain: 'dark', glyph: ' ', hazard: 'darkness', gear: 'Lantern', enemy: 'Bat', desc: 'no sun reaches this hollow' },
  { name: 'Icefall', terrain: 'ice', glyph: '*', hazard: 'ice', gear: 'Crampons', enemy: 'Ice Wisp', desc: 'a frozen waterfall sings' },
  { name: 'Rope Bridge', terrain: 'chasm', glyph: '=', hazard: 'chasm', gear: null, enemy: 'Raven', desc: 'a swaying bridge over the drop' },
  { name: 'Ember Shrine', terrain: 'shrine', glyph: '^', hazard: 'curse', gear: 'Ward Charm', enemy: 'Ash Spirit', desc: 'cold embers guard an old shrine' },
  { name: 'Beast Den', terrain: 'den', glyph: 'o', hazard: null, gear: 'Iron Rations', enemy: 'Cave Bear', desc: 'bones crunch underfoot' },
  { name: 'The Summit', terrain: 'summit', glyph: 'A', hazard: null, gear: null, enemy: 'Storm Eagle', desc: 'the peak, where the mountain calls' },
];

export const MAP_W = 56;
export const MAP_H = 15;

// Build the pass: 9 regions in a fixed chain (1->2->...->9) plus two
// seeded shortcuts, so the map is always connected and always differs by seed.
export function buildPass(seed) {
  const rng = makeRng(seed);
  const regions = REGION_DEFS.map((d, i) => ({
    index: i + 1,
    name: d.name,
    terrain: d.terrain,
    glyph: d.glyph,
    hazard: d.hazard,
    gear: d.gear,
    enemy: d.enemy,
    desc: d.desc,
    links: [],
    grid: null,
    gearTaken: false,
    visited: false,
  }));
  for (let i = 0; i < 8; i++) {
    regions[i].links.push(i + 2);
    regions[i + 1].links.push(i + 1);
  }
  // Two seeded shortcuts (never duplicates of the chain).
  let added = 0;
  let guard = 0;
  while (added < 2 && guard++ < 40) {
    const a = rng.int(1, 7);
    const b = a + rng.int(2, 3);
    if (b > 9) continue;
    if (regions[a - 1].links.includes(b)) continue;
    regions[a - 1].links.push(b);
    regions[b - 1].links.push(a);
    added++;
  }
  for (const r of regions) r.links.sort((x, y) => x - y);
  return { seed, regions, shortcuts: regions.flatMap((r) => r.links.filter((l) => l > r.index + 1).map((l) => [r.index, l])) };
}

// Generate one region's room grid from the seed + region index.
export function buildRoom(pass, regionIndex) {
  const rng = makeRng(`${pass.seed}:${regionIndex}`);
  const def = REGION_DEFS[regionIndex - 1];
  const g = [];
  for (let y = 0; y < MAP_H; y++) {
    const row = [];
    for (let x = 0; x < MAP_W; x++) {
      if (y === 0 || y === MAP_H - 1 || x === 0 || x === MAP_W - 1) row.push('#');
      else row.push('.');
    }
    g.push(row);
  }
  // Terrain scatter: rocks, trees, ice, embers — never on the border.
  const scatter = { forest: 'T', stairs: '#', wind: '~', dark: ' ', ice: '*', chasm: '=', shrine: '^', den: 'o', summit: 'A' }[def.terrain];
  const count = rng.int(14, 22);
  for (let i = 0; i < count; i++) {
    const x = rng.int(2, MAP_W - 3);
    const y = rng.int(2, MAP_H - 3);
    if (g[y][x] === '.') g[y][x] = scatter;
  }
  // A clear walking corridor down the middle so the room is always traversable.
  for (let x = 1; x < MAP_W - 1; x++) {
    if (g[7][x] !== '#') g[7][x] = '.';
  }
  return g;
}

// The return journey: the pass is changed. Rockfall seals the old corridor,
// new foes move in, and a shortcut passage opens.
export function applyReturnChanges(state) {
  const changes = [];
  for (const region of state.pass.regions) {
    if (!region.grid) continue;
    const rng = makeRng(`${state.seed}:return:${region.index}`);
    // Rockfall: a wall of rubble across the middle corridor (X = rubble, blocks movement).
    const rx = rng.int(20, 34);
    for (let y = 5; y <= 9; y++) {
      if (region.grid[y][rx] === '.') region.grid[y][rx] = 'X';
    }
    changes.push(`ROCKFALL seals the corridor in ${region.name}`);
    // A fresh foe moves into every region you already crossed.
    if (region.visited && region.index !== state.region) {
      region.returnFoe = true;
    }
  }
  // A shortcut opens: region 8 now links straight back to region 3.
  const r8 = state.pass.regions[7];
  const r3 = state.pass.regions[2];
  if (!r8.links.includes(3)) {
    r8.links.push(3);
    r3.links.push(8);
    r8.links.sort((a, b) => a - b);
    r3.links.sort((a, b) => a - b);
    changes.push('SHORTCUT OPEN: a goat-track now joins Beast Den (8) to Wind Hollow (3)');
  }
  changes.push('NEW FOES have moved into the regions you crossed');
  return changes;
}
