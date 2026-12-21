// Stages the Art release that ankiquest-art.json pins, so the gallery
// builds from the pinned release:
//   node src/art-release.ts <stage-dir>
// Downloads the assets the gallery reads (masters.zip, archive.zip,
// manifest.json, poses.json, packs.json) from release <tag> of the repository
// the pin names (AnkiQuest-Art when it names none), checks each
// against the SHA-256 the pin records, unpacks the two zips (which hold the
// Art tree the build walks, less docs/), and writes the pinned commit for
// build.ts to report on the mapping page. AnkiQuest/Infra updates the pin;
// never edit ankiquest-art.json by hand.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

/** The assets the gallery reads, in the release and the pin. */
const ASSETS = ["masters.zip", "archive.zip", "manifest.json", "poses.json", "packs.json"] as const;

/** The staging file that records the pinned Art commit. */
export const COMMIT = "ankiquest-art-commit";

/** The repository of a pin that names none: AnkiQuest-Art published every release before. */
export const DEFAULT_REPOSITORY = "AnkiQuest/AnkiQuest-Art";

/** `AnkiQuest/<name>`, so the pin can't point a download anywhere else. */
const REPOSITORY = /^AnkiQuest\/[A-Za-z0-9_-][A-Za-z0-9._-]*$/;

type Pin = {
  _about: string;
  repository?: string;
  tag: string;
  commit: string;
  assets: Record<string, string>;
};

/** Reads the pin at `pinFile`. */
export function readPin(pinFile: string): Pin {
  return JSON.parse(readFileSync(pinFile, "utf8")) as Pin;
}

/** The download URL of asset `name` of the pinned release. */
export function releaseUrl(pin: Pin, name: string): string {
  const repository = pin.repository ?? DEFAULT_REPOSITORY;
  if (!REPOSITORY.test(repository)) {
    throw new Error(`ankiquest-art.json names an invalid repository ${repository}`);
  }
  return `https://github.com/${repository}/releases/download/${pin.tag}/${name}`;
}

/** Downloads an asset of the pinned release and checks its SHA-256. */
export async function asset(pin: Pin, name: string): Promise<Buffer> {
  const url = releaseUrl(pin, name);
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`${name}: HTTP ${response.status} from ${url}`);
  }
  const bytes = Buffer.from(await response.arrayBuffer());
  const digest = createHash("sha256").update(bytes).digest("hex");
  if (digest !== pin.assets[name]) {
    throw new Error(`${name}: SHA-256 ${digest}, the pin expects ${pin.assets[name]}`);
  }
  return bytes;
}

/** Stages the pinned release in an empty directory. */
export async function stage(pinFile: string, stageDir: string): Promise<void> {
  const pin = readPin(pinFile);
  mkdirSync(stageDir, { recursive: true });
  // Refuse to mix release contents or overwrite files from a previous build.
  if (readdirSync(stageDir).length !== 0) {
    throw new Error("stage directory must be empty; choose a fresh directory");
  }
  for (const name of ASSETS) {
    const bytes = await asset(pin, name);
    if (name.endsWith(".zip")) {
      const archive = join(stageDir, `.${name}`);
      writeFileSync(archive, bytes);
      execFileSync("unzip", ["-q", archive, "-d", stageDir]);
    } else {
      // The released pack index contains the id and name from Art's source catalogue.
      writeFileSync(join(stageDir, name === "packs.json" ? "companions.json" : name), bytes);
    }
  }
  writeFileSync(join(stageDir, COMMIT), `${pin.commit}\n`);
}

// Run when called as a script, not when imported by the tests.
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [pinFile, stageDir] = process.argv.slice(2);
  if (!pinFile || !stageDir) {
    console.error("usage: node src/art-release.ts <ankiquest-art.json> <stage-dir>");
    process.exit(2);
  }
  await stage(pinFile, stageDir);
}
