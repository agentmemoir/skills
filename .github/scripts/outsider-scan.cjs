#!/usr/bin/env node
/**
 * Diff scan for pull requests from outside contributors, run by .github/workflows/outsider-scan-shared.yml.
 *
 * The pull request is data here: it is fetched into a bare repository and only read. Nothing from it is checked out, installed or run.
 *
 *   classify              set the output "outsider" for the pull request of the event
 *   fetch <dir>           fetch base and head into <dir>/pr.git, write the added lines and the changed workflow files
 *   check <dir>           fail on hidden characters, symlinks, submodules, binaries, case collisions and new zizmor ignores
 *   quarantine <cmd...>   run a scanner whose output quotes the pull request, with workflow commands switched off
 */
"use strict";

const { execFileSync, spawnSync } = require("node:child_process");
const { randomBytes } = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

// dependabot[bot] and github-actions[bot], matched by id and type only: one App is spelled several ways as a login.
const TRUSTED_BOT_IDS = [49699333, 41898282];
// Bidirectional controls, zero-width characters, tag characters and variation selectors supplement.
const HIDDEN = /[\u{61C}\u{200B}-\u{200F}\u{202A}-\u{202E}\u{2060}-\u{2064}\u{2066}-\u{2069}\u{FEFF}\u{E0000}-\u{E007F}\u{E0100}-\u{E01EF}]/u;
const WORKFLOW = /^\.github\/workflows\/[^/]+\.ya?ml$/;
const ACTION = /(^|\/)action\.ya?ml$/;
// Git configuration of the machine is left out, so no filter, attribute or credential helper acts on the fetched data.
const GIT_ENV = { ...process.env, GIT_CONFIG_NOSYSTEM: "1", GIT_CONFIG_GLOBAL: "/dev/null", GIT_ATTR_NOSYSTEM: "1", GIT_TERMINAL_PROMPT: "0" };
// The runner reads "##[name]" anywhere in a log line, so a printed name of the pull request does not keep that prefix.
const quote = (text) => JSON.stringify(text).replaceAll("##[", "## [");

/** Why the pull request counts as an outsider's, or null. What cannot be determined counts. */
async function outsiderReason(pr, permissionOf) {
  try {
    const base = pr.base.repo.id;
    if (!Number.isInteger(base) || pr.head.repo?.id !== base) return "head repository is not the base repository";
    const { id, type, login } = pr.user;
    if (!Number.isInteger(id)) return "author could not be determined";
    if (type === "Bot" && TRUSTED_BOT_IDS.includes(id)) return null;
    const answer = await permissionOf(pr.base.repo.full_name, login);
    // The answer has to be about the same account: the login is only the address of the question.
    if (answer.user?.id === id && ["admin", "write"].includes(answer.permission)) return null;
    return "author has no write access";
  } catch (error) {
    return "write access could not be determined: " + error.message;
  }
}

async function permissionOf(repository, login) {
  const api = process.env.GITHUB_API_URL || "https://api.github.com";
  const response = await fetch(api + "/repos/" + repository + "/collaborators/" + encodeURIComponent(login) + "/permission", {
    headers: { accept: "application/vnd.github+json", authorization: "Bearer " + process.env.GITHUB_TOKEN },
  });
  if (!response.ok) throw new Error("HTTP " + response.status);
  return response.json();
}

const readPullRequest = () => JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, "utf8")).pull_request;
const setOutput = (name, value) => fs.appendFileSync(process.env.GITHUB_OUTPUT, name + "=" + value + "\n");

function git(repo, args, encoding = "utf8") {
  return execFileSync("git", ["-C", repo, "-c", "core.quotePath=false", "-c", "core.attributesFile=/dev/null", ...args], {
    env: GIT_ENV,
    encoding,
    maxBuffer: 256 * 1024 * 1024,
    stdio: ["ignore", "pipe", "pipe"],
  });
}

/** Added and modified entries between two commits. */
function changes(repo, from, head) {
  // One record is ":<old mode> <new mode> <old id> <new id> <status>" NUL "<path>" NUL.
  const fields = git(repo, ["diff", "--raw", "-z", "--no-renames", "--no-abbrev", from, head]).split("\0");
  const found = [];
  for (let i = 0; i + 1 < fields.length; i += 2) {
    const [, mode, , id, status] = fields[i].split(" ");
    if (status !== "D") found.push({ mode, id, path: fields[i + 1] });
  }
  return found;
}

