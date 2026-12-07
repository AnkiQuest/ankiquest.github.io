import assert from "node:assert/strict";
import { test } from "node:test";

import { appForks, apps, nightlyUrl, purposes } from "./apps.ts";
import { appsPage } from "./pages.ts";
import type { Coverage } from "./coverage.ts";

const SHARED = `## Repositories

| Repository | Upstream | Purpose |
|---|---|---|
| AnkiQuest-Server | none | The server. |
| garmanki | sypianski/garmanki | Garmin watch app and its Android companion. |
| AnkiBlock | TrimeraDev/AnkiBlock | Blocks apps until the \`day's\` reviews are done. |

## Forks and wiring

- **Every fork** has one branch of ours.
- **Third-party app forks** (AnkiQuest/AnkiBlock, AnkiQuest/garmanki): \`master\` is our version.
`;

const FORKS = JSON.stringify([
  { fork: "AnkiQuest/garmanki", upstream: "sypianski/garmanki", upstream_branch: "master" },
  { fork: "AnkiQuest/AnkiBlock", upstream: "TrimeraDev/AnkiBlock", upstream_branch: "main" },
  { fork: "AnkiQuest/AnkiQuest-Android", upstream: "ankidroid/Anki-Android", upstream_branch: "main" },
]);

test("the app forks are the shared rules' list, in its order", () => {
  assert.deepEqual(appForks(SHARED), ["AnkiBlock", "garmanki"]);
});

test("each repository's sentence comes from the table, without the header", () => {
  const rows = purposes(SHARED);
  assert.equal(rows.get("garmanki"), "Garmin watch app and its Android companion.");
  assert.equal(rows.has("Repository"), false);
  assert.equal(rows.size, 3);
});

test("apps joins the list, the table and forks.json; core forks stay out", () => {
  assert.deepEqual(apps(FORKS, SHARED), [
    { name: "AnkiBlock", upstream: "TrimeraDev/AnkiBlock", purpose: "Blocks apps until the `day's` reviews are done." },
    { name: "garmanki", upstream: "sypianski/garmanki", purpose: "Garmin watch app and its Android companion." },
  ]);
});

test("an app missing from forks.json or the table fails the build", () => {
  assert.throws(() => apps("[]", SHARED), /AnkiBlock: not in sync\/forks.json/);
  const noRow = SHARED.replace(/^\| garmanki .*\n/m, "");
  assert.throws(() => apps(FORKS, noRow), /garmanki: no row/);
  assert.throws(() => appForks("no list"), /no "Third-party app forks" bullet/);
});

test("the page links each fork, its nightly and upstream, and shows code spans", () => {
  const coverage = { companions: [] } as unknown as Coverage;
  const page = appsPage(coverage, apps(FORKS, SHARED));
  assert.match(page, /<a href="https:\/\/github.com\/AnkiQuest\/AnkiBlock">AnkiBlock<\/a>/);
  assert.ok(page.includes(`href="${nightlyUrl({ name: "garmanki", upstream: "", purpose: "" })}"`));
  assert.match(page, /<a href="https:\/\/github.com\/sypianski\/garmanki">sypianski\/garmanki<\/a>/);
  assert.match(page, /the <code>day&#39;s<\/code> reviews/);
  assert.ok(page.indexOf("AnkiBlock") < page.indexOf(">garmanki<"));
  assert.match(page, /<a href="apps.html">Apps<\/a>/);
});

test("without an Infra checkout the page says it lists no apps", () => {
  const coverage = { companions: [] } as unknown as Coverage;
  assert.match(appsPage(coverage, []), /no AnkiQuest\/Infra checkout/);
});
