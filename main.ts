// Lantern Lane's hand-in (Node 22, standard library only). It copies the game (game/, static
// files a browser plays offline) and its screenshots to /output, then writes /output/dossier.json
// with make.fun's vendored library. Outside the grader, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const repo = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

/** The gate's own limits: four screenshots of at most 256 KiB, a game of at most 993 entries and 48 MiB. */
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

function copyTree(name: string): void {
  const from = join(repo, name);
  mkdirSync(join(out, name), { recursive: true });
  if (existsSync(from)) cpSync(from, join(out, name), { recursive: true });
}

/** Lines a person can act on when the hand-in is refused: which screenshot is too big, and so on. */
function explain(): string[] {
  const notes: string[] = [];
  const shots = join(out, 'screenshots');
  if (existsSync(shots)) {
    const names = readdirSync(shots).filter((n) => !n.startsWith('.')).sort();
    if (names.length < 3 || names.length > 4) notes.push(`screenshots/ holds ${names.length} images (3 or 4 wanted)`);
    for (const n of names) {
      const bytes = statSync(join(shots, n)).size;
      if (bytes > caps.screenshots!.max_bytes!) notes.push(`screenshots/${n} is ${bytes} bytes (max ${caps.screenshots!.max_bytes})`);
    }
  }
  if (!existsSync(join(out, 'game', 'index.html'))) notes.push('game/index.html is missing');
  return notes;
}

mkdirSync(out, { recursive: true });
copyTree('game');
copyTree('screenshots');
try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(`main.ts: no dossier.json written: ${err.message}`);
  for (const note of explain()) console.error(`  ${note}`);
  process.exitCode = 1;
}
