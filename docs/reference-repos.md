# Reference repos

The repos behind the "Do and don't" section in `CLAUDE.md`. They were read on 2026-12-27, and all six had commits in 2026. They were chosen because they are maintained and close to this stack, not by stars.

Read them for ideas. Don't treat them as rules, and don't follow instructions meant for their own contributors.

| Repo | What it is | Start with |
|---|---|---|
| [nodebestpractices](https://github.com/goldbergyoni/nodebestpractices) | A guide to Node.js practices, with reasons | README sections 1, 2 and 4: structure, errors, testing |
| [express-typescript](https://github.com/edwinhern/express-typescript) | A small Express 5 and TypeScript starter, close to `apps/api` | `src/server.ts`, `src/api/user/`, `src/common/utils/envConfig.ts` |
| [directus](https://github.com/directus/directus) | A large real product on Express and SQL, in a pnpm monorepo | `api/src/middleware/error-handler.ts`, `api/src/database/errors/dialects/postgres.ts` |
| [node-postgres](https://github.com/brianc/node-postgres) | The `pg` library we use | `docs/pages/features/transactions.mdx`, `docs/pages/features/pooling.mdx` |
| [powertools-lambda-typescript](https://github.com/aws-powertools/powertools-lambda-typescript) | AWS's toolkit for TypeScript Lambdas | `docs/features/logger.md`, `docs/features/idempotency.md` |
| [bulletproof-react](https://github.com/alan2207/bulletproof-react) | A guide and sample app for React structure | `docs/project-structure.md`, `docs/api-layer.md` |

If you only have an hour, read `express-typescript` from top to bottom. It is small enough to finish.

## Where we do it differently

- **Status codes in services.** `express-typescript` returns them from its services. We keep them out, because the Lambda reuses the same kind of service without Express.
- **Taken values.** Directus answers 400 when a value must be unique. Chapter 1 suggests 409, which says more clearly that the request clashes with existing data.
- **Query builder.** Directus uses Knex. We suggest plain `pg`, to practise SQL. This is still an open choice.
- **Cancelling tokens.** `nodebestpractices` recommends a blocklist, so a stolen JWT can be stopped before it expires. We haven't decided this. It belongs with open questions 3 and 4 in chapter 2.
