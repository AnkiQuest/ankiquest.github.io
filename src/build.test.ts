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

test("mismatched Art and Server companion ids leave the previous gallery untouched", (t) => {
  const root = mkdtempSync(join(tmpdir(), "gallery-cutover-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const art = join(root, "art");
  const server = join(root, "server");
  const fixtures = join(server, "tests", "fixtures");
  const out = join(root, "site");
  mkdirSync(join(art, "archive", "pack"), { recursive: true });
  mkdirSync(join(art, "anki-tan"));
  mkdirSync(fixtures, { recursive: true });
  mkdirSync(out);
  writeFileSync(join(out, "index.html"), "Last published gallery");
  writeFileSync(join(art, "manifest.json"), JSON.stringify({
    masters: [], shared: [], archive: {
      retired: [],
      pack: { folder: "archive/pack", author: "Shigeyuki", source: "https://www.patreon.com/Shigeyuki", licence: "CC-BY-SA-4.0" },
    },
  }));
  writeFileSync(join(art, "poses.json"), JSON.stringify({ core: ["face"], pictures: {}, icons: {}, extensions: {} }));
  writeFileSync(join(art, "companions.json"), JSON.stringify({ companions: [{ id: "aki", name: "Aki" }] }));
  writeFileSync(join(art, "LICENSE"), "AGPL-3.0-or-later");
  writeFileSync(join(art, "anki-tan", "LICENSE"), "CC BY-SA 4.0");
  writeFileSync(join(fixtures, "companion_unlock.json"), JSON.stringify({ companions: [{ companion: "different_id", status: "live" }] }));
  writeFileSync(join(fixtures, "streak_moods.json"), JSON.stringify({ moods: [] }));

  assert.throws(() => build(server, art, out), /different_id.*Art catalogue/);
  assert.equal(readFileSync(join(out, "index.html"), "utf8"), "Last published gallery");
});
