// Workflow contract: the generated map is deployed only after a changed
// map was successfully pushed, and never from a development branch.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

const workflow = (name: string) =>
  readFileSync(new URL(`../.github/workflows/${name}.yml`, import.meta.url), "utf8");

const wiring = workflow("wiring");
const pages = workflow("pages");

test("a successful changed map dispatches the Pages workflow from master", () => {
  const push = wiring.split("      - name: Push the map to master")[1];
  assert.ok(push, "push step exists");
  assert.match(push, /\n        id: push-map\n/);
  assert.match(push, /if: github\.ref == 'refs\/heads\/master'/);

  const pushRun = push.split("\n  deploy-map:")[0];
  const mark = pushRun.indexOf('echo "changed=true" >> "$GITHUB_OUTPUT"');
  assert.ok(mark > pushRun.lastIndexOf("git push -q origin HEAD:master"),
    "only mark the map changed after the final push succeeds");
  assert.ok(mark > pushRun.lastIndexOf("exit 0"),
    "unchanged maps return before the changed output");
  assert.match(wiring, /outputs:\n      changed: \$\{\{ steps\.push-map\.outputs\.changed \}\}/);
  assert.match(wiring,
    /deploy-map:\n    needs: wiring\n    if: github\.ref == 'refs\/heads\/master' && needs\.wiring\.outputs\.changed == 'true'\n/);
  assert.match(wiring, /gh workflow run pages\.yml --repo "\$GITHUB_REPOSITORY" --ref master/);
  assert.match(wiring, /\nconcurrency:\n  group: .*\n  cancel-in-progress: false\n/,
    "do not cancel a run after it pushed but before dispatch");
});

test("only the dispatch job has Actions write access; Pages deploys only master", () => {
  const blocks = wiring.split("\n  deploy-map:");
  assert.equal(blocks.length, 2);
  assert.doesNotMatch(blocks[0], /actions: write/);
  assert.match(blocks[1], /permissions:\n      actions: write/);
  assert.doesNotMatch(blocks[1], /contents: write/);
  assert.match(pages, /group: \$\{\{ github\.workflow \}\}-\$\{\{ github\.event\.pull_request\.number \|\| github\.ref \}\}/,
    "non-master manual builds with no deployment cannot supersede a deployment");
  const guard = "if: github.event_name != 'pull_request' && github.ref == 'refs/heads/master'";
  const deployment = "if: github.ref == 'refs/heads/master' && (github.event_name == 'push' || github.event_name == 'schedule' || github.event_name == 'workflow_dispatch') && vars.ANKIQUEST_PUBLICATION_ENABLED == 'true'";
  assert.ok(pages.includes(`    ${deployment}\n    needs: build`), "deployment guard");
  assert.ok(pages.includes(`      - ${guard}\n        uses: actions/upload-pages-artifact@`),
    "artifact upload guard");
});

test("Pages requires an explicit opt-in on master for every eligible event", () => {
  const match = pages.match(/^  deploy:\n    if: github\.ref == '([^']+)' && \(([^\n]+)\) && vars\.ANKIQUEST_PUBLICATION_ENABLED == '([^']+)'\n    needs: build$/m);
  assert.ok(match, "the deployment guard must constrain ref, event and opt-in");
  const [, ref, eventExpression, optIn] = match;
  const events = eventExpression.split(" || ").map(term => {
    const event = term.match(/^github\.event_name == '([^']+)'$/);
    assert.ok(event, "only an explicit event comparison may permit deployment");
    return event[1];
  });
  assert.deepEqual(events, ["push", "schedule", "workflow_dispatch"]);
  // Actions string comparisons are case-insensitive.
  const allowed = (r: string, event: string, flag: string) =>
    r.toLowerCase() === ref.toLowerCase() && events.includes(event) && flag.toLowerCase() === optIn.toLowerCase();
  for (const event of ["push", "schedule", "workflow_dispatch", "pull_request", "merge_group"]) {
    for (const flag of ["", "false", "invalid", "true "]) {
      assert.equal(allowed("refs/heads/master", event, flag), false, "held master cannot deploy");
    }
    for (const r of ["refs/heads/topic", "refs/pull/42/merge", "refs/heads/gh-readonly-queue/master/pr-42", "refs/tags/v1"]) {
      assert.equal(allowed(r, event, "true"), false, "non-master cannot deploy");
    }
  }
  for (const flag of ["true", "TRUE"]) {
    for (const event of ["push", "schedule", "workflow_dispatch"]) {
      assert.equal(allowed("refs/heads/master", event, flag), true);
    }
    for (const event of ["pull_request", "pull_request_target", "merge_group"]) {
      assert.equal(allowed("refs/heads/master", event, flag), false);
    }
  }
});
