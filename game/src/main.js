// main.js — game state, turn loop, quest flow and deterministic
// screenshot scenes (?shot=start|play|return|end). The shot scenes are
// built by the same generators and rules as live play, only staged.
import { buildPass, buildRoom, applyReturnChanges, MAP_W, MAP_H } from './map.js';
import { questFor, GEAR_GATE } from './quest.js';
import { spawnFoe, resolveEncounter } from './combat.js';
import { render, renderOutcome } from './render.js';
import { keyAction } from './input.js';
import { makeRng } from './rng.js';

export function newRun(seed) {
  const pass = buildPass(seed);
  const quest = questFor(seed);
  const state = {
    seed, pass, quest,
    region: 1, phase: 'ascent', outcome: null,
    hp: 20, maxHp: 20, turns: 0,
    gear: ['Torch'], gearFound: 0,
    px: 3, py: 7, exitX: MAP_W - 2, exitY: 7,
    gearX: -1, gearY: -1,
    foe: null, encounter: false,
    foesSlain: 0, returnChanges: [],
    log: [`You stand at Pine Gate. Seed ${seed}. The mountain calls.`],
  };
  enterRegion(state, 1);
  return state;
}

export function enterRegion(state, n) {
  const region = state.pass.regions[n - 1];
  if (!region.grid) region.grid = buildRoom(state.pass, n);
  region.visited = true;
  state.region = n;
  state.px = 3;
  state.py = 7;
  state.exitX = MAP_W - 2;
  state.exitY = 7;
  state.foe = null;
  state.encounter = false;
  // Gear lying in this region (if any and not yet taken).
  if (region.gear && !region.gearTaken) {
    state.gearX = 44;
    state.gearY = 4;
  } else {
    state.gearX = -1;
    state.gearY = -1;
  }
  // One ordinary foe patrols each region (not the quest target itself).
  const rng = makeRng(`${state.seed}:enter:${n}:${state.turns}`);
  const foe = spawnFoe(region.enemy, state.seed, n * 100 + state.turns);
  foe.x = 30 + rng.int(0, 12);
  foe.y = 3 + rng.int(0, 8);
  state.foe = foe;
  if (state.phase === 'return' && region.returnFoe) {
    state.retFoePos = { x: 20, y: 10 };
  } else {
    state.retFoePos = null;
  }
  state.log.push(`Region ${n}/9: ${region.name} — ${region.desc}.`);
}

function hazardTick(state) {
  const region = state.pass.regions[state.region - 1];
  if (!region.hazard) return;
  const gate = GEAR_GATE[region.hazard];
  if (!gate) return;
  if (state.gear.includes(gate.gear)) return;
  const dmg = region.hazard === 'gale' ? 1 : 2;
  state.hp -= dmg;
  state.log.push(`${region.hazard.toUpperCase()} bites: -${dmg} HP (you lack ${gate.gear}).`);
}

function checkDeath(state) {
  if (state.hp > 0) return false;
  state.hp = 0;
  state.phase = 'done';
  state.outcome = 'death';
  state.log.push('You fall. The mountain claims you.');
  return true;
}

function stepTurn(state) {
  state.turns += 1;
  hazardTick(state);
  if (checkDeath(state)) return;
  // The foe closes in every other turn while it lives.
  if (state.foe && state.foe.hp > 0 && state.turns % 2 === 0) {
    const f = state.foe;
    if (f.x < state.px) f.x += 1; else if (f.x > state.px) f.x -= 1;
    if (f.y < state.py) f.y += 1; else if (f.y > state.py) f.y -= 1;
    const dist = Math.abs(f.x - state.px) + Math.abs(f.y - state.py);
    if (dist <= 1 && !state.encounter) {
      state.encounter = true;
      state.log.push(`A ${f.name} blocks your path! Choose: 1 strike, 2 shove, 3 item, 4 brace.`);
    }
  }
}

export function doMove(state, dx, dy) {
  if (state.phase === 'done' || state.encounter) return;
  const nx = state.px + dx;
  const ny = state.py + dy;
  const region = state.pass.regions[state.region - 1];
  if (nx < 0 || ny < 0 || nx >= MAP_W || ny >= MAP_H) return;
  const cell = region.grid[ny][nx];
  if (cell === '#' || cell === 'X') {
    state.log.push(cell === 'X' ? 'Rubble from a rockfall. No way through.' : 'Rock. No way through.');
    return;
  }
  state.px = nx;
  state.py = ny;
  // Pick up gear.
  if (state.gearX === nx && state.gearY === ny && region.gear && !region.gearTaken) {
    region.gearTaken = true;
    state.gear.push(region.gear);
    state.gearFound += 1;
    state.gearX = -1;
    state.gearY = -1;
    state.log.push(`Picked up ${region.gear.toUpperCase()} — it gates the dangers ahead.`);
  }
  // Step on the exit: climb to the next region (or finish the quest leg).
  if (nx === state.exitX && ny === state.exitY) {
    if (state.phase === 'ascent') {
      if (state.region === state.quest.targetRegion) {
        state.questDone = true;
        state.phase = 'return';
        state.returnChanges = applyReturnChanges(state);
        state.log.push(`QUEST DONE: ${state.quest.object} secured at ${region.name}! Now the long way home...`);
        state.log.push(...state.returnChanges);
        enterRegion(state, state.region);
        return;
      }
      const next = Math.min(9, state.region + 1);
      if (next === state.region) return;
      enterRegion(state, next);
      stepTurn(state);
      return;
    }
    // Returning: walk back down one region.
    if (state.region === 1) {
      state.phase = 'done';
      state.outcome = 'win';
      state.log.push('You step out of Pine Gate alive. The pass is yours.');
      return;
    }
    enterRegion(state, state.region - 1);
  }
  stepTurn(state);
}

