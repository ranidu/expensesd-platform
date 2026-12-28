# Chapter 2: Login

**Goal:** a user can log in, and every later request can be tied to that user safely.

**Needs:** chapter 1.

## What we discussed

**Decided**

- Emails match regardless of case.
- The transaction service is separate and checks the user itself.

**Suggested, not confirmed**

- **JWT instead of database sessions.** The first plan used sessions in Postgres with an httpOnly cookie. That changed to JWT once the transaction service became a Lambda, because the Lambda can check a signed token without calling the Node app.
- The user id always comes from the verified token, never from the request. Anyone can put another person's id in a request body.
- A "who am I" endpoint and logout.

**Open questions**

1. **Do you confirm JWT?** Everything below assumes it.
2. **Where does the browser keep the token?** An httpOnly cookie can't be read by injected scripts, but needs CSRF protection and a domain that both backends share. Keeping it in memory with an `Authorization` header is simpler across two backends, but a page refresh loses it.
3. **How long does a token last, and is there a refresh token?** A short life limits damage from a stolen token, and a refresh token avoids frequent logins.
4. **What does logout do?** A JWT stays valid until it expires. Logout can just drop it in the browser, or also revoke a refresh token in the database.
5. **One shared secret or a key pair?** With a shared secret (HS256), both services can create tokens. With a key pair, only the Node app can, and the Lambda can only check them. In chapter 7 the Lambda reads this value from AWS SSM.

## Endpoints (suggested)

| Endpoint | Success | Failure |
|---|---|---|
| `POST /auth/login` | 200 with the user, and the token as decided above | 400 invalid input, 401 wrong email or password |
| `GET /me` | 200 with id, firstName, lastName, email | 401 |
| `POST /auth/logout` | 204 | |

No new table is needed unless you choose refresh tokens.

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

- [ ] Login works with the email in a different case.
- [ ] A wrong password and an unknown email give the same status and body.
- [ ] A soft-deleted user can't log in.
- [ ] `GET /me` returns 401 for a missing, changed or expired token.
- [ ] No response or log contains the hash, and no log contains the token.
- [ ] Build, lint, typecheck and test pass.
