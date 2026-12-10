// render.js — draws the whole screen as coloured ASCII into a <pre>.
// Layout (1280x800, readable when shrunk): title bar, HUD strip, the
// region map beside a side panel (quest / clue / gear / minimap), the
// encounter panel, and a message log. Outcome screens replace the map.
import { GEAR_GATE } from './quest.js';
import { foeIntentLine } from './combat.js';

const ESC = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function bar(label, value, max, width) {
  const filled = Math.max(0, Math.round((value / max) * width));
  return `${label} [${'#'.repeat(filled)}${'-'.repeat(width - filled)}] ${value}/${max}`;
}

function minimap(state) {
  const rows = [];
  for (let r = 0; r < 3; r++) {
    let line = '';
    for (let c = 0; c < 3; c++) {
      const n = r * 3 + c + 1;
      const here = n === state.region ? '[@]' : '[ ]';
      const done = state.pass.regions[n - 1].visited ? '*' : ' ';
      line += `${here}${done} ${String(n).padStart(1)}  `;
    }
    rows.push(line.trimEnd());
  }
  return rows;
}

function mapHtml(state) {
  const region = state.pass.regions[state.region - 1];
  const grid = region.grid;
  const lines = [];
  for (let y = 0; y < grid.length; y++) {
    let html = '';
    for (let x = 0; x < grid[y].length; x++) {
      const foe = state.foe && state.foe.hp > 0 && state.foe.x === x && state.foe.y === y ? state.foe : null;
      const retFoe = region.returnFoe && state.phase === 'return' && state.retFoePos && state.retFoePos.x === x && state.retFoePos.y === y;
      let ch = grid[y][x];
      let cls = 'f';
      if (state.px === x && state.py === y) { ch = '@'; cls = 'p'; }
      else if (foe) { ch = foe.glyph; cls = 'e'; }
      else if (retFoe) { ch = 'w'; cls = 'e'; }
      else if (region.gear && !region.gearTaken && state.gearX === x && state.gearY === y) { ch = '!'; cls = 'g'; }
      else if (state.exitX === x && state.exitY === y) { ch = '>'; cls = 'x'; }
      else if (ch === '#') cls = 'w';
      else if (ch === 'X') cls = 'e';
      else if (ch === 'T' || ch === '*' || ch === '^' || ch === '~' || ch === '=' || ch === 'o' || ch === 'A') cls = 't';
      html += `<span class="${cls}">${ESC(ch)}</span>`;
    }
    lines.push(html);
  }
  return lines.join('\n');
}

export function render(state) {
  const region = state.pass.regions[state.region - 1];
  const q = state.quest;
  const gear = state.gear.length ? state.gear.join(', ') : 'none yet';
  const phaseLabel = state.phase === 'return' ? 'RETURN — the pass has changed!' : state.phase === 'done' ? 'RUN OVER' : 'ASCENT';
  const lines = [];
  lines.push(`<span class="h">WHEN THE MOUNTAIN CALLS — an original ASCII roguelike</span>   <span class="m">SEED ${ESC(String(state.seed))}  |  TURN ${state.turns}  |  ${phaseLabel}</span>`);
  lines.push(`<span class="h">${'='.repeat(108)}</span>`);
  lines.push(`REGION ${state.region}/9: <span class="h">${ESC(region.name.toUpperCase())}</span> — ${ESC(region.desc)}   |   HP ${bar('', state.hp, state.maxHp, 12)}   |   FOES SLAIN ${state.foesSlain || 0}`);
  lines.push(`QUEST: <span class="q">${ESC(q.title)}</span> — ${ESC(q.goal)}`);
  lines.push(`CLUE: <span class="c">${ESC(q.clue)}</span>`);
  lines.push(`GEAR: <span class="g">${ESC(gear)}</span>   |   HAZARD HERE: ${region.hazard ? `${region.hazard.toUpperCase()} — ${GEAR_GATE[region.hazard] ? (state.gear.includes(GEAR_GATE[region.hazard].gear) ? `gated by ${GEAR_GATE[region.hazard].gear} (safe)` : GEAR_GATE[region.hazard].effect) : 'none'}` : 'none'}`);
  lines.push(`<span class="h">${'-'.repeat(108)}</span>`);
  const mapLines = mapHtml(state).split('\n');
  const side = [];
  side.push('<span class="h">PASS MAP (9 regions)</span>');
  side.push(...minimap(state).map((l) => `<span class="m">${ESC(l)}</span>`));
  side.push('');
  side.push('<span class="h">EXITS</span>');
  side.push(`<span class="m">links: ${region.links.map((n) => `region ${n}`).join(', ')}</span>`);
  side.push(`<span class="m">move: arrows / WASD / hjkl</span>`);
  side.push(`<span class="m">&gt; = next region   ! = gear</span>`);
  side.push('');
  side.push('<span class="h">LEGEND</span>');
  side.push('<span class="p">@ you</span>  <span class="e">w/g/h foe</span>  <span class="g">! gear</span>');
  side.push('<span class="x">&gt; exit</span>  <span class="w"># wall</span>  <span class="e">X rockfall</span>');
  side.push('<span class="t">T trees * ice ^ embers</span>');
  side.push('');
  if (state.phase === 'return') {
    side.push('<span class="h">THE PASS HAS CHANGED</span>');
    side.push('<span class="c">ROCKFALL sealed corridors;</span>');
    side.push('<span class="c">new foes moved in; a</span>');
    side.push('<span class="c">SHORTCUT opened: 8 -&gt; 3.</span>');
  }
  const rows = Math.max(mapLines.length, side.length);
  for (let i = 0; i < rows; i++) {
    const m = mapLines[i] || '';
    const s = side[i] || '';
    lines.push(`${m}   ${s}`);
  }
  lines.push(`<span class="h">${'-'.repeat(108)}</span>`);
  if (state.encounter && state.foe && state.foe.hp > 0) {
    lines.push(`<span class="e">!!! ENCOUNTER — a ${ESC(state.foe.name)} blocks the trail !!!</span>`);
    lines.push(`<span class="e">${ESC(foeIntentLine(state.foe))}</span>`);
    lines.push(`<span class="h">CHOOSE — this decides how the fight ends:</span>`);
    lines.push(`  <span class="q">[1] STRIKE</span> big damage, foe answers   <span class="q">[2] SHOVE</span> push back, half damage`);
    lines.push(`  <span class="q">[3] USE ITEM</span> torch/rations, no hit    <span class="q">[4] BRACE</span> half damage, +1 HP`);
    lines.push(`<span class="m">Strike wins fast but hurts. Shove buys space. Item spends gear to stay safe. Brace steadies you.</span>`);
  } else if (state.phase === 'return') {
    lines.push(`<span class="c">QUEST DONE — ${ESC(q.object)} secured. Now get home: the pass behind you is NOT the pass you climbed.</span>`);
  } else {
    lines.push(`<span class="m">Walk to &gt; to climb on. Pick up ! gear — it gates the dangers ahead. ${ESC(q.rumour)}</span>`);
  }
  lines.push(`<span class="h">${'-'.repeat(108)}</span>`);
  for (const msg of state.log.slice(-4)) lines.push(`<span class="m">&gt; ${ESC(msg)}</span>`);
  lines.push(`<span class="m">All ASCII drawn by hand — no borrowed art. Credits: design, code &amp; ASCII by the maker. Keys: arrows/WASD/hjkl, 1-4 in encounters, R restart.</span>`);
  return lines.join('\n');
}

