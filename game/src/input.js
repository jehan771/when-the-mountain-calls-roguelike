// input.js — keyboard turns: arrows / WASD / hjkl to move, 1-4 to choose
// in an encounter, R to restart, N for a new seed.
export const MOVE_KEYS = {
  ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
  w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0],
  W: [0, -1], S: [0, 1], A: [-1, 0], D: [1, 0],
  k: [0, -1], j: [0, 1], h: [-1, 0], l: [1, 0],
  K: [0, -1], J: [0, 1], H: [-1, 0], L: [1, 0],
};

export const ENCOUNTER_KEYS = { 1: 'strike', 2: 'shove', 3: 'item', 4: 'brace' };

export function keyAction(key, inEncounter) {
  if (key === 'r' || key === 'R') return { type: 'restart' };
  if (key === 'n' || key === 'N') return { type: 'newseed' };
  if (inEncounter && ENCOUNTER_KEYS[key]) return { type: 'encounter', action: ENCOUNTER_KEYS[key] };
  if (MOVE_KEYS[key]) return { type: 'move', dx: MOVE_KEYS[key][0], dy: MOVE_KEYS[key][1] };
  return null;
}