export function doEncounter(state, action) {
  if (!state.encounter || !state.foe) return;
  const logs = resolveEncounter(state, state.foe, action);
  state.log.push(...logs);
  state.turns += 1;
  if (state.foe.hp <= 0) {
    state.foe = null;
    state.encounter = false;
  }
  checkDeath(state);
}

// --- deterministic screenshot scenes, staged from the real rules --------
export function shotState(mode, seed) {
  const state = newRun(seed);
  if (mode === 'start') {
    state.log.push('The tablet at the gate names your quest. Read the clue, then climb.');
    return state;
  }
  if (mode === 'play') {
    // Mid-ascent in region 3, an ordinary foe adjacent, encounter open.
    enterRegion(state, 3);
    state.turns = 14;
    state.hp = 17;
    state.gear = ['Torch', 'Rope'];
    state.gearFound = 1;
    state.pass.regions[2].gearTaken = true; // Rope already collected: no stray ! marker
    state.gearX = -1;
    state.gearY = -1;
    state.px = 28;
    state.py = 7;
    const foe = spawnFoe('Harpy', seed, 3);
    foe.x = 29;
    foe.y = 7;
    state.foe = foe;
    state.encounter = true;
    state.log.push('A Harpy blocks the trail in Wind Hollow!');
    state.log.push('ENEMY INTENT: Harpy circles above — will DIVE for 3 dmg.');
    return state;
  }
  if (mode === 'return') {
    state.questDone = true;
    state.phase = 'return';
    state.turns = 41;
    state.hp = 14;
    state.gear = ['Torch', 'Rope', 'Lantern', 'Crampons', 'Ward Charm'];
    state.gearFound = 4;
    state.foesSlain = 3;
    // Build every region's grid first so the rockfall lands visibly in region 8 too.
    for (const r of state.pass.regions) if (!r.grid) r.grid = buildRoom(state.pass, r.index);
    state.returnChanges = applyReturnChanges(state);
    enterRegion(state, 8);
    state.px = 12;
    state.py = 7;
    state.retFoePos = { x: 20, y: 10 };
    state.log.push('QUEST DONE: Sun Relic secured at Ember Shrine!');
    state.log.push(...state.returnChanges.slice(0, 2));
    state.log.push('The corridor you climbed is sealed. Find another way down.');
    return state;
  }
  // end: a completed winning run, outcome screen.
  state.questDone = true;
  state.phase = 'done';
  state.outcome = 'win';
  state.turns = 58;
  state.hp = 9;
  state.gear = ['Torch', 'Rope', 'Lantern', 'Crampons', 'Ward Charm', 'Iron Rations'];
  state.gearFound = 5;
  state.foesSlain = 5;
  state.region = 1;
  state.returnChanges = [
    'ROCKFALL seals the corridor in Wind Hollow',
    'SHORTCUT OPEN: a goat-track now joins Beast Den (8) to Wind Hollow (3)',
    'NEW FOES have moved into the regions you crossed',
  ];
  state.log.push('You step out of Pine Gate alive. The pass is yours.');
  return state;
}

// --- boot ----------------------------------------------------------------
function boot() {
  const el = document.getElementById('screen');
  const params = new URLSearchParams(location.search);
  const seed = params.get('seed') || '7';
  const shot = params.get('shot');
  let state;
  if (shot) {
    state = shotState(shot, seed);
  } else {
    state = newRun(seed);
  }
  const draw = () => {
    el.innerHTML = state.phase === 'done' && state.outcome ? renderOutcome(state) : render(state);
  };
  draw();
  if (shot) return; // staged scene: no input needed
  document.addEventListener('keydown', (ev) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(ev.key)) ev.preventDefault();
    const act = keyAction(ev.key, state.encounter);
    if (!act) return;
    if (act.type === 'restart') { state = newRun(String(Number(state.seed) + 1)); }
    else if (act.type === 'newseed') { state = newRun(String(Date.now() % 100000)); }
    else if (act.type === 'encounter') doEncounter(state, act.action);
    else if (act.type === 'move') doMove(state, act.dx, act.dy);
    draw();
  });
}

boot();
