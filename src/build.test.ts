import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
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

test("the renamed Bluma catalogue publishes one set of pages, pictures and previews", (t) => {
  const root = mkdtempSync(join(tmpdir(), "gallery-bluma-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const art = join(root, "art");
  const fixtures = join(root, "server/tests/fixtures");
  const out = join(root, "site");
  for (const dir of ["bluma", "archive/bluma", "archive/pack", "anki-tan"]) {
    mkdirSync(join(art, dir), { recursive: true });
  }
  mkdirSync(fixtures, { recursive: true });
  const picture = { companion: "bluma", pose: "face", kind: "core", licence: "AGPL-3.0-or-later", origin: "ankiquest", author: "AnkiQuest" };
  writeFileSync(join(art, "manifest.json"), JSON.stringify({
    masters: [{ ...picture, file: "bluma/face.png" }], shared: [], archive: {
      retired: [{ ...picture, file: "archive/bluma/retired.png", replaced_by: "bluma/face.png" }],
      pack: { folder: "archive/pack", author: "Shigeyuki", source: "https://www.patreon.com/Shigeyuki", licence: "CC-BY-SA-4.0" },
    },
  }));
  // A one-pixel PNG exercises the same preview encoder as a published Bluma master.
  const pixel = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAAC0lEQVR4nGP4DwQACfsD/fteaysAAAAASUVORK5CYII=", "base64");
  for (const file of ["bluma/face.png", "archive/bluma/retired.png"]) writeFileSync(join(art, file), pixel);
  for (const file of ["LICENSE", "anki-tan/LICENSE", "archive/bluma/README.md"]) writeFileSync(join(art, file), "Fixture\n");
  writeFileSync(join(art, "poses.json"), JSON.stringify({ core: ["face"], pictures: {}, icons: {}, extensions: {} }));
  writeFileSync(join(fixtures, "companion_unlock.json"), JSON.stringify({ companions: [{ companion: "bluma", status: "live" }] }));
  writeFileSync(join(fixtures, "streak_moods.json"), JSON.stringify({ moods: [] }));

  build(join(root, "server"), art, out);
  const page = readFileSync(join(out, "bluma.html"), "utf8");
  assert.match(page, /id="face"/);
  assert.match(page, /files\/bluma\/face\.png/);
  const index = readFileSync(join(out, "index.html"), "utf8");
  assert.match(index, /href="bluma\.html"/);
  assert.doesNotMatch(index, /href="cow\.html"/);
  const mapping = JSON.parse(readFileSync(join(out, "mapping.json"), "utf8"));
  assert.deepEqual(mapping.companions.map((c: { id: string }) => c.id), ["aki", "bluma"]);
  for (const file of [
    "files/bluma/face.png", "files/archive/bluma/retired.png", "files/archive/bluma/README.md",
    "previews/bluma/face-160.webp", "previews/bluma/face-360.webp",
    "previews/archive/bluma/retired-160.webp", "previews/archive/bluma/retired-360.webp",
  ]) {
    assert.ok(existsSync(join(out, file)), file);
  }
  for (const old of ["cow.html", "files/cow", "files/archive/cow", "previews/cow", "previews/archive/cow"]) {
    assert.equal(existsSync(join(out, old)), false, old);
  }
});
