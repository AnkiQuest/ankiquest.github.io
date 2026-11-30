import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";

import { COMMIT } from "./art-release.ts";
import { build } from "./build.ts";

test("exported mappings identify the staged Art release or Art checkout", (t) => {
  const root = mkdtempSync(join(tmpdir(), "gallery-revision-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const art = join(root, ".art");
  const fixtures = join(root, "server", "tests", "fixtures");
  mkdirSync(join(art, "archive", "pack"), { recursive: true });
  mkdirSync(fixtures, { recursive: true });
  writeFileSync(join(art, "manifest.json"), JSON.stringify({
    masters: [], shared: [], archive: {
      retired: [], pack: { folder: "archive/pack", licence: "CC-BY-SA-4.0", author: "Shigeyuki", source: "https://www.patreon.com/Shigeyuki" },
    },
  }));
  writeFileSync(join(art, "poses.json"), JSON.stringify({ core: [], icons: {}, pictures: {}, extensions: {} }));
  writeFileSync(join(fixtures, "streak_moods.json"), JSON.stringify({ moods: [] }));
  const coverage = join(root, "coverage.json");
  writeFileSync(coverage, JSON.stringify({ schema: 1, fixture: "poses.json", kinds: [], items: [], licences: {}, companions: [], archive: [] }));

  const git = (cwd: string, ...args: string[]) =>
    execFileSync("git", ["-c", "user.name=Gallery test", "-c", "user.email=test@localhost", "-c", "commit.gpgSign=false", ...args], { cwd, encoding: "utf8" }).trim();
  const mappedCommit = () => {
    const out = join(root, "output");
    build(join(root, "server"), art, out, coverage);
    return JSON.parse(readFileSync(join(out, "mapping.json"), "utf8")).art;
  };

  git(root, "init", "-q");
  git(root, "add", "coverage.json");
  git(root, "commit", "-qm", "Gallery fixture");
  const pin = "a".repeat(40);
  writeFileSync(join(art, COMMIT), pin + "\n");
  assert.equal(mappedCommit(), pin);

  rmSync(join(art, COMMIT));
  assert.equal(mappedCommit(), null);
  git(art, "init", "-q");
  git(art, "add", "manifest.json");
  git(art, "commit", "-qm", "Art fixture");
  assert.equal(mappedCommit(), git(art, "rev-parse", "HEAD"));
});