function wrap(text, width) {
  const words = text.split(' ');
  const out = [];
  let cur = '';
  for (const w of words) {
    if ((cur + ' ' + w).trim().length > width && cur) { out.push(cur); cur = w; }
    else cur = (cur + ' ' + w).trim();
  }
  if (cur) out.push(cur);
  return out;
}

export function renderOutcome(state) {
  const won = state.outcome === 'win';
  const q = state.quest;
  const lines = [];
  lines.push(`<span class="h">                 /\\                       /\\</span>`);
  lines.push(`<span class="h">                /  \\        /\\          /  \\</span>`);
  lines.push(`<span class="h">               /    \\      /  \\        /    \\   /\\</span>`);
  lines.push(`<span class="h">              /  /\\  \\    /    \\  /\\  /  /\\  \\ /  \\</span>`);
  lines.push(`<span class="h">             /  /  \\  \\  /  /\\  \\/  \\/  /  \\  \\/    \\</span>`);
  lines.push(`<span class="h">            /__/    \\__\\/  /  \\      /__/    \\__/    \\</span>`);
  lines.push(`<span class="h">${'#'.repeat(60)}</span>`);
  lines.push(won
    ? `<span class="q">          *** THE PASS IS YOURS ***</span>`
    : `<span class="e">          *** THE MOUNTAIN CLAIMS YOU ***</span>`);
  lines.push(`<span class="h">${'#'.repeat(60)}</span>`);
  lines.push('');
  if (won) {
    lines.push(`<span class="q">You carried the ${ESC(q.object)} back through all nine regions</span>`);
    lines.push(`<span class="q">and stepped out of Pine Gate alive. The mountain lets you go.</span>`);
  } else {
    lines.push(`<span class="e">Your run ends here, in region ${state.region} (${ESC(state.pass.regions[state.region - 1].name)}).</span>`);
    lines.push(`<span class="e">The quest — ${ESC(q.title)} — is left unfinished.</span>`);
    lines.push(`<span class="e">The mountain keeps its silence. Your pack is found in spring.</span>`);
  }
  lines.push('');
  lines.push(`<span class="h">RUN REPORT</span>`);
  lines.push(`<span class="m">SEED ${ESC(String(state.seed))}  |  QUEST ${ESC(q.title)}  |  REACHED REGION ${state.region}/9</span>`);
  lines.push(`<span class="m">TURNS ${state.turns}  |  FOES SLAIN ${state.foesSlain || 0}  |  GEAR FOUND ${state.gearFound || 0}  |  HP LEFT ${Math.max(0, state.hp)}/${state.maxHp}</span>`);
  for (const w of wrap(`CLUE FOLLOWED: ${q.clue}`, 120)) lines.push(`<span class="m">${ESC(w)}</span>`);
  for (const w of wrap(`RETURN JOURNEY: ${state.returnChanges && state.returnChanges.length ? state.returnChanges.join(' / ') : 'never began'}`, 120)) lines.push(`<span class="m">${ESC(w)}</span>`);
  lines.push('');
  lines.push(`<span class="h">Press R to climb again with a new seed. (N = new seed, same mountain.)</span>`);
  lines.push(`<span class="m">All ASCII drawn by hand — no borrowed art. Credits: design, code &amp; ASCII by the maker.</span>`);
  lines.push(`<span class="h">${'#'.repeat(60)}</span>`);
  return lines.join('\n');
}
