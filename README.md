# ShopKit — Full-Stack E-Commerce Application

A production-hardened e-commerce web application built with **Next.js 15 App Router**, **TypeScript**, **Prisma**, and **TailwindCSS**. Developed spec-by-spec using the [Specify](https://github.com/specifyapp) methodology — each feature was planned, researched, and implemented from a formal specification before a single line of code was written.

---

## Features

### Storefront
- Product listing with search and category filtering
- Product detail pages with real-time stock status (In Stock / Low Stock / Out of Stock)
- Shopping cart with quantity management and live item count
- Full checkout flow with order confirmation

### Authentication & User Profiles
- Session-based auth with `iron-session` (httpOnly cookies)
- Password hashing with `bcryptjs`
- User profile with name editing and password change
- Protected routes enforced at middleware level

### Admin Panel
- Dashboard with sales stats and low-stock alerts
- Product and category management (CRUD)
- Order management with status updates (PLACED → SHIPPED → DELIVERED)
- User management with role toggle (CUSTOMER ↔ ADMIN)

### Design System (007)
- Semantic color token system: `brand`, `success`, `warning`, `error`, `neutral`
- Inter font via `next/font/google` with zero FOUT
- Consistent component variants: Button (primary/secondary/danger/outline/ghost + sm/md/lg sizes), Badge, Input, Label
- 3-tier StockBadge logic

### Toast / Notification System (008)
- Global `ToastProvider` + `useToast` hook via React Context
- 4 variants: success, error, warning, info — all using design tokens
- Auto-dismiss (3s default), manual close, max 5 simultaneous toasts
- `aria-live="polite"` for screen reader accessibility
- `prefers-reduced-motion` support

### Production Hardening (006)
- Content Security Policy (CSP) with nonce-based script allowlist
- Security headers: HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy
- Database performance indexes on hot query paths
- Input validation with Zod on all API endpoints

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | Next.js 15 (App Router) |
| Language | TypeScript 5.x (strict mode) |
| Database ORM | Prisma 5.x |
| Database | SQLite (dev) / PostgreSQL (prod) |
| Auth | iron-session + bcryptjs |
| Styling | TailwindCSS 3.x |
| Validation | Zod 3.x |
| Testing | Jest (unit) + Playwright (E2E) |

---

## Project Structure

```
src/
├── app/                  # Next.js App Router pages & API routes
│   ├── admin/            # Admin panel (dashboard, orders, products, users)
│   ├── api/              # REST API endpoints
│   ├── auth/             # Login & register pages
│   ├── cart/             # Shopping cart
│   ├── checkout/         # Checkout flow
│   ├── orders/           # Order history
│   ├── products/         # Product detail pages
│   ├── profile/          # User profile & password change
│   └── search/           # Search results
├── components/           # React components
│   ├── admin/            # Admin-specific components
│   ├── navbar/           # Navbar, mobile drawer, search, categories menu
│   ├── product/          # Product cards, AddToCart, StockBadge
│   ├── profile/          # ProfileForm, PasswordForm
│   └── ui/               # Design system: Button, Badge, Input, Label, Toast
├── context/              # React Context providers (Cart, Toast)
├── lib/                  # Utilities: session config, Prisma client
├── middleware.ts          # Auth guards, CSP, security headers
└── services/             # Business logic layer (auth, cart, orders, products, users)

prisma/
├── schema.prisma          # Data model: User, Product, Category, Cart, Order
├── seed.ts               # Seed data (admin user + sample products)
└── migrations/            # Database migrations

specs/                    # Feature specifications (Specify methodology)
├── 001-ecommerce-app/
├── 002-admin-dashboard/
├── 005-user-profile/
├── 006-production-hardening/
├── 007-design-system/
└── 008-toast-notifications/

tests/
├── unit/                 # Jest unit tests (services + design system + toast)
└── e2e/                  # Playwright end-to-end tests (navbar)
```

---

## Getting Started

### Prerequisites

- Node.js 20.x LTS
- npm 10.x

### Installation

```bash
# Clone the repository
git clone https://github.com/YOUR_USERNAME/shopkit.git
cd shopkit

# Install dependencies
npm install

# Set up environment variables
cp .env.example .env.local
# Edit .env.local and fill in SESSION_SECRET
```

### Database Setup

```bash
# Run migrations
npx prisma migrate deploy

# Seed the database (creates admin user + sample products)
npx prisma db seed
```

**Default seed credentials:**
| Role | Email | Password |
|------|-------|----------|
| Admin | `admin@example.com` | `admin1234` |

### Development

```bash
npm run dev
# → http://localhost:3000
```

### Testing

```bash
# Unit tests (Jest)
npm test

# End-to-end tests (Playwright) — requires dev server running
npx playwright test
```

### Production Build

```bash
npm run build
npm start
```

---

## Data Model

```
User ──< Order ──< OrderItem >── Product
User ──< Cart  ──< CartItem  >── Product
Product >── Category
```

---

## API Routes

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| POST | `/api/auth/login` | — | Session login |
| POST | `/api/auth/register` | — | User registration |
| DELETE | `/api/auth/logout` | — | Session destroy |
| GET | `/api/products` | — | Product list (search, category, pagination) |
| GET | `/api/products/:id` | — | Product detail |
| GET | `/api/categories` | — | Category list |
| GET | `/api/cart` | User | Get cart with items |
| POST | `/api/cart/items` | User | Add item to cart |
| PATCH | `/api/cart/items/:id` | User | Update quantity |
| DELETE | `/api/cart/items/:id` | User | Remove item |
| GET | `/api/orders` | User | Order history |
| POST | `/api/orders` | User | Place order |
| PATCH | `/api/orders/:id` | User | Cancel order |
| PATCH | `/api/users/me` | User | Update profile |
| PATCH | `/api/users/me/password` | User | Change password |
| GET | `/api/admin/orders` | Admin | All orders |
| PATCH | `/api/admin/orders/:id` | Admin | Update order status |
| GET | `/api/admin/users` | Admin | All users |
| PATCH | `/api/admin/users/:id` | Admin | Update user role |
| POST | `/api/products` | Admin | Create product |
| PUT | `/api/products/:id` | Admin | Update product |
| DELETE | `/api/products/:id` | Admin | Delete product |

---

## Environment Variables

```bash
# .env.local

# Database (SQLite for dev, PostgreSQL for prod)
DATABASE_URL="file:./prisma/dev.db"

# Session encryption key (generate: openssl rand -base64 32)
SESSION_SECRET="replace-with-a-strong-random-secret-at-least-32-chars"

# Cookie name
SESSION_COOKIE_NAME="ecommerce-session"
```

---

## Security

- **CSP**: Nonce-based Content Security Policy; `unsafe-eval` only in dev (Next.js HMR)
- **Session**: Encrypted iron-session cookies (httpOnly, sameSite: strict)
- **Passwords**: bcryptjs with cost factor 12
- **Input validation**: Zod schemas on all mutation endpoints
- **Auth middleware**: Route-level protection for `/cart`, `/orders`, `/profile`, `/admin`

---

## Test Coverage

```
Unit Tests (Jest):   166 tests across 9 suites
E2E Tests (Playwright): 20 tests (navbar — guest, mobile, authenticated)
```

---

## Specification-Driven Development

This project was built using the **Specify** methodology. Each feature has a corresponding specification in `/specs/`:

| Spec | Feature |
|------|---------|
| 001 | E-Commerce App (product listing, cart, checkout, orders) |
| 002 | Admin Dashboard (stats, order management, user management) |
| 005 | User Profile (name editing, password change) |
| 006 | Production Hardening (CSP, security headers, DB indexes) |
| 007 | Design System (color tokens, typography, component variants) |
| 008 | Toast / Notification System (global feedback, aria-live) |

Each spec includes: `spec.md` (requirements), `plan.md` (architecture), `research.md` (decisions), `data-model.md` (entities), and `tasks.md` (implementation checklist).
