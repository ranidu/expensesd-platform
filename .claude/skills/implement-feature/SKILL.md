---
name: implement-feature
description: Use when the user asks to implement or build a new feature or task from the plans in docs/ (for example "implement web 02" or "start the login feature"), or runs /implement-feature. Takes an area (api, web, microservices) and a task number through issue, branch, plan, code, reviews, checks and PR.
argument-hint: "[api|web|microservices] [task number]"
---

# Implement a feature

Take one task from its plan to a PR. Work through the steps in order.

## 0. Pick the task

Read the area and number from the request. `web 02` and `web 2` are the same task. If either is missing, ask: is it an api, web or microservices task, and which number?

| Area | Plans | Code |
|---|---|---|
| `api` | `docs/api/chapters/` | `apps/api`, `packages/` |
| `web` | `docs/web/chapters/` | `apps/web` |
| `microservices` | `docs/microservices/chapters/` | the service the plan names |

The task is the file starting with the two-digit number, such as `02-login.md`. If there is no such file, list the files in that folder and ask. Don't take a plan from another area.

Then read `docs/api/chapters/00-overview.md`, the task file, the root `CLAUDE.md` and the area's `CLAUDE.md`.

- Tasks are built in number order. If an earlier task in the area, or one the plan lists under "Needs", isn't done, say so and ask.
- If `CLAUDE.md` says `Mode: GUIDE`, don't write the code. Guide the user instead.
- `git status` must be clean. If it isn't, stop and ask what to do with the changes.

## 1. GitHub issue

Search open and closed issues, by `<AREA> <NN>` and by the feature's keywords:

```bash
gh issue list --state all --search "<words>"
```

**If an issue already covers the task, stop.** Show it and ask how to continue.

Otherwise create one. Its body has the goal, the task list, the "Done when" points and the path of the plan file. Then add the number to the title:

```bash
gh issue create --title "<AREA> <NN>: <Task title>" --body-file <file>
gh issue edit <n> --title "[Expd-<n>] <AREA> <NN>: <Task title>"
```

`<AREA>` is `API`, `Web` or `Service`.

## 2. Branch

```bash
git switch main
git pull --ff-only
git switch -c feature/<area>-<NN>-<task-title>
```

For example `feature/api-02-login`. The number in the branch is the **task** number. The issue number `<n>` is different, so keep track of it.

## 3. Study and plan

Study the code the task touches and compare it with the plan. Report differences.

Ask the plan's **Open questions**, and confirm any **Suggested** point you will build on.

Write an implementation plan: the steps, files, test cases, new libraries and migrations. **Wait for the user to approve it before writing code.**

Approval covers committing, pushing and raising the PR in this run. It does not cover what `CLAUDE.md` says to ask about each time: migrations on the hosted database and `serverless` commands.

## 4. Implement

- **api and microservices:** use TDD with Vitest (`mattpocock-skills:tdd`). Write a failing test, make it pass, then the next. Cover all the logic, including validation, error cases and edge cases.
- **web:** write simple Vitest tests for key functionality, and check the browser console.

Unit tests mock the database. Nx loads `.env` for tests, and it can point at the hosted database, so no test may reach it. If a local test database is set up in `.env.test`, also test through the API and check the saved row. If not, say in the PR that this was not run.

Commit in small steps.

## 5. Review

Commit everything, then run both reviews and fix what they find:

1. `mattpocock-skills:code-review` with `main` as the fixed point.
2. `code-review` with `medium`.

Wait for each to finish. Fix all findings. If a finding is wrong, or fixing it needs a decision the plan didn't settle, ask the user. Add a test for each bug fixed.

## 6. Checks

```bash
pnpm nx run-many -t lint typecheck build test
```

All must pass, and the work must follow the `CLAUDE.md` rules. Fix failures and run the command again. If you can't fix one, stop and report it.

Update the plan file: move settled points to **Decided**, and update the status in `00-overview.md`. Commit it.

## 7. Raise the PR

Use the `raise-pr-and-issue` skill. Give it issue number `<n>`, so it doesn't create another issue or read the task number from the branch name. The approval from step 3 stands, so don't ask again before committing or pushing.

Then assign the PR. GitHub doesn't let the author be a reviewer, so assign instead of requesting a review:

```bash
gh pr edit <pr> --add-assignee ranidu
```

## 8. Record the plan

Post the approved plan as a comment on the issue, with a short list of anything that was done differently. Leave out secrets, because the repo is public.

```bash
gh issue comment <n> --body-file <file>
```

Finish with the issue link, the PR link, and anything not tested.
