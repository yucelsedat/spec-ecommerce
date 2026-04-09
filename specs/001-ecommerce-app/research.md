# Research: E-Commerce Web Application

**Phase 0 output for**: `001-ecommerce-app`
**Date**: 2026-04-06

All technical unknowns resolved. No NEEDS CLARIFICATION items remained in the plan.

---

## Authentication Strategy

**Decision**: iron-session for session-based authentication.

**Rationale**: The user explicitly requested session-based auth. `iron-session` is a lightweight,
stateless session library that encrypts the session payload into a signed cookie — no database
session table required. It integrates cleanly with Next.js App Router API routes and middleware.
Passwords stored as bcrypt hashes (bcryptjs, cost factor 12).

**Alternatives considered**:
- NextAuth.js: More feature-rich (OAuth providers, JWT, adapters) but heavier for a pure
  email/password session flow; adds unnecessary complexity for v1.
- JWT in Authorization header: Requires client-side token management; session cookies are simpler
  and more secure against XSS for this use case.
- Database sessions (e.g., storing session rows in PostgreSQL): Adds an extra table and query per
  request; iron-session's signed-cookie approach avoids this overhead.

---

## Session Middleware for Route Protection

**Decision**: Next.js `middleware.ts` at the repo root, using `iron-session` to inspect the
session cookie and redirect unauthenticated users.

**Rationale**: Middleware runs at the edge before any page or API handler, making it the correct
enforcement point. Protected route patterns: `/cart`, `/checkout`, `/orders`, `/api/cart/*`,
`/api/orders/*`, `/admin/*`, `/api/products` (POST/PUT/DELETE only).

**Alternatives considered**:
- Per-route session checks inside each handler: Duplication-prone and easy to accidentally omit.
- Higher-order wrappers: Cleaner than per-route checks but still requires opt-in per file.

---

## Concurrency & Stock Safety

**Decision**: Optimistic locking via a `version` field on `Product`, with a database transaction
wrapping the stock decrement on order placement.

**Rationale**: The spec requires that two simultaneous purchasers of the last unit result in
exactly one success (SC-003, edge case). A transaction alone (without a check-and-decrement or
optimistic lock) can still produce a race if both transactions read stock > 0 before either writes.
Prisma supports `$transaction` with raw queries or update-where patterns for this.

**Implementation pattern**:
```
BEGIN TRANSACTION
  SELECT stock FROM products WHERE id = ? FOR UPDATE   -- row-level lock
  IF stock < quantity THEN ROLLBACK with error
  UPDATE products SET stock = stock - quantity WHERE id = ?
  INSERT INTO order_items ...
COMMIT
```

**Alternatives considered**:
- Application-level mutex: Not viable for multi-instance deployments.
- Eventual consistency / queue: Over-engineered for the stated scale of 500 concurrent users.

---

## Order Placement Atomicity

**Decision**: Single Prisma `$transaction` that atomically: decrements product stock, clears the
cart, and creates the Order + OrderItems.

**Rationale**: Constitution Principle VI requires transactions for any multi-table mutation. An
order placement touches Products (stock), CartItems (delete), Orders (insert), and OrderItems
(insert). Any partial failure must roll back all changes.

**Alternatives considered**:
- Sequential writes without transaction: Leaves orphaned cart items or missing order rows on
  partial failure.

---

## Product Snapshot on Order

**Decision**: At order creation time, copy `product.name` and `product.price` into each
`OrderItem` row. `OrderItem` has no foreign key dependency on the live product name/price fields.

**Rationale**: FR-012 and SC-004 require that historical orders are immutable with respect to
product changes. Storing the snapshot directly in `OrderItem` is the simplest approach — no
event-sourcing or audit tables required.

**Alternatives considered**:
- Store a reference to a `ProductVersion` table: Adds join complexity with no benefit for v1
  query patterns.
- Re-derive from audit log: Requires an audit system that isn't otherwise needed.

---

## Caching Strategy

**Decision**: Next.js `fetch` cache with `revalidate` for the product catalogue (ISR pattern).
No external cache layer (Redis, etc.) for v1.

**Rationale**: The product catalogue changes infrequently (only on admin writes). Next.js built-in
fetch caching (or `unstable_cache` for Prisma queries) provides sufficient performance for the
stated scale. SC-002 requires 95% of pages to load within 2 seconds — ISR with a short revalidate
window (e.g., 60s) satisfies this without infrastructure complexity.

Cache invalidation: On admin product create/update/delete, call `revalidatePath('/products')` and
`revalidatePath('/')`.

**Alternatives considered**:
- Redis: Appropriate at higher scale; premature for v1 with 500 concurrent users.
- No caching: Would hit PostgreSQL on every catalogue load; acceptable at low scale but not
  aligned with the Performance principle.

---

## Input Validation Approach

**Decision**: Zod schemas defined once in `src/lib/validation/` and reused across API route
handlers and service layer.

**Rationale**: Constitution Principle V mandates Zod (or equivalent) on every endpoint. Defining
schemas centrally ensures the API contract and service expectations stay in sync. Zod's
`.safeParse()` is used at the API boundary; validated data is passed to services as typed objects.

**Pattern**:
```typescript
// In route handler (API boundary):
const result = CreateProductSchema.safeParse(await request.json())
if (!result.success) return Response.json({ errors: result.error.flatten() }, { status: 400 })
await productService.create(result.data)  // typed, validated
```

---

## Testing Approach

**Decision**: Jest with `ts-jest` for unit tests; integration tests hit real route handlers via
`next-test-api-route-handler` or a test database with Prisma.

**Rationale**: Constitution Principle II requires integration tests against real (non-mocked)
databases. A test PostgreSQL instance (or SQLite via Prisma for CI) is used for integration tests.
Unit tests cover service layer logic with a mocked Prisma client (via `jest-mock-extended`).

**Test coverage targets**:
- Unit: All service functions, including all edge cases (stock = 0, empty cart, duplicate order)
- Integration: All API routes (happy path + error paths)

---

## Admin Role Enforcement

**Decision**: Role stored as an enum on the `User` model (`CUSTOMER` | `ADMIN`). Middleware
blocks `/admin/*` routes for non-admin sessions. API routes for mutations (POST/PUT/DELETE on
`/api/products`) check `session.user.role === 'ADMIN'` before delegating to the service.

**Rationale**: Simplest approach for a single-tenant v1 app. No RBAC library needed.

**Alternatives considered**:
- Separate admin application: Over-engineered; shared codebase is more maintainable at this scale.
- Permission bits / ACL table: Unnecessary for two roles.