function fetchChange(dir, pr) {
  const { number } = pr;
  const base = pr.base.sha;
  const head = pr.head.sha;
  if (!Number.isInteger(number) || ![base, head].every((sha) => /^[0-9a-f]{40}$/.test(sha))) {
    throw new Error("the event has no usable number, base and head");
  }
  const repo = path.join(dir, "pr.git");
  fs.mkdirSync(repo, { recursive: true });
  git(repo, ["init", "--quiet", "--bare"]);
  // An anonymous fetch from the base repository, which holds the head of every pull request.
  git(repo, ["-c", "fetch.fsckObjects=true", "fetch", "--quiet", "--no-tags", "--no-recurse-submodules", pr.base.repo.clone_url, base, "refs/pull/" + number + "/head"]);

  let from;
  let related = true;
  try {
    from = git(repo, ["merge-base", base, head]).trim();
  } catch (error) {
    if (error.status !== 1) throw error;
    related = false;
    from = git(repo, ["hash-object", "-t", "tree", "/dev/null"]).trim();
  }
  fs.writeFileSync(path.join(dir, "range.json"), JSON.stringify({ from, head, related }));
  // Renames stay off: moving a file to a place where it runs shows all of its lines.
  git(repo, ["diff", "--unified=0", "--no-renames", "--no-ext-diff", "--no-textconv", "--no-color", "--output=" + path.resolve(dir, "added.diff"), from, head]);

  let workflows = 0;
  for (const change of changes(repo, from, head)) {
    if (!change.mode.startsWith("100") || !(WORKFLOW.test(change.path) || ACTION.test(change.path))) continue;
    // The files get numbered names, so no name from the pull request reaches the file system.
    const name = WORKFLOW.test(change.path) ? ".github/workflows/" + ++workflows + ".yml" : ++workflows + "/action.yml";
    const target = path.join(dir, "workflows", name);
    fs.mkdirSync(path.dirname(target), { recursive: true });
    fs.writeFileSync(target, git(repo, ["cat-file", "blob", change.id], "buffer"));
    console.log("workflow file " + name + " is " + quote(change.path));
  }
  return workflows > 0;
}

/** Findings on the added lines of a zero-context diff. */
function lineFindings(diff) {
  const found = [];
  let file = "";
  let line = 0;
  let inHunk = false;
  for (const text of diff.split("\n")) {
    if (text.startsWith("diff --git ")) inHunk = false;
    else if (!inHunk && text.startsWith("+++ ")) file = text.slice(4).replace(/\t$/, "").replace(/^"(.*)"$/, "$1").replace(/^b\//, "");
    else if (text.startsWith("@@")) {
      inHunk = true;
      line = Number(/\+(\d+)/.exec(text)[1]);
    } else if (inHunk && text.startsWith("+")) {
      // A byte order mark that opens a file is not hidden text.
      const added = line === 1 ? text.slice(1).replace(/^\u{FEFF}/u, "") : text.slice(1);
      if (HIDDEN.test(added)) found.push("hidden character in " + quote(file) + " line " + line);
      if ((file.startsWith(".github/") || ACTION.test(file)) && /zizmor:\s*ignore/.test(added)) {
        found.push("new zizmor ignore comment in " + quote(file) + " line " + line);
      }
      line += 1;
    }
  }
  return found;
}

function findings(dir) {
  const repo = path.join(dir, "pr.git");
  const { from, head, related } = JSON.parse(fs.readFileSync(path.join(dir, "range.json"), "utf8"));
  const found = related ? [] : ["no common history with the base branch"];

  const changed = changes(repo, from, head);
  const changedPaths = new Set(changed.map((change) => change.path));
  for (const change of changed) {
    if (HIDDEN.test(change.path)) found.push("hidden character in the path " + quote(change.path));
    if (change.mode === "120000") found.push("symbolic link " + quote(change.path));
    if (change.mode === "160000") found.push("submodule " + quote(change.path));
  }
  // Git reports no line counts for a binary file, and no scan here reads one.
  for (const record of git(repo, ["diff", "--numstat", "-z", "--no-renames", from, head]).split("\0")) {
    const binary = record.startsWith("-\t-\t") ? record.slice(4) : null;
    if (binary !== null && changedPaths.has(binary)) found.push("binary file " + quote(binary));
  }
  const byFoldedName = new Map();
  for (const name of git(repo, ["ls-tree", "-r", "-z", "--name-only", head]).split("\0")) {
    const folded = name.normalize("NFC").toLowerCase();
    byFoldedName.set(folded, [...(byFoldedName.get(folded) ?? []), name]);
  }
  for (const names of byFoldedName.values()) {
    if (names.length > 1 && names.some((name) => changedPaths.has(name))) {
      found.push("paths that differ only in case: " + names.map(quote).join(" "));
    }
  }
  return [...found, ...lineFindings(fs.readFileSync(path.join(dir, "added.diff"), "utf8"))];
}

function quarantine(command) {
  const token = randomBytes(16).toString("hex");
  fs.writeSync(1, "::stop-commands::" + token + "\n");
  // Both streams of the scanner go to one, so none of its lines can arrive after the token.
  const result = spawnSync(command[0], command.slice(1), { stdio: ["ignore", 1, 1] });
  fs.writeSync(1, "\n::" + token + "::\n");
  return result.status ?? 1;
}

async function main([command, ...args]) {
  if (command === "classify") {
    let reason;
    try {
      reason = await outsiderReason(readPullRequest(), permissionOf);
    } catch {
      reason = "the event could not be read";
    }
    console.log(reason === null ? "not an outsider pull request: nothing to scan" : "outsider pull request: " + reason);
    setOutput("outsider", reason !== null);
    return 0;
  }
  if (command === "fetch") {
    setOutput("workflows", fetchChange(args[0], readPullRequest()));
    return 0;
  }
  if (command === "check") {
    const found = findings(args[0]);
    for (const finding of found) console.log("finding: " + finding);
    console.log(found.length + " finding(s)");
    return found.length ? 1 : 0;
  }
  if (command === "quarantine" && args.length) return quarantine(args);
  throw new Error("usage: outsider-scan.cjs classify | fetch <dir> | check <dir> | quarantine <cmd...>");
}

if (require.main === module) {
  main(process.argv.slice(2)).then(
    (code) => (process.exitCode = code),
    (error) => {
      // One line: the message of a failed git command can quote the pull request.
      console.error("outsider-scan: " + quote(error.message));
      process.exitCode = 2;
    },
  );
}

module.exports = { outsiderReason };
