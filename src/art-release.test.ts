import assert from "node:assert/strict";
import test from "node:test";
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { releaseUrl, stage } from "./art-release.ts";

const pin = { _about: "", tag: "art-24", commit: "", assets: {} };
const asset = "releases/download/art-24/masters.zip";

test("a pin that names no repository downloads from AnkiQuest-Art", () => {
  assert.equal(releaseUrl(pin, "masters.zip"), `https://github.com/AnkiQuest/AnkiQuest-Art/${asset}`);
});

test("a pin downloads from the repository it names", () => {
  const moved = { ...pin, repository: "AnkiQuest/ankiquest.github.io" };
  assert.equal(releaseUrl(moved, "masters.zip"), `https://github.com/AnkiQuest/ankiquest.github.io/${asset}`);
});

test("a repository outside AnkiQuest is refused", () => {
  for (const repository of ["Other/repo", "AnkiQuest/", "AnkiQuest/../x", "AnkiQuest/a?b"]) {
    assert.throws(() => releaseUrl({ ...pin, repository }, "masters.zip"), /invalid repository/, repository);
  }
});

test("refuses a nonempty stage before fetching a release or touching existing data", async () => {
  const root = mkdtempSync(join(tmpdir(), "art-stage-"));
  const stageDir = join(root, "stage");
  const pinFile = join(root, "pin.json");
  mkdirSync(stageDir);
  const old = join(stageDir, "previous.png");
  writeFileSync(old, "old");
  writeFileSync(pinFile, JSON.stringify(pin));
  const originalFetch = globalThis.fetch;
  let requested = false;
  globalThis.fetch = async () => { requested = true; throw Error("unexpected asset download"); };
  try {
    await assert.rejects(stage(pinFile, stageDir), /stage directory must be empty/);
    assert.equal(requested, false);
    assert.equal(readFileSync(old, "utf8"), "old");
  } finally {
    globalThis.fetch = originalFetch;
    rmSync(root, {recursive: true, force: true});
  }
});
