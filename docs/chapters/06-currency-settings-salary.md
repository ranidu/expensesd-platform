# Chapter 6: Currency, settings and salary

**Goal:** a user can choose their currency and record their salary, and a raise never changes past months.

**Needs:** chapter 2. Build it before chapter 7, because every expense stores a currency.

## What we discussed

**Decided**

- `currency` has a code, name and symbol. It has no country, since many countries can share one currency.
- `user_configuration` has one row per user and holds `currency_id`.
- Salary is in `salary_history`, not in `user_configuration`. It replaces your first idea of copying each month into an archive table.
- A salary change must not affect past records. A raise is a new row with its own `effective_from`.

**Suggested, not confirmed**

- One currency per user in the first version, used for limits and for new expenses. SGD and USD can't be added together against one limit.

**Open questions**

1. Which currencies should be in the table to start with?
2. Can a user change their currency after they have expenses? Old expenses keep their own `currency_id`, but limits would then be read in the new currency.
3. When is the `user_configuration` row created: at registration with a default currency, or when the user first chooses one?
4. Is salary the monthly amount, and is it before or after tax?
5. Can a user correct or delete an old salary row, or only add new ones?

## Database

New migration for the three tables:

- **`currency`**: `code` is text, unique, three capital letters. No `_at` columns. Add the starting rows in the migration, so every environment has them.
- **`user_configuration`**: `user_id` is unique and references `users`, and `currency_id` references `currency`.
- **`salary_history`**: `amount` is `numeric(12,2)` and above 0, `effective_from` is a `date`, and `(user_id, effective_from)` is unique.

If question 5 allows deleting, `UNIQUE (user_id, effective_from)` would block adding that date again after a soft delete. Use a partial unique index with `WHERE deleted_at IS NULL`, as `users` does. This would be a small change to the approved design.

## Endpoints (suggested)

| Endpoint | What it does |
|---|---|
| `GET /currencies` | Lists the currencies |
| `GET /me/configuration` | Returns the user's settings |
| `PUT /me/configuration` | Sets the currency |
| `GET /me/salary` | Lists the history, newest first |
| `POST /me/salary` | Adds an amount from a date, 409 if that date exists |

## Watch out for

- **Do trap 2 in the overview first.** `effective_from` is the first `date` column, and without the fix it can move to the day before.
- **Salary for a given month** is the latest row that started on or before the end of that month:

  ```sql
  SELECT amount, currency_id
  FROM salary_history
  WHERE user_id = $1
    AND deleted_at IS NULL
    AND effective_from < ($2::date + interval '1 month')
  ORDER BY effective_from DESC
  LIMIT 1;
  ```

  `$2` is the first day of the month. If a raise starts mid-month, this uses the new salary for the whole month, so check that you want that.
- **`PUT /me/configuration` can use `INSERT ... ON CONFLICT (user_id) DO UPDATE`,** so it works whether or not the row exists. Set `updated_at` in the update part.
- **Salary is private.** Don't log request bodies here.

## Build steps

1. Answer the open questions, and write the answers into this file.
2. Add the date parser in `packages/db`, with a test.
3. Write the migration with the starting currencies.
4. Build the currency list and the settings.
5. Build the salary history.

## Done when

- [ ] A user can set a currency, and setting it again doesn't create a second row.
- [ ] A currency that doesn't exist returns 400.
- [ ] With 1000 from January and 1200 from March, February gives 1000 and March gives 1200.
- [ ] A date sent as `2027-01-01` comes back as `2027-01-01`.
- [ ] Users can't see each other's salary or settings.
- [ ] Build, lint, typecheck and test pass.
