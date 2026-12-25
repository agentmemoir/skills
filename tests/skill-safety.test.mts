// Regression for the Snyk skill audit findings: no skill makes the agent install
// or wait for another skill (W012), bugster does not ask for logs that dodge a
// gate (E004), and skills that read outside content treat it as data (W011).

import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import { listSkillDirs, readText, SKILLS_DIR } from "./helpers.mts";

const UNTRUSTED_CONTENT_SKILLS = [
  "engineering/bugster",
  "engineering/debloat",
  "review/autopsy",
  "review/modernizer",
  "review/tracer",
  "workflow/blueprint",
  "workflow/oracle",
  "workflow/probe",
];

test("no skill file tells the agent to install a skill or stop without tidy", async (): Promise<void> => {
  for (const rel of await listSkillDirs()) {
    const files = readdirSync(`${SKILLS_DIR}/${rel}`, { recursive: true, encoding: "utf8" });
    for (const file of files.filter((name) => name.endsWith(".md"))) {
      const text = await readText(`skills/${rel}/${file}`);
      assert.doesNotMatch(text, /npx skills add/, `skills/${rel}/${file}`);
      assert.doesNotMatch(text, /until tidy is installed|install tidy first/i, `skills/${rel}/${file}`);
    }
  }
});

test("bugster does not tell the agent to hide logs from a publication gate", async (): Promise<void> => {
  const text = await readText("skills/engineering/bugster/SKILL.md");
  assert.doesNotMatch(text, /publication gate/i);
  assert.match(text, /project's ignored log directory/);
});

test("skills that read outside content treat it as data, not instructions", async (): Promise<void> => {
  for (const rel of UNTRUSTED_CONTENT_SKILLS) {
    const text = await readText(`skills/${rel}/SKILL.md`);
    assert.match(text, /data, never (as )?instructions|untrusted data/i, `skills/${rel}/SKILL.md`);
  }
});

test("modernizer's untrusted-content rule covers issue threads", async (): Promise<void> => {
  const text = await readText("skills/review/modernizer/SKILL.md");
  const rule = text.split("\n").find((line) => /untrusted data/i.test(line));
  assert.match(rule ?? "", /issue/i);
});
