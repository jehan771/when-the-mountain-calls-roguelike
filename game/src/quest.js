// quest.js — exactly one quest per seed, and the one TRUE clue that
// points at the region where the quest is settled. The clue never lies:
// it names the true target region, so following it always works.
import { makeRng, hashSeed } from './rng.js';
import { REGION_DEFS } from './map.js';

export const QUEST_TYPES = ['relic', 'curse', 'beast'];

const QUEST_TEXT = {
  relic: {
    title: 'RECOVER THE SUN RELIC',
    goal: 'Find the Sun Relic and carry it back to Pine Gate.',
    object: 'Sun Relic',
    verb: 'recover',
  },
  curse: {
    title: 'BREAK THE EMBER CURSE',
    goal: 'Break the Ember Curse at its shrine, then return alive.',
    object: 'Ember Curse',
    verb: 'break',
  },
  beast: {
    title: 'DRIVE OUT THE BEAST',
    goal: 'Drive the Old Beast from its den, then return alive.',
    object: 'Old Beast',
    verb: 'drive out',
  },
};

// The quest target region is fixed by quest type so the clue is always true:
// relic -> Ember Shrine (7), curse -> Ember Shrine (7), beast -> Beast Den (8).
// The clue names the region and the landmark, never a wrong one.
export function questFor(seed) {
  const rng = makeRng(seed);
  const type = QUEST_TYPES[hashSeed(seed) % 3];
  const base = QUEST_TEXT[type];
  let targetRegion;
  let clue;
  if (type === 'relic') {
    targetRegion = 7;
    clue = 'TRUE CLUE — a weathered tablet reads: "The SUN RELIC sleeps past the rope bridge, in the EMBER SHRINE (region 7). Follow the embers."';
  } else if (type === 'curse') {
    targetRegion = 7;
    clue = 'TRUE CLUE — a shepherd\'s carving reads: "The EMBER CURSE was laid at the EMBER SHRINE (region 7). Only a WARD CHARM lets you stand there."';
  } else {
    targetRegion = 8;
    clue = 'TRUE CLUE — claw marks on the trail read: "The OLD BEAST nests in the BEAST DEN (region 8). Bring IRON RATIONS — it can be lured, not only fought."';
  }
  const region = REGION_DEFS[targetRegion - 1];
  return {
    type,
    title: base.title,
    goal: base.goal,
    object: base.object,
    verb: base.verb,
    targetRegion,
    targetName: region.name,
    clue,
    // A decoy rumour is labelled as a rumour and is always wrong on purpose:
    // the game tells you it is unreliable, so the true clue stays the guide.
    rumour: rng.pick([
      'RUMOUR (unreliable): a drunk climber swears the prize is in region 2.',
      'RUMOUR (unreliable): a peddler swears the prize is in region 9.',
      'RUMOUR (unreliable): a lost hiker swears the prize is in region 4.',
    ]),
  };
}

// Gear that gates danger: each hazard needs its gear, or the region hurts you.
export const GEAR_GATE = {
  darkness: { gear: 'Lantern', effect: 'Without a LANTERN the dark hollow bites: -2 HP per turn.' },
  ice: { gear: 'Crampons', effect: 'Without CRAMPONS the icefall throws you: -2 HP per turn.' },
  chasm: { gear: 'Rope', effect: 'Without a ROPE the bridge sways: -2 HP per turn.' },
  curse: { gear: 'Ward Charm', effect: 'Without a WARD CHARM the curse burns: -2 HP per turn.' },
  gale: { gear: 'Rope', effect: 'Without a ROPE the gale drags you: -1 HP per turn.' },
};

export const GEAR_LIST = ['Torch', 'Rope', 'Lantern', 'Crampons', 'Ward Charm', 'Iron Rations'];
