// Regression: every progress report lists all completed items, not only the new ones.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("progress report lists every completed item", () => {
  const source = readFileSync("skills/workflow/progress/SKILL.md", "utf8");
  assert.match(source, /`COMPLETED` holds every accepted item in the ledger/);
  assert.doesNotMatch(source, /since the last report, one line each|Do not repeat earlier items/);

  const example = source.slice(source.indexOf("## Example"));
  const done = Number(example.match(/📊 (\d+)\/\d+ done/)?.[1]);
  const listed = example.split("\n").filter((line) => line.startsWith("✅ ") && !line.startsWith("✅ ~~"));
  assert.equal(listed.length, done);
});

// Regression: once loaded, the skill reports on every pass, not only on a state change.
test("progress reports on every pass", () => {
  const source = readFileSync("skills/workflow/progress/SKILL.md", "utf8");
  assert.match(source, /Report on every pass/);
  assert.doesNotMatch(source, /Send nothing if|changes state|state since the last report/);
});
