// Pasar Huruf — entrypoint make.fun (Node 22, standard library only).
// Menyerahkan game: menyalin game/ dan screenshots/ dari sebelah file ini
// ke /output lalu menulis /output/dossier.json dengan library dossier
// make.fun yang divendor. Di luar grader, MAKEFUN_OUTPUT_DIR menggantikan
// /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts

import { cpSync, existsSync, lstatSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier, DossierError, type DossierCaps } from './vendor/makefun-game.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

mkdirSync(out, { recursive: true });
cpSync(join(here, 'game'), join(out, 'game'), { recursive: true });
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// Batas dossier dari gate.json kompetisi ini: hanya text_max_bytes yang
// membentuk isi dossier; sisanya menolak entri yang gate akan tolak.
const caps: DossierCaps = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
};

try {
  writeFileSync(join(out, 'dossier.json'), buildDossier(out, caps));
} catch (err) {
  if (!(err instanceof DossierError)) throw err;
  console.error(refusalReport(out, caps, err));
  process.exitCode = 1;
}

/** Hitung entri game/ (file + direktori) dan total byte-nya, rekursif. */
function countGame(dir: string): { entries: number; bytes: number; indexBytes: number | null } {
  let entries = 0;
  let bytes = 0;
  let indexBytes: number | null = null;
  const stack = [dir];
  while (stack.length > 0) {
    const current = stack.pop()!;
    for (const name of readdirSync(current)) {
      const path = join(current, name);
      const stat = lstatSync(path);
      entries += 1;
      if (stat.isDirectory()) stack.push(path);
      else if (stat.isFile()) {
        bytes += stat.size;
        if (path === join(dir, 'index.html')) indexBytes = stat.size;
      }
    }
  }
  return { entries, bytes, indexBytes };
}

/**
 * Semua alasan buildDossier menolak entri ini, satu baris tiap alasan:
 * batas file game/, ukuran index.html, dan screenshot (jumlah, ukuran,
 * dan format PNG/JPEG dari 8 byte pertamanya).
 */
function refusalReport(dir: string, caps: DossierCaps, err: Error): string {
  const found: string[] = [];
  const gameDir = join(dir, 'game');
  try {
    const counted = countGame(gameDir);
    if (counted.entries > caps.game_max_files) {
      found.push(`dossier cap: game/ has ${counted.entries} files and directories (max ${caps.game_max_files})`);
    }
    if (counted.bytes > caps.game_max_bytes) {
      found.push(`dossier cap: game/'s files come to ${counted.bytes} bytes (max ${caps.game_max_bytes})`);
    }
    if (counted.indexBytes === null) found.push('dossier: game/index.html is missing');
    else if (counted.indexBytes > 1048576) found.push(`dossier cap: game/index.html is ${counted.indexBytes} bytes (max 1048576)`);
  } catch {
    found.push('dossier: game/ cannot be read');
  }
  const shotsDir = join(dir, 'screenshots');
  try {
    const shots = readdirSync(shotsDir).filter((name) => !name.startsWith('.')).sort();
    if (shots.length === 0) found.push('dossier: screenshots/ holds no image');
    if (shots.length > 4) found.push(`dossier cap: screenshots/ has ${shots.length} files (max 4)`);
    for (const name of shots) {
      if (!/^[A-Za-z0-9_][A-Za-z0-9._-]{0,127}$/.test(name)) {
        found.push(`dossier: screenshots/${name}: a name is letters, digits and . _ -, 1 to 128 characters`);
      }
      const size = lstatSync(join(shotsDir, name)).size;
      if (size > 262144) found.push(`dossier cap: screenshots/${name} is ${size} bytes (max 262144)`);
    }
  } catch {
    found.push('dossier: screenshots/ is missing or not a directory');
  }
  if (found.length === 0) return `main.ts: no dossier.json written: ${err.message}`;
  return [
    `main.ts: no dossier.json written: buildDossier refuses this entry (${found.length} reason${found.length === 1 ? '' : 's'}):`,
    ...found.map((line) => `  ${line}`),
    `(buildDossier stopped at the first it met: ${err.message})`,
  ].join('\n');
}
