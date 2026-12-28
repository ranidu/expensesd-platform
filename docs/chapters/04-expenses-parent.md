# Chapter 4: Parent categories CRUD

**Goal:** a user can create, list, change and delete their own top-level expense groups, such as "Food" or "Home".

**Needs:** chapter 2.

I read "expenses parent" as the `expenses_parent` table in the approved diagram. Each one holds several `expenses_category` rows, such as "Groceries" under "Food".

## What we discussed

**Decided**

- The columns: id, user_id, name, expense_limit, limit_type, and the three `_at` columns.
- Each parent belongs to one user.
- Limits are monthly.
- A unique constraint on `(id, user_id)`, so that a category's foreign key can also check the owner.
- Deleting sets `deleted_at` and keeps the row.

Your diagram listed day, weekly and monthly for `limit_type`. You then said limits are monthly, and approved a design note that allows only `monthly` at first.

**Suggested, not confirmed**

- Don't store "spent so far". Add up that month's expenses when you need it, so it can't go out of date.
- Changing a limit also changes how past months are judged. Accept that in the first version.

**Open questions**

1. Is the limit optional?
2. Can one user have two parents with the same name?
3. What happens when you delete a parent that still has categories? Refusing with a 409 is the safest start. The other choice is to delete its categories too.
4. Do new users start with some ready-made parents, or an empty list?

## Database

New migration for `expenses_parent`:

| Column | Type | Rule |
|---|---|---|
| user_id | uuid | not null, references `users(id)` |
| name | text | not null |
| expense_limit | numeric(12,2) | above 0, nullable if question 1 is yes |
| limit_type | text | not null, default `monthly`, check that only `monthly` is allowed |

Also add `UNIQUE (id, user_id)`, an index on `user_id`, and row level security. A text column with a check is easier to extend later than a Postgres enum.

The limit has no currency of its own. It uses the user's currency from chapter 6.

## Endpoints (suggested)

| Endpoint | Success | Failure |
|---|---|---|
| `POST /expense-parents` | 201 | 400 |
| `GET /expense-parents` | 200 with a list | |
| `GET /expense-parents/:id` | 200 | 404 |
| `PATCH /expense-parents/:id` | 200 | 400, 404 |
| `DELETE /expense-parents/:id` | 204 | 404, 409 as decided |

All of them return 401 without a valid login.

## Watch out for

- **Put `user_id = $n AND deleted_at IS NULL` in every query,** not in a check afterwards. If no row comes back, return 404.
- **Return 404, not 403, for another user's row,** so you don't reveal that the id exists.
- **`expense_limit` comes back from `pg` as a string.** Keep it as a string in the response.
- **PATCH follows chapter 3:** a missing field stays, and `null` clears the limit.

## Build steps

1. Answer the open questions, and write the answers into this file.
2. Write and run the migration on your local database first.
3. Create `modules/expense-parents/` with the same four files.
4. Build create and list, then get, update and delete.
5. Write the tests with two users from the start.

You can't test question 3 until categories exist, so finish that rule in chapter 5.

## Done when

- [ ] All five endpoints work for the owner.
- [ ] User B gets 404 when reading, changing or deleting user A's parent.
- [ ] User B's list never shows user A's rows.
- [ ] A deleted parent is gone from the list, and its row is still in the table.
- [ ] A limit of `0`, `-5` or `"abc"` returns 400.
- [ ] An id that isn't a UUID doesn't return 500.
- [ ] Build, lint, typecheck and test pass.
