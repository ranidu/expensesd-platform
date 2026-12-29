# Chapter 7: Expenses CRUD

**Goal:** a user can record, list, change and delete day-to-day expenses, through a separate serverless service.

**Needs:** chapters 2, 5 and 6.

We first called these "transactions". The table is `expenses`, and the service keeps the name `transactions`.

## What we discussed

**Decided**

- A separate transaction service on Lambda, using the same database as the Node app.
- The service checks the user and the category itself, without calling the Node app.
- Expenses only, with no income type.
- The columns: id, user_id, expenses_category_id, currency_id, recurring_expense_id (nullable), name, amount, transaction_date, and the three `_at` columns.
- An index on `(user_id, transaction_date)`.
- **Serverless Framework 4** deploys the service, with this setup:
  - `serverless.yml` lives in `apps/transactions`, separate from the Express API.
  - Its built-in esbuild bundles the Lambda. Nx runs lint, typecheck and tests, and builds `packages/db` before each deploy.
  - Routes use `httpApi`, the simpler and cheaper type of API Gateway.
  - The Lambda runs in the same AWS region as the Supabase project, to keep queries fast.
  - Secrets are in AWS SSM Parameter Store, never in `serverless.yml`.

**Suggested, not confirmed**

- Take the user id from the JWT, and only the category id from the request.
- A foreign key on `(expenses_category_id, user_id)`, as in chapter 5.
- `transaction_date` is a `date` with no time, so a late-night expense stays in its own month.
- Kysely for the list query if plain SQL gets messy.

I first suggested building this as a module in the Node app and moving it out later. You preferred starting with the Lambda, so this chapter does that.

**Open questions**

1. Which AWS region is the Supabase project in? The Lambda goes in the same one. Without a `region`, Serverless uses `us-east-1`.
2. Is one `dev` stage enough for now, or do you also want `prod`? A real `prod` stage should have its own database.
3. Can an expense use a different currency from the user's setting? The suggestion for the first version is no, so the service copies it from `user_configuration`.
4. What if the user hasn't chosen a currency yet?
5. Can expenses be dated in the future?
6. Should the first version show spending against the monthly limit?

## Database

New migration for `expenses`:

- `amount numeric(12,2) NOT NULL`, above 0
- `transaction_date date NOT NULL`
- `currency_id` references `currency`
- `FOREIGN KEY (expenses_category_id, user_id) REFERENCES expenses_category (id, user_id)`
- An index on `(user_id, transaction_date)`

Leave out `recurring_expense_id` for now. Its table doesn't exist until chapter 9, which adds the column.

## Endpoints (suggested)

| Endpoint | Success | Failure |
|---|---|---|
| `POST /expenses` | 201 | 400 |
| `GET /expenses?from=&to=&categoryId=&limit=&cursor=` | 200 with a page | 400 |
| `GET /expenses/:id` | 200 | 404 |
| `PATCH /expenses/:id` | 200 | 400, 404 |
| `DELETE /expenses/:id` | 204 | 404 |

All of them return 401 without a valid token.

## Setting up the service

