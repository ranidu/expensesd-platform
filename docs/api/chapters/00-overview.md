# Overview

Read this before any chapter. It holds what applies to all of them.

## How to use these files

Copy `CLAUDE.md` and the `docs/` folder into the root of the repo. Claude Code reads `CLAUDE.md` at the start of every session. Then work through one chapter at a time, in a new session:

> Read docs/api/chapters/01-registration.md. Ask me its open questions, then write build step 1 and stop so I can review it.

## What we are building

An app to record day-to-day expenses, group them into categories with monthly limits, and handle costs that repeat. The first version covers capturing the data: registration, login, categories and transactions.

```
React app ──┬──> Node app (Express)       auth, profile, categories ──┐
            └──> Transactions (Lambda)    expenses ───────────────────┴──> one Postgres (Supabase)
```

## Chapters

| # | Chapter | Where the code goes | Status when written |
|---|---|---|---|
| 1 | [Registration](01-registration.md) | `apps/api` | Built, not yet run against a real database |
| 2 | [Login](02-login.md) | `apps/api` | Built, not yet run against a real database |
| 3 | [User profile update](03-user-profile.md) | `apps/api` | Built, not yet run against a real database |
| 4 | [Parent categories CRUD](04-expenses-parent.md) | `apps/api` | Not started |
| 5 | [Expense categories CRUD](05-expenses-category.md) | `apps/api` | Not started |
| 6 | [Currency, settings and salary](06-currency-settings-salary.md) | `apps/api` | Not started |
| 7 | [Expenses CRUD](07-expenses.md) | `apps/transactions` (Lambda) | Not started |
| Web 1 | [React app](../../web/chapters/01-react-app.md) | `apps/web` | Not started |
| 9 | [Recurring expenses and the scheduled job](09-recurring-expenses.md) | API and a second Lambda | Not started |

Chapters 1 to 3 are built; the other API chapters have not been started.

Chapters 1 to 4 are in the order you gave. Chapters 5 to 9 are placed by what depends on what: expenses need a category and a currency, and recurring expenses need expenses.

## Decided

- Backend in Node.js, frontend in React, database in Postgres.
- One Nx monorepo with pnpm, instead of three repos.
- A Node app for everything except transactions, and a separate serverless transaction service.
- Serverless Framework 4 to deploy the transaction service. The setup is in chapter 7.
- One shared database for both, hosted on Supabase for now because RDS is expensive.
- The tables below.
- Changing a salary or a recurring amount must not change past records.
- Limits are monthly.
- `expenses` holds day-to-day expenses only, so there is no income type.

## Suggested, not confirmed

- **Plain `pg` with no ORM,** to practise SQL. If the filters in chapter 7 get messy, add Kysely there. You asked about ORMs and haven't picked an answer.
- **JWT login,** so the Lambda can check a user without calling the Node app. See chapter 2.
- **Zod** for request validation.
- **Later packages:** `packages/auth` for checking tokens in both backends, and `packages/schemas` for validation shared with React. Create each one when a second app needs it.

## Tables

You approved this design. Every table except `currency` also has `created_at`, `updated_at` and `deleted_at`.

| Table | Columns | Constraints |
|---|---|---|
| `users` | id, first_name, last_name, email, password_hash | unique `lower(email)` where not deleted |
| `user_configuration` | id, user_id, currency_id | unique `user_id` |
| `salary_history` | id, user_id, currency_id, amount, effective_from | unique `(user_id, effective_from)` |
| `currency` | id, code, name, symbol | unique `code` |
| `expenses_parent` | id, user_id, name, expense_limit, limit_type | unique `(id, user_id)` |
| `expenses_category` | id, user_id, expenses_parent_id, name, expense_limit, limit_type | unique `(id, user_id)` |
| `recurring_expenses` | id, user_id, expenses_category_id, currency_id, name, amount, frequency, next_run_date, end_date (nullable) | |
| `expenses` | id, user_id, expenses_category_id, currency_id, recurring_expense_id (nullable), name, amount, transaction_date | unique `(recurring_expense_id, transaction_date)`, index `(user_id, transaction_date)` |

Write each table's migration in the chapter that first needs it, not all at once.

**For every new table**

- `id uuid PRIMARY KEY DEFAULT gen_random_uuid()` and `timestamptz` for the `_at` columns, as in `users`.
- `ENABLE ROW LEVEL SECURITY` with no policies. This stops Supabase's public API from reading the table. The Node app still works when it connects as the table owner.
- Money is `numeric`, never float. `numeric(12,2)` is a suggestion.
- A "down" section that undoes everything in "up".

## Traps that affect several chapters

These were checked against a local Postgres 16 with the versions in this repo.

1. **A foreign key doesn't notice a soft delete.** The deleted row is still there, so Postgres accepts a new expense in a deleted category. Check `deleted_at IS NULL` on the parent row when you insert or move a child.
2. **`pg` turns a `date` into a JavaScript `Date`.** In Singapore, `2027-01-01` came back as `2026-12-31T16:00:00.000Z`. Before chapter 6, add `types.setTypeParser(1082, (value) => value)` in `packages/db` (`types` comes from `pg`), so dates stay as `YYYY-MM-DD` strings.
3. **`pg` returns `numeric` as a string,** such as `"12.30"`. Keep it as a string, and do sums in SQL.
4. **An id that isn't a UUID makes Postgres throw `22P02`,** which becomes a 500. Validate ids before the query.

## Tests

Suggested, not confirmed: Vitest with `supertest` in `apps/api`, against a separate local Postgres in Docker.

Nx loads the root `.env` for tests too, so without another file **your tests would run against whatever `.env` points at, including Supabase**. Create `.env.test` in the repo root with the local `DATABASE_URL`. Nx uses it for the `test` target ahead of `.env`, and `.gitignore` already covers it.

The `e2e` target starts the API with the normal `.env`, so don't write end-to-end tests that create data until that is changed.

## Not planned yet

Hosting for the Node app and the React app, CI and rate limiting haven't been discussed in detail. The Lambda's deployment is in chapter 7. Before the first deploy of either backend, set up verified SSL for the database connection and limit login attempts.
