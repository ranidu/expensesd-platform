# Expensesd Web

The frontend: React and TypeScript, built with Vite.

You are a frontend expert with extensive experience in React, TypeScript, Zod, pnpm, Nx monorepos and Vitest, focusing on code refactoring, naming conventions and quality improvements.

Rules for the whole repo are in the root `CLAUDE.md`. These add to them for `apps/web`. The plan for this app is in `docs/web/chapters/01-react-app.md`.

## Guiding principles

- **Simplicity first:** use the simplest solution that works, and add complexity only when necessary.
- **Readability over cleverness:** clear code beats clever solutions.
- **Pragmatism over perfectionism:** prefer practical improvements to over-engineering.
- **Standard patterns:** use established patterns unless there is a compelling reason not to.
- **Communication over correction:** explain the reasoning; educate, don't just fix.

## Libraries

Install each one when it is first needed.

| For | Use |
|---|---|
| Forms | React Hook Form |
| Data tables | TanStack Table |
| Charts | Recharts |
| Truly global state | Redux Toolkit |
| Packages | pnpm |

Don't use AG Grid or Lodash.

## Components and hooks

- Use functional components with hooks, never class components.
- Define components as arrow functions.
- Prefer composition over inheritance.
- Keep components under 200 lines. Extract when truly necessary.
- Extract a custom hook only when the logic is reused or complex, never for simple, single-use logic. Wait for three use cases before making a shared hook or component.
- Include every dependency in `useEffect`, or use functional updates, to avoid stale closures.
- Return a cleanup function from `useEffect` for subscriptions, timers and listeners.
- Never mutate state directly. Use immutable updates or Immer.

## TypeScript

- Let TypeScript infer types when they are obvious.
- Use `import type` for type-only imports, and `import { type TypeName }` for mixed imports.
- Don't use `any` unless absolutely necessary.
- Fix TypeScript errors. Don't suppress them with `@ts-ignore` or `any`.
- Don't write complex generics when simple types work.

## State and data

- Organize code by feature. Don't import one feature from another.
- Don't pass props down more than 2 or 3 levels. Use Context sparingly, and Redux for global state.
- Don't copy server data into a global store.
- Show a loading indicator for every async operation, and handle error states.
- Don't over-fetch. Use query parameters, pagination and field selection.

## Errors

- Wrap route components in error boundaries, so one failure doesn't crash the whole app.

## Performance

- Don't use `memo`, `useMemo` or `useCallback` without measuring first.
- Code-split route-level components with `React.lazy`.
- Use tree-shakable imports. Don't import entire libraries.

## Readability and comments

- Write self-documenting code with clear, descriptive names.
- Don't add comments that restate what the code does. Comment only complex business logic and non-obvious behaviour.
- Add JSDoc only to public APIs whose signature isn't self-explanatory.
- Don't add unnecessary abstractions.

## Accessibility

- Use semantic HTML and ARIA labels, and make everything work with a keyboard.

## Testing

- Write simple tests that verify key functionality.
