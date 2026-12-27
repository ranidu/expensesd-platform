# Expensesd

A personal expense tracker, built mainly to practise backend work: Node.js, Postgres and React, in one Nx monorepo.

## Working mode

**Mode: WRITE**

This is the only place the mode is set. Change the word to `GUIDE` to switch.

- **WRITE:** you write the code, one build step at a time. Explain the choices that matter, run the checks, then stop so the developer can review before the next step.
- **GUIDE:** the developer writes the code. Explain the next step, give hints and small examples, and review what they wrote. Don't edit source files unless they ask for it.

## Before any chapter

1. Read `docs/chapters/00-overview.md`, then the chapter you were asked for.
2. Compare the chapter with the code. If they differ, the code may be newer: say what differs and ask.
3. Go through the chapter's **Open questions** with the developer before writing the part that depends on them. Don't choose an answer silently.

Each chapter sorts its points into three groups:

- **Decided:** the developer said or approved it. Follow it.
- **Suggested:** Claude proposed it and the developer hasn't confirmed it. Say so, and check before building on it.
- **Open questions:** nobody has settled it. Ask.

When a point is settled, update the chapter so it moves to **Decided**.

## Commands (run from the repo root)

```bash
pnpm nx serve @expensesd-platform/api
pnpm nx run-many -t build lint typecheck test
pnpm nx run @expensesd-platform/db:migration create <name>
pnpm nx run @expensesd-platform/db:migration up
pnpm nx sync        # after adding a dependency between workspace packages
```

Run migrations through `nx`, because Nx is what loads the root `.env`.

## Rules in both modes

- This repo is public. Never commit, print or paste `.env`, a connection string or a secret.
- `DATABASE_URL` in `.env` can point at the hosted Supabase database. Ask before you run a migration against it. Never run `down` or tests against it.
- Ask before every `serverless deploy`, `serverless dev` or `serverless remove`. They change real AWS resources.
- SQL lives only in `*.repository.ts`. Pass values as `$1`, `$2`, never by joining strings.
- Every query on a user's data filters by the `user_id` from the verified login, never one from the request body, and by `deleted_at IS NULL`.
- Every `UPDATE` sets `updated_at = now()`, because the column default only applies on insert.
- Never return or log a password or `password_hash`.
- Use `await` with `pool.query`, without a callback. With a callback it returns `undefined`, so `await` waits for nothing.
- In `packages/db`, relative imports need the `.js` ending. In `apps/api` they don't.

## Do and don't

General habits taken from well-kept public repos, listed in `docs/reference-repos.md`. If one of these conflicts with a point a chapter marks **Decided**, the chapter wins.

**Do**

- **Group code by feature,** as in `modules/auth/`, with its tests beside it. A change then stays in one folder.
- **Keep HTTP in the controller.** Services take and return plain objects, so a Lambda or a scheduled job can reuse them.
- **Throw one kind of app error,** a class that extends `Error` and has a `code`. One error handler per app turns the code into a status, so the same problem always gets the same answer.
- **Translate known Postgres errors in the repository,** such as `23505` to "email taken". Rethrow the ones you don't know, so real bugs aren't hidden.
- **Validate the body, params and query before calling the service,** and pass on the parsed result, not the raw request. Otherwise unchecked fields slip through.
- **Check environment variables once, at startup.** A missing value should stop the app, not break a request later.
- **Run a transaction on one client** from `pool.connect()`, with `ROLLBACK` on error and `release()` in `finally`. `pool.query` can use a different connection each time, and an unreleased client is lost to the pool.
- **Test through the API first,** and check both the response and the saved row. A 201 doesn't prove the row is right.
- **Close cleanly on `SIGTERM`:** stop the server, then `pool.end()`. Running requests get to finish.
- **In a Lambda, create the pool and the schemas outside the handler,** so later calls reuse them.

**Don't**

- **Don't send unexpected error messages or stack traces to the client.** Log them and return a plain 500, because they can reveal how the system works inside.
- **Don't wrap every function in `try/catch`.** Catch an error only when you can turn it into a clearer one or undo something.
- **Don't log request bodies, query values or whole Lambda events.** They contain passwords, tokens and salaries.
- **Don't share rows between tests.** Each test adds what it needs, so one failure doesn't cause others.
- **Don't use clever types when simple ones work.** They are harder to read and don't replace tests.
- **Don't add a library before a chapter needs it.** Ask first, because each one has to be learned and updated.
- **Don't import one React feature from another,** and don't copy server data into a global store. Both make changes spread and data go stale.
- **Don't copy code from the reference repos.** Learn the idea and write it for this project. Their licenses differ.
