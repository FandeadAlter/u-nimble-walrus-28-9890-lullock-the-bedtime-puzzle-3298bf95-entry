// Lullock — the hand-in program.
//
// This file is the entrypoint of the repository. When the grader runs it,
// it gathers the game and its screenshots into the output directory and
// writes the dossier the judge reads. It uses only the Node standard
// library plus the dossier helper vendored under vendor/.
//
//   node main.ts
//
// The output directory comes from MAKEFUN_OUTPUT_DIR when that variable is
// set; otherwise the program writes to /output, which is where the grader
// expects the hand-in to land.

import {
  copyFileSync,
  mkdirSync,
  readdirSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { buildDossier } from "./vendor/makefun-game.ts";

// The dossier's prose is capped at 160 KiB, as the competition rules state.
const TEXT_CAP_BYTES = 163840;
// The whole dossier file must stay within 1.5 MiB.
const DOSSIER_CAP_BYTES = 1572864;
const DOSSIER_FILE = "dossier.json";

// The two folders that make up the hand-in, relative to this repository.
const GAME_FOLDER = "game";
const SHOTS_FOLDER = "screenshots";

// The directory this file lives in is the repository root, whatever the
// working directory happens to be when the program is launched.
function repositoryRoot(): string {
  return dirname(fileURLToPath(import.meta.url));
}

// Where the hand-in goes: the environment's override, or /output.
function outputDirectory(): string {
  const override = process.env.MAKEFUN_OUTPUT_DIR;
  return resolve(override && override.length > 0 ? override : "/output");
}

// Remove anything a previous run left behind, so a stale game, screenshot
// set or dossier can never leak into this hand-in.
function clearPreviousHandIn(outDir: string): void {
  for (const name of [GAME_FOLDER, SHOTS_FOLDER, DOSSIER_FILE]) {
    rmSync(join(outDir, name), { recursive: true, force: true });
  }
}

// Copy one directory tree into another, file by file. Only plain files and
// directories are expected here; anything else (a link, a socket, a device)
// stops the run instead of being silently carried over.
function copyTree(fromDir: string, toDir: string): number {
  mkdirSync(toDir, { recursive: true });
  let copied = 0;
  for (const entry of readdirSync(fromDir, { withFileTypes: true })) {
    const source = join(fromDir, entry.name);
    const target = join(toDir, entry.name);
    if (entry.isDirectory()) {
      copied += copyTree(source, target);
    } else if (entry.isFile()) {
      copyFileSync(source, target);
      copied += 1;
    } else {
      throw new Error(
        `refusing to copy ${source}: not a plain file or directory`,
      );
    }
  }
  return copied;
}

// A tiny guard so a surprising path never escapes the folder it belongs to.
function assertInside(parent: string, child: string): void {
  const resolved = resolve(child);
  if (resolved !== parent && !resolved.startsWith(parent + "/")) {
    throw new Error(`path escapes its folder: ${child}`);
  }
}

function main(): void {
  const root = repositoryRoot();
  const outDir = outputDirectory();

  mkdirSync(outDir, { recursive: true });
  assertInside(outDir, join(outDir, GAME_FOLDER));
  clearPreviousHandIn(outDir);

  const gameFiles = copyTree(join(root, GAME_FOLDER), join(outDir, GAME_FOLDER));
  const shotFiles = copyTree(
    join(root, SHOTS_FOLDER),
    join(outDir, SHOTS_FOLDER),
  );

  // Build the dossier from the copies just written, so the dossier always
  // describes exactly what was handed in, byte for byte.
  const dossier = buildDossier(outDir, { text_max_bytes: TEXT_CAP_BYTES });
  if (dossier.byteLength > DOSSIER_CAP_BYTES) {
    throw new Error(
      `dossier is ${dossier.byteLength} bytes, over the ${DOSSIER_CAP_BYTES} byte cap`,
    );
  }
  writeFileSync(join(outDir, DOSSIER_FILE), dossier);

  console.log(`Lullock hand-in written to ${outDir}`);
  console.log(`  game files: ${gameFiles}`);
  console.log(`  screenshots: ${shotFiles}`);
  console.log(`  dossier: ${DOSSIER_FILE} (${dossier.byteLength} bytes)`);
}

main();
