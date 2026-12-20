// Regression: a confirmed security defect is never filed as a public issue
// without the owner's yes. The skill's file-immediately rule had no exception.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SKILL = "skills/engineering/bugster/SKILL.md";

test("bugster holds security defects out of public issues until a private route is approved", () => {
  const lines = readFileSync(SKILL, "utf8").split("\n");
  const rule = lines.find((l) => l.startsWith("- **Security exception.**"));
  assert.ok(rule, "no security exception in section 1");
  assert.match(rule, /private/, "security exception does not name a private route");
  assert.match(rule, /question tool/, "security exception does not ask first");
  assert.match(rule, /outranks/, "security exception does not outrank the file-immediately rule");
});
