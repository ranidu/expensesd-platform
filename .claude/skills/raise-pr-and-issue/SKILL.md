---
name: raise-pr-and-issue
description: Use when the user asks to create, raise or open a pull request (PR) in this repo. Runs the quality checks, finds or creates the GitHub issue, then raises a PR from the current branch to main.
---

# Raise PR and issue

Raise a pull request from the current branch to `main`, linked to a GitHub issue.

The repo is public: keep `.env` values, connection strings and secrets out of commits, issues and PR text.

Work through the steps in order. Run the checks before creating anything on GitHub.

## 1. Look at the branch

- `git branch --show-current`, `git status`, `git fetch origin main`, `git log origin/main..HEAD`, `git diff origin/main...HEAD`.
- On `main`: stop and ask which branch to use.
- No commits ahead of `main` and no uncommitted changes: stop and say there is nothing to raise.
- `gh pr list --head <branch> --state open`: if a PR is already open, report its link and ask whether to update it. Don't open a second one.

## 2. Quality check

Run `pnpm nx run-many -t lint typecheck build`. Keep `build`: it catches type errors that `typecheck` can miss.

Then review all the changes going into the PR, including uncommitted ones:

- **Standards:** follow the root `CLAUDE.md` and the `CLAUDE.md` of each changed folder (for example `apps/api/CLAUDE.md`) and the matching plan in `docs/<area>/chapters/`.
- **Leftovers:** added lines with `console.*`, `debugger`, commented-out code or temporary hacks. Deliberate logging, such as server startup or the error handler, is fine.
- **Console errors:** if the change touches the UI and you can run it, check the browser console. If you didn't run it, write "not checked".

**If anything fails, stop.** Report each problem with its file and line, and create no issue or PR. Continue only if the user says to, and then list the failures under Quality check with their boxes unticked.

## 3. Commit and push

If there are uncommitted changes, show the files and the proposed commit message, and wait for a yes before committing. Leave out `.env` and secrets. If the user says no, raise the PR from the existing commits and say what was left out.

If there are unpushed commits, ask before pushing.

## 4. Find or create the issue

1. Take the issue number from the user's message or the calling skill, or from the branch name (for example `feat/12-login`). In a `feature/<area>-<NN>-…` branch, `<NN>` is a task number, not an issue number. Confirm it with `gh issue view <n> --json number,title,state,url`. The URL must contain `/issues/`, because this command also returns PRs. If the issue is closed, ask before using it.
2. No number: search with `gh issue list --state open --search "<keywords>"`. If one looks like a match, ask the user to confirm it.
3. No match: create one. The number is only known after creation, so create it with the plain title, then rename it:

```bash
gh issue create --title "<Title>" --body "<what is needed and why>"
gh issue edit <n> --title "[Expd-<n>] <Title>"
```

Leave the title of an existing issue unchanged.

## 5. Raise the PR

Title: `Expd-<n> <Issue name>`, with a space after the number and no brackets. `<Issue name>` is the issue title without any `[Expd-<n>]` prefix.

Example, for issue 12: issue `[Expd-12] Add user login`, PR `Expd-12 Add user login`.

Write the description to a temporary file, then run `gh pr create --base main --head <branch> --title "<title>" --body-file <file>`.

```markdown
## Changes being made
- <one bullet per meaningful change>

## What's the context
<why the change is needed>

Closes #<n>

## Quality check
- [ ] Lint passes
- [ ] TypeScript check and build pass
- [ ] Follows best practices and project standards
- [ ] No console errors, warnings or debug code
```

Tick a box only if you checked it in this run and it passed. Add a short note after any box left unticked.

Finish by giving the user the issue link and the PR link.
