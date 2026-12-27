---
name: progress
description: >-
  Keeps one work ledger of the large work items in a multi-step task, and sends me a short
  progress and ETA report in chat on every pass once loaded. Use it during a coding session
  or any long task that has several deliverables, whether you dispatch subagents or do the work
  yourself. Also use it when I ask for status, progress, an ETA, or what is left.
category: workflow
title: Progress
summary: >-
  Keeps a ledger of the large work items in a long task and sends a compact progress and ETA report
  on every pass once loaded. Items are never silently dropped or renamed. Scope changes are
  stated, and the ETA is always a range based on evidence. Works for one agent alone or for an
  orchestrator running concurrent workers.
say: >-
  "Track progress on this and give me
  ETAs."
license: MIT
metadata:
  author: agentmemoir
  version: "1.2"
---

# Progress

One ledger, one report shape, one ETA rule. You always know what is done, what runs now, and how long the rest will take.

## Modes

- **Orchestrator:** you dispatch work items to workers (subagents), one or many at a time. Worker reports arrive, and you accept or reject each one; several may arrive together.
- **Solo:** you do the work yourself. When you finish an item and check it, that counts as an accepted report. "Dispatch" means you start the next item.

Everything below applies to both modes.

## The ledger

A work ledger is one list of all large work items. The ledger is the source of truth.

- A large work item is one deliverable. Do not list minor subtasks.
- Do not delete a work item. Do not rename a work item. Do not change the total without a stated reason.
- When scope changes, say so in the report: added, cancelled, abandoned, split, or merged.
- Mark a cancelled or abandoned work item with strikethrough. Keep it in the ledger. It does not count as progress. Leave it out of the ETA.
- Before each report, check your CLI's task or todo list against the ledger. If the CLI lost items, restore them from the ledger.

### Where the ledger lives

Use the first rule that applies:

1. My file location convention, if I have one.
2. Next to the plan file, with the plan's name and `.ledger.md` in place of `.md`. For example, `2026-10-22-cache-fix.md` gets `2026-10-22-cache-fix.ledger.md`.
3. If there is no plan file: `~/.agentmemoir/<owner>/<repo>/plans/<yyyy-mm-dd>-<short-slug>.ledger.md`. Read the owner and the repository name from `git remote -v`.

Rules for every location:

- If you write into a project folder, run `git check-ignore -q <path>` first. If it fails, the file would be staged, so use rule 3 instead.
- Never keep the only copy in a CLI's own folder, such as `~/.claude/todos/`. Session cleanup can delete it.
- The ledger file holds one line per item: `- [ ] <item>`, `- [x] <item>`, or `- [ ] ~~<item>~~ — cancelled: <reason>`. Update it before you send each report.

## When to report

Loading this skill turns reporting on. It stays on until you send the final report of the task, or I tell you to stop. Do not wait for me to ask again.

- Report on every pass. A pass is one round of your work: something reaches you (my message, a worker report, the result of a check or a timer), you act on it, and you reply.
- End each pass with the report, even if no item changed state and even if my message was about something else. Answer me first, then report.
- One report per pass. It covers all state changes of that pass.
- A blocked work item cannot wait for the end of the pass. Report it at once.
- Order: accept or reject every worker report that arrived, fill the free slots, then report.
- After a context summary or a resumed session, read the ledger file and keep reporting.

## The report

Keep the report dense: one short line per item, no prose, no explanation, no blank padding. There is no fixed line cap; the length follows the number of items in the ledger. Use these lines and headings, in this order. Start each heading line with its emoji.

```md
# <goal>
⏰ <range> remaining
📊 <accepted>/<total> done
📋 Scope: <n> large items. <change>

IN PROGRESS

🎯 <work item>
🎯 <work item> — blocked by <blocker>

NEXT

📦 <work item>
📦 <work item>

COMPLETED

✅ <work item>
✅ <work item>
✅ ~~<work item> — cancelled: <reason>~~
```

- `📊` counts accepted completed work items only. Cancelled and abandoned items do not count. The total leaves them out.
- `📋 Scope` appears only when the total or the item set changes. Name the change in a few words.
- `IN PROGRESS` holds every item that runs now, one line each, however many run at once, plus every blocked item and its blocker.
- `NEXT` holds every unblocked item that can start now or as soon as a slot frees, in dispatch order. List them all; it does not stop at one.
- `COMPLETED` holds every accepted item in the ledger, one line each, in every report, including items that earlier reports already showed. It also holds every cancelled or abandoned item, with strikethrough and a short reason. Do not shorten or summarize the list.
- Write `None` under a section that has no item. Keep its heading.

This shape replaces a prose status report. It is allowed even when other instructions cap reply length. At the end of the task, the final report follows your normal rules. Use the ledger as its source.

## The ETA

The ETA is a forecast, not a measurement. Report a range, such as `60–90 minutes`. Never report one number.

- Base the range on two facts: the unblocked work items that are left, and the time each item has taken so far. When the range changes, state that basis in one short line.
- Revise the range when new evidence arrives. A stale range is wrong.
- Forecast across unblocked work only. Leave out blocked, cancelled, and abandoned items.
- When items run concurrently, overlap their durations in proportion to the slots you have. Do not add up each item's time as if they ran one at a time.
- Write `⏰ unknown` when no evidence supports a range, for example before the first item finishes. Name the missing evidence on the same line.
- If scope changes, revise the range, or write `⏰ unknown` and name the missing evidence.

## Example

```md
# Ship the cache fix
⏰ 25–45 minutes remaining (4 items left, 2 workers in parallel)
📊 3/7 done
📋 Scope: 7 large items. Split "tests" into unit and load tests.

IN PROGRESS

🎯 Version field on cache entries
🎯 Load test for concurrent writers

NEXT

📦 Load test for eviction storms
📦 Migration for existing cache files

COMPLETED

✅ Stale-read reproduction test
✅ Unit tests for cache hits
✅ Invalidation on file change
✅ ~~Byte-range cache keys — cancelled: no caller needs them~~
```
