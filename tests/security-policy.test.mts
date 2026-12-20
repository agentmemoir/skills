// Regression: the repository names a private reporting route for vulnerabilities.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

test("SECURITY.md names the private vulnerability reporting route", () => {
  const text = readFileSync("SECURITY.md", "utf8");
  assert.match(text, /security\/advisories\/new/, "no private reporting route");
});
