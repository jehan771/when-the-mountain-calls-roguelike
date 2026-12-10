// main.ts — hand-in program for "When the Mountain Calls: The ASCII Roguelike".
// Copies game/ and screenshots/ to /output and writes /output/dossier.json
// with buildDossier from the kit's game library (vendor/makefun-game.ts,
// unchanged). Standard library only; no network; deterministic output.
import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const REPO = resolve(dirname(fileURLToPath(import.meta.url)));
const OUT = resolve('/output');

function clearDir(dir: string): void {
  // Remove only the contents of /output, never /output itself.
  if (!existsSync(dir)) {
    mkdirSync(dir, { recursive: true });
    return;
  }
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
  if (!lstatSync(dir).isDirectory()) throw new Error('/output is not a directory after cleanup');
}

function copyTree(src: string, dst: string): void {
  mkdirSync(dst, { recursive: true });
  cpSync(src, dst, { recursive: true, dereference: false });
}

// The hand-in: game/ (static files, no build step), screenshots/ (4 real
// renders of the game's own code, first by name the cover), and the dossier
// exactly as buildDossier writes it from those two directories.
const gameSrc = join(REPO, 'game');
const shotsSrc = join(REPO, 'screenshots');
if (!existsSync(join(gameSrc, 'index.html'))) throw new Error('game/index.html is missing');
if (!existsSync(shotsSrc)) throw new Error('screenshots/ is missing');

clearDir(OUT);
copyTree(gameSrc, join(OUT, 'game'));
copyTree(shotsSrc, join(OUT, 'screenshots'));

const dossier = buildDossier(OUT, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
});
writeFileSync(join(OUT, 'dossier.json'), dossier);
console.log(`wrote /output: game/ + screenshots/ + dossier.json (${dossier.length} bytes)`);
