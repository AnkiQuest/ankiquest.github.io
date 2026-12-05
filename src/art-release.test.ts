import assert from "node:assert/strict";
import test from "node:test";

import { releaseUrl } from "./art-release.ts";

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
