# Chapter 3: User profile update

**Goal:** a logged-in user can see and change their own details.

**Needs:** chapter 2.

## What we discussed

You named this chapter, but we haven't discussed which details can change. This is what we do know.

**Decided**

- A profile has a first name, an optional last name and an email.
- Two active accounts can't share an email, ignoring case.
- A deleted account's email can be used again.

**Suggested, not confirmed**

- Start with first and last name only. Email and password are riskier, because each one can lock someone out or let someone else in.
- Currency and salary are separate tables, so they are in chapter 6.

**Open questions**

1. Can users change their email? If so, must they confirm their password first? Checking that the new address is theirs would need email sending, which isn't planned.
2. Is changing the password part of this chapter? It should ask for the current password. With JWT, also decide whether other logins stay valid.
3. Can users delete their own account? Your re-registration rule expects deleted accounts, but no endpoint has been planned. If yes, what happens to their categories and expenses?

## Endpoint (suggested)

`PATCH /me`, with only the fields to change:

```json
{ "firstName": "Sam", "lastName": null }
```

| Case | Status |
|---|---|
| Updated | 200 with the same fields as `GET /me` |
| Empty body, unknown field or empty first name | 400 |
| Not logged in | 401 |
| Email taken, if email can change | 409 |

No new table is needed.

## Watch out for

- **"Not sent" and "null" mean different things.** Leaving out `lastName` keeps it, and `null` clears it. `COALESCE($1, last_name)` can't tell them apart, so it can never clear the last name.
- **If you build the `SET` list from the request, take column names from a fixed list in your code.** Column names can't be passed as `$1`, so using the request's own keys allows SQL injection.
- **Reject unknown fields,** so `passwordHash` or `id` in the body can't reach the query.
- **The user id comes from the token,** so the URL has no id in it.
- **Set `updated_at = now()`,** and keep `deleted_at IS NULL` in the `WHERE`.

## Build steps

1. Answer the open questions, and write the answers into this file.
2. Create `modules/users/` with the same four files as `auth`, and move `GET /me` there if it lives in `auth`.
3. Write the update in the repository, returning the new row.
4. Write the validation, service and controller.
5. Add email, password or account deletion only if you decided to include them.

## Done when

- [ ] Changing only the first name leaves the last name as it was.
- [ ] `"lastName": null` clears it.
- [ ] An empty first name returns 400.
- [ ] Sending another user's `id` in the body doesn't change that user.
- [ ] `updated_at` changes and `created_at` doesn't.
- [ ] Build, lint, typecheck and test pass.
