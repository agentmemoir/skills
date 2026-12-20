// Regression: the autopsy report loads no script, stylesheet or font from a CDN.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("autopsy report loads no script, stylesheet or font from a CDN", () => {
  const source = readFileSync("skills/review/autopsy/scripts/generate-report.cjs", "utf8");
  assert.doesNotMatch(source, /fonts\.googleapis\.com|fonts\.gstatic\.com/);
  assert.doesNotMatch(source, /<(script|link|img)[^>]*\b(src|href)="https?:/);
  assert.doesNotMatch(source, /unpkg\.com|data-lucide|lucide\.createIcons/);
});
