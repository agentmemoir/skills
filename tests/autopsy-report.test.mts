// Regression: the autopsy report loads no fonts from Google.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("autopsy report does not load fonts from Google", () => {
  const source = readFileSync("skills/review/autopsy/scripts/generate-report.cjs", "utf8");
  assert.doesNotMatch(source, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
});
