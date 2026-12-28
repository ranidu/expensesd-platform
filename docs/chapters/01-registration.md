# Chapter 1: Registration

**Goal:** a new user can create an account with `POST /auth/register`.

## What we discussed

**Decided**

- First name, email and password are required. Last name is optional.
- Emails that differ only in case are the same email.
- Someone whose account was soft-deleted can register again with the same email, and gets a new account.

**Suggested, not confirmed**

- Hash with Argon2id through the `argon2` package. Its defaults (64 MiB, 3 passes) are above the [OWASP minimum](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) of 19 MiB and 2 passes.
- Validate with Zod.
- Plain `pg` instead of an ORM.
- Answer 409 when the email is taken. This does tell a stranger that the email has an account, which is a common tradeoff for a clear message.

**Open questions**

1. What is the minimum password length? [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html) calls anything under 15 characters weak when there is no second factor, and says to allow at least 64.
2. Does registering also log the user in, or do they log in afterwards?
3. Store the email as typed or in lowercase? The index treats both the same.

## Already done

- The `users` table, in `packages/db/migrations/1798299924544_create-users.sql`. Its unique index covers the last two decisions.
- The shared `pool` in `packages/db/src/lib/db.ts`.
- `GET /health`, which returns 200 or 503.
- Four empty files in `apps/api/src/modules/auth/`: routes, controller, service and repository.

## Fix first

- `express.json()` is missing, so `req.body` would be undefined.
- `app.ts` holds only the health router, and `main.ts` builds the Express app. Move the health route to `modules/health/health.routes.ts`, let `app.ts` create and export the app, and let `main.ts` only start it. Tests can then use the app without opening a port.

## The endpoint

Request:

```json
{ "firstName": "Sam", "lastName": "Lee", "email": "Sam@example.com", "password": "..." }
```

| Case | Status | Body |
|---|---|---|
| Created | 201 | id, firstName, lastName, email |
| Invalid input | 400 | an error for each field |
| Email already in use | 409 | a short message |

Each file has one job:

| File | Job |
|---|---|
| `auth.routes.ts` | URL to controller |
| `auth.controller.ts` | Validates the request, sends the response |
| `auth.service.ts` | Hashes the password, creates the user, no HTTP and no SQL |
| `auth.repository.ts` | SQL only, maps `first_name` to `firstName`, turns known Postgres errors into app errors |
| `middleware/error-handler.ts` | Turns errors into responses, added last |

## Watch out for

- **Two requests at the same moment.** A `SELECT` first isn't enough, because both can find nothing. Let the index decide: catch Postgres error `23505` with constraint `users_email_active_key`, and the error handler turns it into a 409.
- **`RETURNING *` includes `password_hash`.** List the columns you want.
- **pnpm stops on `argon2`'s install script.** It adds a placeholder under `allowBuilds` in `pnpm-workspace.yaml`. Set `argon2: false`, which works on Apple Silicon, Linux x64 and Windows x64 because the package ships ready-made files for them. An Intel Mac needs `true`.
- **Express 5 sends rejected `async` handlers to the error handler,** so controllers don't need their own `try/catch`. The error handler must take four arguments.

## Build steps

1. Do the two fixes above, and check `/health` still works.
2. Write the insert in `auth.repository.ts`, and turn `23505` into your own "email taken" error there.
3. Write the service: hash the password, then call the insert.
4. Write the validation and the controller.
5. Add the error handler and connect the routes.
6. Set up `.env.test` as described in the overview, then write the tests.

## Done when

- [ ] A valid request returns 201, without the password or the hash.
- [ ] A missing first name, email or password returns 400 and names the field.
- [ ] A missing last name still works.
- [ ] `Me@x.com` after `me@x.com` returns 409.
- [ ] Two identical requests sent together give one 201 and one 409.
- [ ] After setting `deleted_at` on a user, the same email registers again with a new id.
- [ ] Build, lint, typecheck and test pass.
