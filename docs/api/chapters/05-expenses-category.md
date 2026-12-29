# Chapter 5: Expense categories CRUD

**Goal:** a user can manage the categories inside each parent, such as "Groceries" under "Food". Expenses are recorded against these.

**Needs:** chapter 4.

## What we discussed

**Decided**

- The columns: id, user_id, expenses_parent_id, name, expense_limit, limit_type, and the three `_at` columns.
- Limits are monthly, with the same rule as chapter 4.
- A unique constraint on `(id, user_id)`, so expenses can check the owner in the same way.

**Suggested, not confirmed**

- A foreign key on `(expenses_parent_id, user_id)` that points to `expenses_parent (id, user_id)`. Postgres then refuses a category under someone else's parent.

**Open questions**

1. Can the limits of the categories add up to more than the parent's limit? If not, should the API refuse, or only warn?
2. Can a category move to another parent?
3. What happens when you delete a category that has expenses? Past expenses still need its name for reports.
4. Can two categories under one parent share a name?

Use the answers from chapter 4 for optional limits and for deleting a parent that has categories.

## Database

New migration for `expenses_category`. It has the same columns and rules as `expenses_parent`, plus:

```sql
expenses_parent_id uuid NOT NULL,
UNIQUE (id, user_id),
FOREIGN KEY (expenses_parent_id, user_id) REFERENCES expenses_parent (id, user_id)
```

Add an index on `(expenses_parent_id, user_id)`. Postgres doesn't create one for a foreign key.

## Endpoints (suggested)

| Endpoint | Success | Failure |
|---|---|---|
| `POST /expense-categories` | 201 | 400 |
| `GET /expense-categories?parentId=` | 200 with a list | 400 |
| `GET /expense-categories/:id` | 200 | 404 |
| `PATCH /expense-categories/:id` | 200 | 400, 404 |
| `DELETE /expense-categories/:id` | 204 | 404, 409 if you decide to refuse |

A parent that doesn't exist, belongs to someone else or is deleted should give the same 400.

## Watch out for

- **The foreign key accepts a deleted parent,** because the row is still there. Read the parent and insert the category in one statement:

  ```sql
  INSERT INTO expenses_category (user_id, expenses_parent_id, name, expense_limit)
  SELECT p.user_id, p.id, $3, $4
  FROM expenses_parent p
  WHERE p.id = $1 AND p.user_id = $2 AND p.deleted_at IS NULL
  FOR SHARE OF p
  RETURNING id, expenses_parent_id, name, expense_limit;
  ```

  No row back means the parent isn't usable. `FOR SHARE` makes a delete of that parent wait until the insert is finished.
- **Moving a category needs the same check** on the new parent.
- **Deleting a parent also needs care.** To refuse when it has categories, lock the parent with `SELECT ... FOR UPDATE`, count its active categories, then delete, all in one transaction. Use one client from `pool.connect()` for a transaction and release it in `finally`. Separate `pool.query` calls can use different connections.

## Build steps

1. Answer the open questions, and write the answers into this file.
2. Write the migration.
3. Create `modules/expense-categories/` with the same four files.
4. Build create with the check above, then the other endpoints.
5. Go back and finish the delete rule for parents.

## Done when

- [ ] All five endpoints work for the owner.
- [ ] Creating under another user's parent returns 400.
- [ ] Creating under a deleted parent returns 400.
- [ ] `?parentId=` returns only that parent's categories.
- [ ] Deleting a parent that has categories follows your decision.
- [ ] User B can't read, change or delete user A's categories.
- [ ] Build, lint, typecheck and test pass.
