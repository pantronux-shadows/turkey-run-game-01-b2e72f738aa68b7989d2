// Gobbler's Getaway — the hand-in program for turkey-run-game-01 (Node 22, standard library only).
//
// It does four things, in this order:
//   1. checks the entry against the gate's own caps, so a refusal is explained here rather than
//      discovered by the scorer;
//   2. copies game/ (the playable game: plain static files a browser loads offline) and
//      screenshots/ (the four real renders of the game) from beside this file to /output;
//   3. writes /output/dossier.json with buildDossier from vendor/makefun-game.ts — the exact bytes
//      the gate rebuilds from game/ and screenshots/ and compares byte for byte;
//   4. writes /output/game-title.txt, the entry's human-facing line, as one plain string.
//
// Deterministic by construction: it copies files and serialises one canonical JSON document, and
// reads nothing but the repository, so two runs write the same bytes.
//
// Outside the grader's container MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, mkdirSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

/** The entry's human-facing line: what the game is, as one plain string. */
const TITLE =
  "Gobbler's Getaway — a turkey escape game: outrun the farmer from the farmyard through the barn " +
  'to the kitchen and over the treeline, jumping the carving knives, ducking the thrown cleavers ' +
  'and hiding behind the hay bales.';

/**
 * The gate's caps, as the bounty's reference/gate.json gives them. Only text_max_bytes shapes the
 * dossier's bytes; the rest are refusals, so they are checked here to fail early and loudly.
 */
const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

/** The /output cap the platform enforces, shared by game/, screenshots/ and dossier.json. */
const OUTPUT_MAX_ENTRIES = 1000;
const OUTPUT_MAX_BYTES = 67108864;
const DOSSIER_MAX_BYTES = 1572864;

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

function fail(message) {
  process.stderr.write(`main.ts: ${message}\n`);
  process.exit(1);
}

/** Count the files and directories under a path, and the bytes of the files. */
function measure(path) {
  let entries = 0;
  let bytes = 0;
  const stack = [path];
  while (stack.length > 0) {
    const current = stack.pop();
    for (const name of readdirSync(current)) {
      const full = join(current, name);
      const stats = statSync(full);
      entries += 1;
      if (stats.isDirectory()) stack.push(full);
      else bytes += stats.size;
    }
  }
  return { entries, bytes };
}

const gameDir = join(here, 'game');
const shotDir = join(here, 'screenshots');

if (!existsSync(join(gameDir, 'index.html'))) {
  fail('game/index.html is missing: the game would not open as handed in');
}
if (!existsSync(shotDir)) fail('screenshots/ is missing: the entry needs 3 or 4 renders of the game');

// Check the game against the gate's caps before writing anything.
const game = measure(gameDir);
if (game.entries > CAPS.game_max_files) {
  fail(`game/ holds ${game.entries} files and directories, over the ${CAPS.game_max_files} cap`);
}
if (game.bytes > CAPS.game_max_bytes) {
  fail(`game/ is ${game.bytes} bytes, over the ${CAPS.game_max_bytes} byte cap`);
}

mkdirSync(out, { recursive: true });
cpSync(gameDir, join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
cpSync(shotDir, join(out, 'screenshots'), { recursive: true });

// The dossier: buildDossier writes the canonical bytes the gate rebuilds and compares. It throws
// rather than write one the gate would refuse (a screenshot over the cap, an unreadable image).
const dossier = buildDossier(out, CAPS);
if (dossier.length > DOSSIER_MAX_BYTES) {
  fail(`dossier.json is ${dossier.length} bytes, over the ${DOSSIER_MAX_BYTES} byte cap`);
}
writeFileSync(join(out, 'dossier.json'), dossier);
writeFileSync(join(out, 'game-title.txt'), `${TITLE}\n`);

// The whole of /output shares the platform's own cap; leave it if the platform would refuse it.
const written = measure(out);
if (written.entries > OUTPUT_MAX_ENTRIES) {
  fail(`/output holds ${written.entries} entries, over the platform's ${OUTPUT_MAX_ENTRIES}`);
}
if (written.bytes > OUTPUT_MAX_BYTES) {
  fail(`/output is ${written.bytes} bytes, over the platform's ${OUTPUT_MAX_BYTES}`);
}

process.stdout.write(
  `Gobbler's Getaway handed in: ${game.entries} game entries (${game.bytes} bytes), ` +
    `${readdirSync(shotDir).length} screenshots, dossier ${dossier.length} bytes.\n`,
);
