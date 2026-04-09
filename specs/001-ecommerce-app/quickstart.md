# Quickstart: E-Commerce Web Application

**Branch**: `001-ecommerce-app`
**Stack**: Next.js 14 (App Router) · TypeScript · Prisma · PostgreSQL · TailwindCSS

---

## Prerequisites

- Node.js 20.x
- PostgreSQL 15 running locally (or a connection string for a hosted instance)
- `pnpm` (recommended) or `npm`

---

## Local Setup

### 1. Install dependencies

```bash
pnpm install
```

### 2. Configure environment

```bash
cp .env.example .env.local
```

Edit `.env.local`:

```env
# Database
DATABASE_URL="postgresql://user:password@localhost:5432/ecommerce_dev"

# Session (generate a strong random secret: openssl rand -base64 32)
SESSION_SECRET="replace-with-a-strong-random-secret"
SESSION_COOKIE_NAME="ecommerce-session"
```

### 3. Set up the database

```bash
# Run migrations (creates all tables)
pnpm prisma migrate dev --name init

# (Optional) Seed with sample products
pnpm prisma db seed
```

### 4. Start the development server

```bash
pnpm dev
```

Application is available at `http://localhost:3000`.

---

## Creating an Admin User

There is no self-service admin registration. To create an admin account, either:

**Option A — via seed script** (edit `prisma/seed.ts` before running):
```typescript
await prisma.user.create({
  data: {
    email: 'admin@example.com',
    passwordHash: await bcrypt.hash('admin-password', 12),
    role: 'ADMIN',
  },
})
```

**Option B — via Prisma Studio**:
```bash
pnpm prisma studio
# Navigate to User table → create or update a user's role to ADMIN
```

---

## Key Development URLs

| URL | Description |
|-----|-------------|
| `http://localhost:3000/` | Product catalogue (public) |
| `http://localhost:3000/auth/login` | Login page |
| `http://localhost:3000/auth/register` | Registration page |
| `http://localhost:3000/cart` | Shopping cart (auth required) |
| `http://localhost:3000/checkout` | Order placement (auth required) |
| `http://localhost:3000/orders` | Order history (auth required) |
| `http://localhost:3000/admin/products` | Admin product management (admin only) |

---

## Running Tests

```bash
# Unit tests (service layer, mocked Prisma)
pnpm test:unit

# Integration tests (real test database required)
DATABASE_URL="postgresql://user:password@localhost:5432/ecommerce_test" pnpm test:integration

# All tests
pnpm test
```

---

## Validating the Spec (End-to-End Smoke Test)

1. Register a new account → you should be auto-logged-in (SC-001, FR-001).
2. Browse the catalogue → all products visible (FR-003).
3. Click a product → detail page shows name, description, price, stock status (FR-004).
4. Add an in-stock product to your cart → item appears in cart (FR-005).
5. Try to add an out-of-stock product → action blocked with message (FR-006).
6. Remove an item from cart → cart updates immediately (FR-007).
7. Place an order → confirmation page with order reference shown, cart cleared (FR-010, FR-013).
8. Change the product's price via admin → revisit the order — old price is preserved (FR-012).
9. As admin: create, update, and delete a product (FR-014, FR-015, FR-016).
10. As guest: attempt to access `/cart` → redirected to login (FR-017 / middleware).

---

## Project Layout Reference

```text
src/lib/          — Prisma singleton, session config, Zod schemas
src/services/     — ALL business logic (the only layer that touches Prisma)
src/app/api/      — API route handlers (validate → call service → respond)
src/app/          — Next.js pages
src/components/   — UI components (design system primitives + domain components)
src/middleware.ts — Auth guard
tests/unit/       — Service layer unit tests
tests/integration/— API route integration tests
prisma/           — Schema, migrations, seed
```
