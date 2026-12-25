// Regression: a Minor autopsy finding is not a found bug, so bugster must not file it
// unless the owner picks it. Without the rule, section 1 requires an issue for every confirmed bug.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const SKILL = "skills/engineering/bugster/SKILL.md";
const RULE = "A Minor autopsy finding is not a found bug: do not file it unless I pick it. It stays in `findings.json` and the report.";

test("bugster does not file a Minor autopsy finding unless the owner picks it", () => {
  const text = readFileSync(SKILL, "utf8");
  const section1 = text.slice(text.indexOf("## 1. "), text.indexOf("## 2. "));
  assert.ok(section1.includes(RULE), "section 1 has no Minor autopsy finding rule");
});
