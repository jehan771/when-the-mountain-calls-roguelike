// combat.js — ordinary encounters with a real tactical choice.
// Every foe telegraphs its intent for the next turn, and the player picks
// one of four actions; the choice — not a coin flip — decides the outcome.
import { makeRng } from './rng.js';

export const FOES = {
  Wolf: { glyph: 'w', hp: 6, dmg: 3, speed: 1, intent: 'LUNGE', intentText: 'crouches low — will LUNGE for 3 dmg' },
  Goat: { glyph: 'g', hp: 4, dmg: 2, speed: 1, intent: 'BUTT', intentText: 'lowers its horns — will BUTT for 2 dmg' },
  Harpy: { glyph: 'h', hp: 7, dmg: 3, speed: 2, intent: 'DIVE', intentText: 'circles above — will DIVE for 3 dmg' },
  Bat: { glyph: 'b', hp: 3, dmg: 1, speed: 2, intent: 'SWARM', intentText: 'squeaks — will SWARM for 1 dmg' },
  'Ice Wisp': { glyph: 'i', hp: 5, dmg: 2, speed: 1, intent: 'CHILL', intentText: 'frost gathers — will CHILL for 2 dmg' },
  Raven: { glyph: 'r', hp: 4, dmg: 2, speed: 2, intent: 'PECK', intentText: 'caws — will PECK for 2 dmg' },
  'Ash Spirit': { glyph: 's', hp: 8, dmg: 4, speed: 1, intent: 'BURN', intentText: 'embers flare — will BURN for 4 dmg' },
  'Cave Bear': { glyph: 'B', hp: 12, dmg: 5, speed: 1, intent: 'MAUL', intentText: 'rears up — will MAUL for 5 dmg' },
  'Storm Eagle': { glyph: 'E', hp: 9, dmg: 4, speed: 2, intent: 'TALON', intentText: 'screeches — will TALON for 4 dmg' },
};

export function spawnFoe(name, seed, n) {
  const def = FOES[name] || FOES.Wolf;
  const rng = makeRng(`${seed}:foe:${n}`);
  return {
    name,
    glyph: def.glyph,
    hp: def.hp + rng.int(0, 2),
    maxHp: def.hp + 2,
    dmg: def.dmg,
    speed: def.speed,
    intent: def.intent,
    intentText: def.intentText,
    x: 0,
    y: 0,
  };
}

// The four encounter actions. Each is a real trade-off:
// 1 STRIKE — big damage, but the foe answers with its telegraphed intent.
// 2 SHOVE & STEP BACK — small damage, pushes the foe away, safe retreat.
// 3 USE ITEM — Torch scares it (no damage taken), Rations lure it away,
//   Lantern blinds it; costs a consumable, so it is a real decision.
// 4 BRACE — take half damage, heal 1, and the foe's next intent is revealed.
export function resolveEncounter(state, foe, action) {
  const log = [];
  const rng = makeRng(`${state.seed}:turn:${state.turns}`);
  if (action === 'strike') {
    const dmg = 4 + (state.gear.includes('Torch') ? 1 : 0) + rng.int(0, 2);
    foe.hp -= dmg;
    log.push(`You STRIKE the ${foe.name} for ${dmg} damage.`);
    if (foe.hp > 0) {
      state.hp -= foe.dmg;
      log.push(`The ${foe.name} ${foe.intent}S — you take ${foe.dmg} damage.`);
    } else {
      log.push(`The ${foe.name} is driven off!`);
    }
  } else if (action === 'shove') {
    foe.hp -= 2;
    foe.x = Math.max(1, foe.x - 2);
    log.push(`You SHOVE the ${foe.name} back 2 steps (2 dmg). It loses its footing.`);
    if (foe.hp > 0) {
      const half = Math.max(1, Math.floor(foe.dmg / 2));
      state.hp -= half;
      log.push(`It snaps back for only ${half} damage — the shove spoiled its ${foe.intent}.`);
    } else {
      log.push(`The ${foe.name} tumbles away, beaten.`);
    }
  } else if (action === 'item') {
    if (state.gear.includes('Iron Rations') && foe.name !== 'Ash Spirit') {
      state.gear = state.gear.filter((g) => g !== 'Iron Rations');
      foe.hp = 0;
      log.push('You toss IRON RATIONS — the beast snatches them and lopes away. No fight, no wound. (Rations spent.)');
    } else if (state.gear.includes('Torch')) {
      foe.hp -= 3;
      log.push(`You thrust your TORCH at the ${foe.name} — it flinches back, scorched (3 dmg). You take no hit.`);
      if (foe.hp <= 0) log.push(`The ${foe.name} flees the flame!`);
    } else {
      state.hp -= foe.dmg;
      log.push(`You have no usable item — you fumble, and the ${foe.name} ${foe.intent}S for ${foe.dmg} damage.`);
    }
  } else if (action === 'brace') {
    const taken = Math.max(1, Math.floor(foe.dmg / 2));
    state.hp -= taken;
    state.hp = Math.min(state.maxHp, state.hp + 1);
    log.push(`You BRACE: the ${foe.intent} lands for only ${taken} dmg, and you catch your breath (+1 HP). Its next move is telegraphed.`);
  }
  if (foe.hp <= 0) {
    state.foesSlain = (state.foesSlain || 0) + 1;
  }
  return log;
}

export function foeIntentLine(foe) {
  return `ENEMY INTENT: ${foe.name} ${foe.intentText} — HP ${foe.hp}/${foe.maxHp}`;
}
