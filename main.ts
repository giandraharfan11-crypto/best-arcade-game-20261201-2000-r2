// Emberwisp hand-in program: copies game/ and screenshots/ into the output
// directory and writes dossier.json with buildDossier. Node 22, standard
// library only. Every path is resolved from this file's own location, never
// from the working directory, so it runs the same from any cwd, including
// the grader's read-only /bot with cwd /.

import { buildDossier } from './vendor/makefun-game.ts';
import {
  cpSync,
  chmodSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO_ROOT = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

const DOSSIER_CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
} as const;

function clearOutputEntries(dir: string): void {
  if (!existsSync(dir)) return;
  for (const entry of readdirSync(dir)) {
    rmSync(join(dir, entry), { recursive: true, force: true });
  }
}

function setOutputModes(dir: string): void {
  // Every directory the program leaves behind is 0755, every file 0644,
  // so the grader can read them whatever mode the source tree carried.
  // The directory itself is chmodded too, not only its children: a copy
  // from a read-only tree arrives with its write bits stripped.
  chmodSync(dir, 0o755);
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) {
      setOutputModes(path);
      chmodSync(path, 0o755);
    } else if (entry.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}

function main(): void {
  const gameSource = join(REPO_ROOT, 'game');
  const shotsSource = join(REPO_ROOT, 'screenshots');

  if (!existsSync(gameSource) || !statSync(gameSource).isDirectory()) {
    throw new Error('game/: no such directory in the repository');
  }
  if (!existsSync(shotsSource) || !statSync(shotsSource).isDirectory()) {
    throw new Error('screenshots/: no such directory in the repository');
  }

  mkdirSync(OUTPUT_DIR, { recursive: true });
  // The output directory itself is never removed, renamed or re-created:
  // only the entries inside it are cleared, and it starts empty in the grader.
  clearOutputEntries(OUTPUT_DIR);

  const gameTarget = join(OUTPUT_DIR, 'game');
  const shotsTarget = join(OUTPUT_DIR, 'screenshots');
  cpSync(gameSource, gameTarget, { recursive: true });
  cpSync(shotsSource, shotsTarget, { recursive: true });
  setOutputModes(gameTarget);
  setOutputModes(shotsTarget);

  const dossier = buildDossier(OUTPUT_DIR, DOSSIER_CAPS);
  const dossierPath = join(OUTPUT_DIR, 'dossier.json');
  writeFileSync(dossierPath, dossier);
  chmodSync(dossierPath, 0o644);
}

main();
