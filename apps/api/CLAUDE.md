# Expensesd API

The backend: Node.js and Postgres.

Rules for the whole repo are in the root `CLAUDE.md`. These add to them for `apps/api`. If one of these conflicts with a point a chapter marks **Decided**, the chapter wins.

## Do

- **Keep HTTP in the controller.** Services take and return plain objects, so a Lambda or a scheduled job can reuse them.
- **Throw one kind of app error,** a class that extends `Error` and has a `code`. One error handler per app turns the code into a status, so the same problem always gets the same answer.
- **Translate known Postgres errors in the repository,** such as `23505` to "email taken". Rethrow the ones you don't know, so real bugs aren't hidden.
- **Validate the body, params and query before calling the service,** and pass on the parsed result, not the raw request. Otherwise unchecked fields slip through.
- **Check environment variables once, at startup.** A missing value should stop the app, not break a request later.
- **Run a transaction on one client** from `pool.connect()`, with `ROLLBACK` on error and `release()` in `finally`. `pool.query` can use a different connection each time, and an unreleased client is lost to the pool.
- **Test through the API first,** and check both the response and the saved row. A 201 doesn't prove the row is right.
- **Close cleanly on `SIGTERM`:** stop the server, then `pool.end()`. Running requests get to finish.
- **In a Lambda, create the pool and the schemas outside the handler,** so later calls reuse them.

## Don't

- **Don't send unexpected error messages or stack traces to the client.** Log them and return a plain 500, because they can reveal how the system works inside.
