// Regression: the plain-SSR fixture installs with npm, so its pnpm lockfile
// was unused and pinned versions with known advisories.

import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

test("plain-ssr fixture has no unused pnpm lockfile and installs with npm", () => {
  assert.equal(existsSync("tests/plain-ssr/pnpm-lock.yaml"), false, "unused pnpm lockfile present");
  assert.match(readFileSync("scripts/test-plain-ssr.cjs", "utf8"), /run\("npm", \["install"/);
});
