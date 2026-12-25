// Regression: an autopsy that finds only Minor problems leaves no issue, advisory or fix work behind.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("autopsy keeps Minor findings out of issues, advisories and fix work", () => {
  const lines = readFileSync("skills/review/autopsy/SKILL.md", "utf8").split("\n");
  const rule = lines.find((l) => l.startsWith("- Do not file or queue a Minor finding"));
  assert.ok(rule, "no Minor filing rule");
  assert.match(rule, /issue, advisory or fix work unless I pick it/);
  assert.match(rule, /`findings\.json` and the report/);
});
