# Chapter 3: User profile update

**Goal:** a logged-in user can see and change their own details.

**Needs:** chapter 2.

## What we discussed

You named this chapter, but we haven't discussed which details can change. This is what we do know.

**Decided**

- A profile has a first name, an optional last name and an email.
- Two active accounts can't share an email, ignoring case.
- A deleted account's email can be used again.

- `PATCH /me` changes `first_name` and `last_name` only.
- Changing email or password, and deleting your account, are not part of this chapter.
- Currency and salary are separate tables, so they are in chapter 6.

**Open questions**

None.

## Endpoint

`PATCH /me`, with only the fields to change:

```json
{ "first_name": "Sam", "last_name": null }
```

| Case | Status |
|---|---|
| Updated | 200 with the same fields as `GET /me` |
| Empty body, unknown field or empty name | 400 |
| Not logged in | 401 |

No new table is needed.

## Watch out for

- **"Not sent" and "null" mean different things.** Leaving out `last_name` keeps it, and `null` clears it. `COALESCE($1, last_name)` can't tell them apart, so it can never clear the last name.
- **If you build the `SET` list from the request, take column names from a fixed list in your code.** Column names can't be passed as `$1`, so using the request's own keys allows SQL injection.
- **Reject unknown fields,** so `passwordHash` or `id` in the body can't reach the query.
- **The user id comes from the token,** so the URL has no id in it.
- **Set `updated_at = now()`,** and keep `deleted_at IS NULL` in the `WHERE`.

## Build steps

1. Answer the open questions, and write the answers into this file.
2. Write the update in `modules/users/users.repository.ts`, returning the new row.
3. Write the validation, service and controller.

## Done when

- [x] Changing only the first name leaves the last name as it was.
- [x] `"last_name": null` clears it.
- [x] An empty first name returns 400.
- [x] Sending another user's `id` in the body doesn't change that user.
- [x] `updated_at` changes and `created_at` doesn't.
- [x] Build, lint, typecheck and test pass.
