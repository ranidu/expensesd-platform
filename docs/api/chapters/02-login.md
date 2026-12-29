# Chapter 2: Login

**Goal:** a user can log in, and every later request can be tied to that user safely.

**Needs:** chapter 1.

## What we discussed

**Decided**

- Emails match regardless of case.
- The transaction service is separate and checks the user itself.

- **JWT** instead of database sessions, signed with one shared secret (HS256) of at least 32 bytes.
- The browser keeps the token in memory and sends `Authorization: Bearer <token>`, so a page refresh logs the user out.
- A token lasts 1 day. There is no refresh token.
- The token carries only the user id, and that id is never taken from the request.
- Logout returns 204 and the browser drops the token. Nothing is revoked on the server.
- `GET /me` returns every user column except `password_hash`.

**Open questions**

None.

## Endpoints

| Endpoint | Success | Failure |
|---|---|---|
| `POST /auth/login` | 200 with id, email, first_name and token | 400 invalid input, 401 wrong email or password |
| `GET /me` | 200 with id, first_name, last_name, email, created_at, updated_at, deleted_at | 401 |
| `POST /auth/logout` | 204 | 401 |

No new table is needed.

## Watch out for

- **Find the user with `lower(email) = lower($1) AND deleted_at IS NULL`.** Without the second part, a deleted account could log in, or you could get two rows.
- **Use the same 401 message for an unknown email and a wrong password.** Also check the password against a dummy hash when the email isn't found. Otherwise the faster answer shows which emails exist.
- **Name the allowed algorithm when you verify,** such as `algorithms: ['HS256']`, and always set an expiry.
- **Put only the user id in the token.** Its contents can be read by anyone who has it.
- **A deleted user's token still works until it expires.** `GET /me` should look the user up and return 401 if they are deleted.
- **Keep the secret in `.env`,** make it long and random, and stop at startup if it is missing, as `db.ts` does for `DATABASE_URL`.

The `jose` package handles signing and checking. It loads and works in this API's setup on Node 22.

## Build steps

1. Answer the open questions, and write the answers into this file.
2. Add a repository function that finds an active user by email, including the hash.
3. Write the login service: find, verify, sign.
4. Write the auth middleware: verify the token, put the user id on the request, or return 401.
5. Add `GET /me` behind the middleware.
6. Add logout as decided.

Keep the token checking in one small file. Chapter 7 moves it to `packages/auth` so the Lambda can use it too.

## Done when

- [x] Login works with the email in a different case.
- [x] A wrong password and an unknown email give the same status and body.
- [x] A soft-deleted user can't log in.
- [x] `GET /me` returns 401 for a missing, changed or expired token.
- [x] No response or log contains the hash, and no log contains the token.
- [x] Build, lint, typecheck and test pass.
