// Regression: a verify-recipes run must neither fail nor kill a process marker
// that belongs to another run. The checker used to match every marker on the
// machine, so concurrent runs broke each other.

import { test } from "node:test";
import assert from "node:assert/strict";
import { execFile, spawn } from "node:child_process";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);
const SCRIPT = "skills/code/python-subprocess-and-concurrency/scripts/verify-recipes.py";
// A marker in the shape another checker run starts. The bracketed form is the
// pgrep pattern, so this test cannot match its own command line.
const FOREIGN = "sleep 300.8675309";
const FOREIGN_RE = "sleep 300[.]8675309";

async function alive(pattern: string): Promise<boolean> {
  try {
    await execFileAsync("pgrep", ["-f", pattern]);
    return true;
  } catch {
    return false;
  }
}

async function waitFor(predicate: () => Promise<boolean>, timeoutMs = 5000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await predicate()) return true;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return predicate();
}

test("verify-recipes spares a marker owned by another run", { skip: process.platform === "win32" }, async () => {
  const foreign = spawn("sh", ["-c", `${FOREIGN} & wait`], { detached: true, stdio: "ignore" });
  try {
    assert.ok(await waitFor(() => alive(FOREIGN_RE)), "foreign marker did not start");
    await execFileAsync("python3", [SCRIPT]);
    assert.ok(await alive(FOREIGN_RE), "verify-recipes killed a marker it does not own");
  } finally {
    if (foreign.pid !== undefined) {
      try {
        process.kill(-foreign.pid, "SIGKILL");
      } catch {
        // group already gone
      }
    }
  }
});
