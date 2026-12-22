# Filing Issues

The rules for every issue this skill files: bugs (SKILL.md, section 1) and planned tasks. The privacy and security exceptions in SKILL.md apply to both.

## Planned tasks

File planned tasks only when I ask for the plan to be filed. That request covers the parent issue, its children, their links, and their labels, and nothing else. A task has no reproduction, so it uses the bodies below, not the bug fields.

## Public artifacts stand alone

Applies to pull request titles and bodies, commit messages, issue text, changelog entries, and documentation changes.

- Write for a maintainer who joined today and never saw my session. If a sentence needs a file, a draft, or a conversation they cannot open, delete it or rewrite it.
- Never cite local-only material, secrets, private files, scratch files, plans stored outside the repository, session logs, or chat history.
- Never narrate the conversation: no "as decided", "as you asked", "as discussed", "per our earlier exchange". Give the technical reason instead.
- Do not refer to me in the third person when posting under my name.
- Alternatives belong in the text when they explain a trade-off. They do not belong when their only purpose is to show what was ruled out in private.
- Before submitting, read the artifact alone and answer two questions: what changed, and why does it need to change? If either answer points outside the repository, revise it.

## Labels

- Use the repository's own label set. Read it with `gh label list --limit 200`.
- Every issue, a parent included, carries a type label and one label from every other set the repository uses, such as area, difficulty, level, risk, or state.
- Never create a label without my approval. When the repository has no label for a kind, say so in the report.

## Duplicates and failures

- Search open and closed issues first. Link an existing issue for the same work; do not file it again.
- If creating, linking, or labelling fails, report it with the issue URL or ID. Never claim an issue was filed without confirmation, never abandon it silently, and never retry blindly into duplicates.

## Parent and child issues

The parent holds the goal and the settled decisions. Each child holds one deliverable that one pull request can finish.

1. Create the parent.
2. Create the children, blockers first: `gh issue create --parent <parent> --blocked-by <numbers>`. Leave out `--blocked-by` when nothing blocks the child.
3. Edit the parent body to list each child: number, title, and what it waits for.
4. Verify the links with `gh issue view <parent> --json subIssues` and `gh issue view <child> --json parent,blockedBy`.

A child is blocked only when it cannot start or cannot merge before another finishes. A preferred order is not a dependency. Never create a cycle. Where sub-issues are not available, write `Parent:` and `Blocked by:` lines in the child body.

## Bodies

| Issue | Sections |
|---|---|
| Parent | Goal, Why, Decisions with their reasons, Out of scope, Children, Done when |
| Child | Delivers (one sentence), Scenarios (Given, When, Then), Check (the command or observation that proves it), Done when |

Every settled decision appears in the parent or in the child it constrains. A child must be buildable without a further question.
