// Meridian Street Soccer — the hand-in program (Node 22, standard library only).
// It assembles the entry in the output directory: the static game, the
// screenshots of the game, and the dossier the judge reads, built with the
// vendored make.fun library. The grader runs this program twice and the two
// runs must write byte-identical output, so there is no timestamp, random
// value or listing-order surprise anywhere in it: files are copied in a
// fixed walk order and the dossier is a pure function of the copied files.
//
// Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';
import type { DossierCaps } from './vendor/makefun-game.ts';

const repoRoot = fileURLToPath(new URL('.', import.meta.url));
const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The dossier caps from the bounty gate: screenshots at most 4 files and
// 256 KiB each, game/ at most 993 entries and 48 MiB, dossier text 160 KiB.
const dossierCaps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function clearOutputEntries(dir: string): void {
  // Never remove the output directory itself: on the grader it is a mount
  // point. Clear only the entries inside it, then rebuild from scratch.
  mkdirSync(dir, { recursive: true });
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function copyTree(source: string, target: string): void {
  cpSync(source, target, { recursive: true });
}

function requireGamePresent(): void {
  const index = join(repoRoot, 'game', 'index.html');
  if (!existsSync(index) || !statSync(index).isFile()) {
    throw new Error('main.ts: game/index.html is missing — the entry has no playable game');
  }
}

requireGamePresent();
clearOutputEntries(outputDir);
copyTree(join(repoRoot, 'game'), join(outputDir, 'game'));
if (existsSync(join(repoRoot, 'screenshots'))) {
  copyTree(join(repoRoot, 'screenshots'), join(outputDir, 'screenshots'));
}
writeFileSync(join(outputDir, 'dossier.json'), buildDossier(outputDir, dossierCaps));
console.log(`Meridian Street Soccer handed in to ${outputDir}`);
