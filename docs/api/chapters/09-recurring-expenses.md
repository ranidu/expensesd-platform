# Chapter 9: Recurring expenses and the scheduled job

**Goal:** costs that repeat, such as rent, are added to `expenses` automatically, and changing the amount never changes past months.

**Needs:** chapter 7.

## What we discussed

**Decided**

- `recurring_expenses` holds the template. A scheduled job copies it into `expenses`.
- The copied row keeps its own amount. If rent goes from 1000 to 1500, last month still says 1000.
- `expenses.recurring_expense_id` records which template made the row. It is empty for expenses typed in by hand.
- A unique constraint on `(recurring_expense_id, transaction_date)`, so running the job twice can't add the same cost twice.
- The columns: id, user_id, expenses_category_id, currency_id, name, amount, frequency, next_run_date, end_date (nullable), and the three `_at` columns.
- EventBridge starts the job directly, with one schedule in total and no SQS.

**Suggested, not confirmed**

- Run the job every day instead of at month end.
- Add a `day_of_month` column. It isn't in the approved diagram.
- Build this after expenses work, as a second Lambda. The simplest place is a second function in the `serverless.yml` from chapter 7, so both share one setup and one deploy.

**Open questions**

1. **Month end or daily?** You asked for a job at the end of each month. I suggested daily, for two reasons: rent due on the 1st shows up on the 1st instead of weeks later, and a failed run is picked up the next day. The job below works for both, and only the schedule changes.
2. If it runs at month end, does it add the costs of the month that is ending, or of the next one? The job below adds the month that is ending.
3. Which frequencies are needed: only monthly, or weekly and yearly too?
4. Do you agree to add `day_of_month`?
5. Whose time zone decides what "today" is?
6. If a template starts in the past, should it add the missed months?
7. What happens to a template whose category is deleted?
8. Is this part of the first version, or does it come after?

## Database

One migration that:

1. Creates `recurring_expenses`, with the same category foreign key and amount rules as `expenses`, plus `UNIQUE (id, user_id)`.
2. Adds the link to `expenses`:

   ```sql
   ALTER TABLE expenses
     ADD COLUMN recurring_expense_id uuid,
     ADD CONSTRAINT expenses_recurring_fk
       FOREIGN KEY (recurring_expense_id, user_id)
       REFERENCES recurring_expenses (id, user_id),
     ADD CONSTRAINT expenses_recurring_date_key
       UNIQUE (recurring_expense_id, transaction_date);
   ```

Typed-in expenses leave the column empty, and Postgres doesn't treat empty values as duplicates, so they are never blocked. `UNIQUE (id, user_id)` on the template is an addition to the approved design, so that the link checks the owner too.

## Part 1: managing templates

Suggested: the same five endpoints as the other chapters, at `/recurring-expenses`. Decide whether they live in the Node app or in the transaction service.

## Part 2: the job

```
EventBridge Scheduler ──> Lambda ──> Postgres
```

**When the job runs** is set in EventBridge. **When each cost is due** is `next_run_date` in the database. Adding or changing a template never touches AWS.

Each run, for each template, in one database transaction:

1. Pick active templates where `next_run_date` is today or earlier and not after `end_date`. Lock them with `FOR UPDATE SKIP LOCKED`, so two runs can't work on the same one.
2. Insert into `expenses`, with `transaction_date` set to `next_run_date`, not to today.
3. Use `ON CONFLICT (recurring_expense_id, transaction_date) DO NOTHING`.
4. Move `next_run_date` forward. Repeat while it is still due.

| Choice | Schedule |
|---|---|
| Daily at 1 AM | `cron(0 1 * * ? *)` |
| Last day of the month at 11 PM | `cron(0 23 L * ? *)` |

With Serverless Framework, the function goes under `functions` in `serverless.yml`:

```yaml
  recurringJob:
    handler: src/recurring-job.handler
    timeout: 60
    events:
      - schedule:
          method: scheduler
          rate: cron(0 1 * * ? *)    # open question 1
          timezone: <time zone>      # open question 5
```

`method: scheduler` is needed. Without it, Serverless creates an older kind of EventBridge rule that runs in UTC and doesn't accept a time zone.

## Watch out for

- **Month ends drift.** January 31 plus one month is February 28, and one more month gives March 28, not March 31. With `day_of_month = 31`, work out each date from the original day and use the month's last day when it is shorter.
- **Read past amounts only from `expenses`.** Joining to the template would show 1500 for a month that cost 1000.
- **If a user deletes a copied expense, it stays deleted.** The row is still in the table, so the unique constraint stops the job from adding it again.
- **Deleting a template** sets `deleted_at`. The job then skips it, and old expenses still point to a real row.
- **One bad template shouldn't stop the others.** Use one transaction per template, and log the ones that fail.
- **Lambda retries a failed scheduled run twice by default.** That is safe here, because running it again adds nothing twice.
- **Pass "today" into the job as a value,** so tests can use any date.

## Build steps

1. Answer the open questions, and write the answers into this file.
2. Write the migration.
3. Build the template endpoints.
4. Write the function that finds the next date, with tests for month ends and leap years.
5. Write the job as a plain function, and test it locally with different dates.
6. Add the Lambda handler and the schedule to `serverless.yml`, then deploy.

## Done when

- [ ] Running the job twice on one day adds each cost once.
- [ ] If the job misses three due months, the next run adds all three with the right dates.
- [ ] After rent changes from 1000 to 1500, last month still shows 1000 and the next one shows 1500.
- [ ] A template for the 31st gives January 31, February 28 and March 31.
- [ ] Nothing is added after `end_date` or for a deleted template.
- [ ] Deleting a copied expense and running the job again doesn't bring it back.
- [ ] Build, lint, typecheck and test pass.