You need an AWS account with credentials on your machine, and a Serverless account. Version 4 is [free for individuals and organizations earning up to $2M a year](https://www.serverless.com/pricing), but it needs a login. AWS costs are separate.

**1. Create the project**

```bash
pnpm nx g @nx/node:application apps/transactions --framework=none --bundler=esbuild --linter=eslint --unitTestRunner=vitest --e2eTestRunner=none
pnpm --filter @expensesd-platform/transactions add "@expensesd-platform/db@workspace:*"
pnpm --filter @expensesd-platform/transactions add -D serverless@4 @types/aws-lambda
pnpm nx sync
```

pnpm stops on `serverless`'s install script and adds a placeholder under `allowBuilds` in `pnpm-workspace.yaml`. Set `serverless: false`, then run `pnpm install` again. The script only downloads the CLI early. Without it, the CLI downloads on first use.

**2. Let Serverless do the bundling**

Serverless 4 has [esbuild built in](https://www.serverless.com/framework/docs/providers/aws/guide/building), so the generated Nx build isn't needed. Delete `src/main.ts`, and replace the whole `nx` block in `apps/transactions/package.json` with:

```json
"nx": {
  "targets": {
    "deploy": {
      "command": "serverless deploy",
      "dependsOn": ["^build", "lint", "typecheck", "test"],
      "options": { "cwd": "apps/transactions" }
    }
  }
}
```

`^build` builds `packages/db` first, because the bundle can use its compiled files. The checks matter because esbuild removes types without checking them. Nx still provides `lint`, `typecheck` and `test`.

Don't add `"type": "module"` to this `package.json`. Serverless would then build ES modules, and `pg` can fail inside an ES module bundle.

**3. Ignore the build folder before you package or deploy**

Add `.serverless` to the root `.gitignore`. That folder holds the resolved config, **including the secrets**, and this repo is public.

**4. Store the secrets**

Put each secret in AWS SSM Parameter Store as a `SecureString`, in the same region as the Lambda:

| Parameter | Value |
|---|---|
| `/expensesd/dev/database-url` | Supabase's transaction pooler string (port 6543) |
| `/expensesd/dev/jwt-key` | The shared secret or public key, as decided in chapter 2 |

Create them in the AWS console, so the values don't end up in your shell history or in a chat.

**5. Write `apps/transactions/serverless.yml`**

```yaml
service: expensesd-transactions
frameworkVersion: '4'

provider:
  name: aws
  runtime: nodejs24.x
  region: <region>            # open question 1
  stage: ${opt:stage, 'dev'}
  logRetentionInDays: 14
  environment:
    DATABASE_URL: ${ssm:/expensesd/${sls:stage}/database-url}
    JWT_KEY: ${ssm:/expensesd/${sls:stage}/jwt-key}

functions:
  expenses:
    handler: src/handler.handler
    timeout: 10
    events:
      - httpApi: POST /expenses
      - httpApi: GET /expenses
      - httpApi: GET /expenses/{id}
      - httpApi: PATCH /expenses/{id}
      - httpApi: DELETE /expenses/{id}
```

One function handles all five routes, and `event.routeKey` says which one was called. This is a suggestion: it means fewer cold starts and fewer database connections than five functions.

**6. Deploy**

```bash
pnpm --filter @expensesd-platform/transactions exec serverless login   # once
pnpm nx run @expensesd-platform/transactions:deploy
```

Also move the token check from chapter 2 into `packages/auth`, and use it in both backends.

## Watch out for

- **The foreign key accepts a deleted category.** Use the same `INSERT ... SELECT ... WHERE deleted_at IS NULL` as chapter 5, for creating and for changing the category.
- **Database connections.** Each running Lambda copy opens its own pool, so the shared `max: 5` multiplies. Make `max` configurable and use 1 here.
- **Use Supabase's transaction pooler for the Lambda** (port 6543). It doesn't support prepared statements, so don't give `pg` queries a `name`. Keep the session pooler (port 5432) for the Node app and migrations.
- **Secrets from SSM are copied into the Lambda's settings when you deploy.** Anyone who can view the function in your AWS account can read them there. After changing a parameter, deploy again.
- **Check the token in your own code.** API Gateway's built-in JWT check needs an issuer with public keys, so it can't check a token signed with a shared secret.
- **`serverless dev` uses real AWS.** It sends live calls to your machine, and deploys the stage first if it doesn't exist. For everyday work, use the tests in step 4.
- **Create the pool outside the handler,** so later calls reuse it.
- **Page with a cursor on `(transaction_date, id)`.** Many expenses share a date, so the date alone would skip or repeat rows.
- **Month filters** use `>= first day` and `< first day of next month`.
- **Two services share these tables.** When a change affects both, add the new column, deploy both, then remove the old one.

## Build steps

1. Answer the open questions, and write the answers into this file.
2. Write the migration.
3. Set up the service (parts 1 to 3 above) and create `packages/auth`.
4. Write the service and repository first, and test them without Lambda.
5. Add a thin handler that turns a Lambda event into a service call.
6. Build create, then list with filters, then the rest.
7. Set up verified SSL for the database connection. Tests against a local database won't cover this.
8. Do parts 4 to 6 above, then call the deployed URL. Ask the developer before each deploy.

## Done when

- [ ] All five endpoints work for the owner.
- [ ] A `userId` in the body is refused or ignored, and never used.
- [ ] Another user's category or a deleted category returns 400.
- [ ] An expense on the last day of a month shows in that month only.
- [ ] Paging through 25 expenses on one date returns each exactly once.
- [ ] User B can't read, change or delete user A's expenses.
- [ ] Amounts come back exactly as sent, such as `"12.30"`.
- [ ] The deployed URL returns 401 without a token, and works with one from the Node app.
- [ ] `git status` doesn't show `.serverless`, and no secret is in `serverless.yml`.
- [ ] Lint, typecheck and test pass.
