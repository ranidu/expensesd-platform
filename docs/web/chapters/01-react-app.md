# Web chapter 1: React app

**Goal:** screens for everything built so far.

**Needs:** API chapters 1 to 7. You can also build each screen right after its API chapter.

## What we discussed

**Decided**

- React, in the same monorepo.
- The app calls the Node app for most things and the transaction service for expenses.
- React Hook Form for forms, TanStack Table for data tables, Recharts for charts and Redux Toolkit for truly global state. See `apps/web/CLAUDE.md`.
- No AG Grid and no Lodash.

**Suggested, not confirmed**

- Create `apps/web` only once registration and login work, so the backend practice comes first.
- Vite as the bundler.
- `packages/schemas` for validation and types shared with the backends.
- Nx import rules, so the React app can never import `db` or `auth`.

**Open questions**

1. Which libraries for routing, server data, components and styling?
2. Where will it be hosted? This decides the domains, and so affects cookies and CORS.
3. Is this for a phone, a desktop or both?
4. Does the first version need a dashboard, or only forms and lists?

## Screens (suggested)

| Screen | Uses chapter |
|---|---|
| Register, log in | 1, 2 |
| Profile | 3 |
| Parents and their categories, on one page | 4, 5 |
| Settings: currency and salary | 6 |
| Expense list with filters, and a form to add or edit | 7 |

## Setting up

```bash
pnpm nx add @nx/react
pnpm nx g @nx/react:app apps/web --bundler=vite
```

Then tag each project and set the import rules in ESLint:

| Tag | Projects | Can import |
|---|---|---|
| `scope:web` | `web` | `web`, `shared` |
| `scope:server` | `api`, `transactions`, `db`, `auth` | `server`, `shared` |
| `scope:shared` | `schemas` | `shared` |

## Watch out for

- **Two backends mean two base URLs.** Keep them in config, and use one small API client that adds the login and handles a 401 in one place.
- **CORS must be set on both backends.** With cookies, name the exact origin, because `*` isn't allowed. For the Lambda, set it under `provider.httpApi.cors` in `serverless.yml`.
- **Everything in the browser bundle is public,** including `VITE_` variables. Never put the database URL or the JWT secret there.
- **Amounts are strings.** Format them for display, but don't add them up as JavaScript numbers.
- **`new Date('2027-01-01')` is midnight UTC,** so it can show the previous day west of UTC. Treat it as a plain date.
- **Hiding a button isn't security.** The API must still refuse the request.

## Build steps

1. Answer the open questions, and write the answers into this file.
2. Create the app, the tags and the import rules. Check that importing `db` from `web` fails lint.
3. Build the API client, then register and log in.
4. Protect the other pages.
5. Build the remaining screens in table order.

## Done when

- [ ] A new user can register, log in, set a currency, add a parent and a category, and record an expense.
- [ ] Field errors from the API show next to the right field.
- [ ] An expired login sends the user to the login page.
- [ ] Every list has loading, empty and error states.
- [ ] Forms work with a keyboard, and every input has a label.
- [ ] Lint fails if `web` imports `db`.
- [ ] Build, lint, typecheck and test pass.
