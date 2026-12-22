// Salt & Starlight — entry program.
//
// Copies game/ and screenshots/ into the output directory and writes
// dossier.json with the vendored make.fun game library, so the dossier
// is exactly what the scorer recomputes from the same files.
//
// Output-directory discipline: the output directory itself is never
// removed and never chmodded. In the grading environment it is a
// root-owned mount and this program runs as an unprivileged user, so
// removing it would fail with EBUSY and chmodding it with EPERM.
// Only the CONTENTS are cleared, copied and permission-fixed.
import {
  chmodSync,
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-game.ts';

const CAPS = {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  game_max_files: 993,
  game_max_bytes: 50331648,
  game_path_max_bytes: 1000,
} as const;

const repoRoot = dirname(fileURLToPath(import.meta.url));

function outputDir(): string {
  const fromEnv = process.env.MAKEFUN_OUTPUT_DIR;
  return resolve(fromEnv && fromEnv.length > 0 ? fromEnv : '/output');
}

/** Remove every entry inside `dir`, leaving `dir` itself untouched. */
function clearContents(dir: string): void {
  for (const name of readdirSync(dir)) {
    rmSync(join(dir, name), { recursive: true, force: true });
  }
}

/** Copy a directory tree, creating directories as needed. */
function copyTree(src: string, dst: string): void {
  mkdirSync(dst, { recursive: true });
  const entries = readdirSync(src, { withFileTypes: true })
    .sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0));
  for (const entry of entries) {
    const from = join(src, entry.name);
    const to = join(dst, entry.name);
    if (entry.isDirectory()) {
      copyTree(from, to);
    } else if (entry.isFile()) {
      copyFileSync(from, to);
    } else {
      throw new Error(`refusing to copy non-regular entry: ${from}`);
    }
  }
}

/**
 * Normalise permissions on everything INSIDE `dir`: directories 0755,
 * files 0644. The directory passed in is deliberately not chmodded.
 */
function fixContentPermissions(dir: string): void {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    const st = statSync(path);
    if (st.isDirectory()) {
      chmodSync(path, 0o755);
      fixContentPermissions(path);
    } else if (st.isFile()) {
      chmodSync(path, 0o644);
    }
  }
}

function main(): void {
  const out = outputDir();
  const gameSrc = join(repoRoot, 'game');
  const shotsSrc = join(repoRoot, 'screenshots');

  if (!existsSync(join(gameSrc, 'index.html'))) {
    throw new Error(`game/index.html not found under ${repoRoot}`);
  }
  if (!existsSync(shotsSrc)) {
    throw new Error(`screenshots/ not found under ${repoRoot}`);
  }

  // Create the output directory if needed (a no-op when the grader
  // has already mounted it), then clear only its contents.
  mkdirSync(out, { recursive: true });
  clearContents(out);

  copyTree(gameSrc, join(out, 'game'));
  copyTree(shotsSrc, join(out, 'screenshots'));

  // The dossier is computed from the copied tree, so what is scored
  // is byte-for-byte what was handed in.
  const dossier = buildDossier(out, {
    text_max_bytes: CAPS.text_max_bytes,
    screenshots: { max: CAPS.screenshots.max, max_bytes: CAPS.screenshots.max_bytes },
    game_max_files: CAPS.game_max_files,
    game_max_bytes: CAPS.game_max_bytes,
    game_path_max_bytes: CAPS.game_path_max_bytes,
  });
  writeFileSync(join(out, 'dossier.json'), dossier);

  fixContentPermissions(out);

  const shotCount = readdirSync(join(out, 'screenshots')).length;
  console.log(
    `Salt & Starlight: wrote game/, ${shotCount} screenshot(s) and ` +
      `dossier.json (${dossier.length} bytes) to ${out}`,
  );
}

main();
