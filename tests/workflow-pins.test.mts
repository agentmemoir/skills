// Regression: every action in the workflows is pinned to a full commit SHA, so
// a moved tag cannot change what CI runs.

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

const DIR = ".github/workflows";

test("workflow actions are pinned to full commit SHAs", () => {
  for (const file of readdirSync(DIR)) {
    if (!/\.ya?ml$/.test(file)) continue;
    for (const line of readFileSync(join(DIR, file), "utf8").split("\n")) {
      const m = /^\s*-?\s*uses:\s*(\S+)/.exec(line);
      if (!m || m[1].startsWith("./") || m[1].startsWith("docker://")) continue;
      assert.match(m[1], /@[0-9a-f]{40}$/, `${file}: ${m[1]} is not pinned to a commit SHA`);
    }
  }
});
