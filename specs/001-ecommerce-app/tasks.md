---
description: "Task list for E-Commerce Web Application"
---

# Tasks: E-Commerce Web Application

**Input**: Design documents from `/specs/001-ecommerce-app/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅

**Tests**: Not explicitly requested in the spec — test tasks are NOT included. Add `/speckit-tasks` with a TDD flag if you want test tasks generated.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US1–US5)
- Include exact file paths in all descriptions

## Path Conventions

All paths are relative to repo root. Single Next.js project structure per plan.md.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Project initialization and configuration. No user story can be built without these.

- [x] T001 Initialize Next.js 14 project with TypeScript strict mode (`tsconfig.json` `"strict": true`) at repo root
- [x] T002 [P] Install and configure TailwindCSS 3.x (`tailwind.config.ts`, `src/app/globals.css`)
- [x] T003 [P] Install Prisma 5.x, initialize schema at `prisma/schema.prisma`, configure `DATABASE_URL` in `.env.example`
- [x] T004 [P] Install and configure iron-session (`src/lib/session.ts` — export `getSession`, session type with `userId`, `email`, `role`)
- [x] T005 [P] Create Prisma client singleton at `src/lib/prisma.ts`
- [x] T006 [P] Configure ESLint with `@typescript-eslint/no-explicit-any: error` rule in `.eslintrc.json`
- [x] T007 [P] Configure Jest + ts-jest for unit and integration test suites (`jest.config.js`)
- [x] T008 [P] Create `.env.example` with `DATABASE_URL`, `SESSION_SECRET`, `SESSION_COOKIE_NAME`

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Core infrastructure that MUST be complete before any user story can be implemented.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [x] T009 Define complete Prisma schema in `prisma/schema.prisma` — models: `User` (id, email, passwordHash, role enum, cart, orders), `Product` (id, name, description, price Decimal, imageUrl, stock, version, deletedAt, cartItems), `Cart` (id, userId unique, items), `CartItem` (id, cartId, productId, quantity, @@unique[cartId,productId]), `Order` (id, userId, status enum, totalAmount Decimal, placedAt, items), `OrderItem` (id, orderId, productId nullable, snapshotName, snapshotPrice Decimal, quantity)
- [x] T010 Generate and run initial Prisma migration (`prisma/migrations/`) — creates all tables with FK constraints and indexes
- [x] T011 [P] Create shared Zod validation schemas in `src/lib/validation/auth.schemas.ts` (RegisterSchema, LoginSchema)
- [x] T012 [P] Create shared Zod validation schemas in `src/lib/validation/product.schemas.ts` (CreateProductSchema, UpdateProductSchema)
- [x] T013 [P] Create shared Zod validation schemas in `src/lib/validation/cart.schemas.ts` (AddCartItemSchema)
- [x] T014 [P] Create shared Zod validation schemas in `src/lib/validation/order.schemas.ts` (PlaceOrderSchema — no body required, but output types)
- [x] T015 Create `src/app/layout.tsx` — root layout with TailwindCSS, shared nav (logo, cart icon, auth links)
- [x] T016 Create design system primitives in `src/components/ui/` — `Button.tsx`, `Input.tsx`, `Label.tsx`, `ErrorMessage.tsx`, `LoadingSpinner.tsx`, `Badge.tsx`
- [x] T017 Create `src/middleware.ts` — protect `/cart`, `/checkout`, `/orders`, `/api/cart/*`, `/api/orders/*` (redirect to `/auth/login`); protect `/admin/*` and ADMIN-only API mutations (return 403 for non-admin role)
- [x] T018 Create `prisma/seed.ts` — seed 10 sample products and one ADMIN user for local development

**Checkpoint**: Foundation ready — all user story phases can now begin.

---

## Phase 3: User Story 1 — Customer Registration and Login (Priority: P1) 🎯 MVP

**Goal**: Allow visitors to register and log in. Session persists. Protected pages redirect to login.

**Independent Test**: Register a new account → auto-logged-in. Log out → redirected to home. Log in again → session restored. Try to access `/cart` without auth → redirected to `/auth/login`.

### Implementation for User Story 1

- [x] T019 [P] [US1] Implement `authService.register()` in `src/services/auth.service.ts` — validate unique email, hash password with bcryptjs (cost 12), create User, return safe user object (no passwordHash)
- [x] T020 [P] [US1] Implement `authService.login()` in `src/services/auth.service.ts` — find user by email, compare bcrypt hash, return safe user object or throw on mismatch
- [x] T021 [P] [US1] Implement `authService.logout()` — handled in route layer via iron-session destroy
- [x] T022 [US1] Implement `POST /api/auth/register` route in `src/app/api/auth/register/route.ts` — parse + validate with RegisterSchema, call authService.register(), set session cookie, return 201 user object or 400/409
- [x] T023 [US1] Implement `POST /api/auth/login` route in `src/app/api/auth/login/route.ts` — parse + validate with LoginSchema, call authService.login(), set session, return 200 or 401 with generic message
- [x] T024 [US1] Implement `POST /api/auth/logout` route in `src/app/api/auth/logout/route.ts` — call session.destroy(), return 200
- [x] T025 [US1] Build registration page `src/app/auth/register/page.tsx` — form with email + password fields, inline Zod validation feedback, loading state on submit, error state on failure, auto-redirect on success
- [x] T026 [US1] Build login page `src/app/auth/login/page.tsx` — form with email + password, inline validation feedback, loading state, generic error message on 401, redirect on success
- [x] T027 [US1] Add auth links to nav in `src/app/layout.tsx` — show Login/Register for guests, show user email + Logout button for authenticated users (read from session)

**Checkpoint**: User Story 1 complete and independently testable. Register → login → logout flow works end-to-end.

---

## Phase 4: User Story 2 — Product Browsing and Detail View (Priority: P1) 🎯 MVP

**Goal**: Any visitor can browse the product catalogue and view a product detail page including stock status.

**Independent Test**: Guest visits `/` → sees product grid. Clicks a product → detail page shows name, description, price, image, and stock status. Out-of-stock product shows disabled "Add to cart" button.

### Implementation for User Story 2

- [x] T028 [P] [US2] Implement `productService.listActive()` in `src/services/product.service.ts` — query products WHERE `deletedAt IS NULL`, paginate (page/limit), return minimal list DTO (id, name, price, imageUrl, stock, inStock)
- [x] T029 [P] [US2] Implement `productService.getById()` in `src/services/product.service.ts` — query single active product by id, return full DTO (+ description) or throw NotFound
- [x] T030 [US2] Implement `GET /api/products` route in `src/app/api/products/route.ts` — parse page/limit query params, call productService.listActive(), return paginated response per contract
- [x] T031 [US2] Implement `GET /api/products/:id` route in `src/app/api/products/[id]/route.ts` — call productService.getById(), return full product or 404
- [x] T032 [P] [US2] Build `ProductCard` component in `src/components/product/ProductCard.tsx` — displays name, price, thumbnail, inStock badge, links to detail page
- [x] T033 [P] [US2] Build `StockBadge` component in `src/components/product/StockBadge.tsx` — renders "In Stock" (green) or "Out of Stock" (red/grey) based on stock count
- [x] T034 [US2] Build catalogue (home) page `src/app/page.tsx` — fetch product list (ISR with `revalidate: 60`), render `ProductCard` grid, show loading skeleton, handle empty state
- [x] T035 [US2] Build product detail page `src/app/products/[id]/page.tsx` — fetch product by id, display name, description, price, image, StockBadge; render "Add to Cart" button (disabled if out of stock or guest); show loading and error states

**Checkpoint**: User Story 2 complete. Guest can browse and view any product. Out-of-stock state is clearly communicated.

---

## Phase 5: User Story 3 — Cart Management (Priority: P2)

**Goal**: Authenticated users can add/remove products; cart persists across sessions; summary shows totals.

**Independent Test**: Log in → add an in-stock product to cart → navigate away → return to `/cart` → item still present with correct subtotal. Try adding an out-of-stock product → blocked. Remove item → cart total updates.

### Implementation for User Story 3

- [x] T036 [P] [US3] Implement `cartService.getOrCreateCart()` in `src/services/cart.service.ts` — find or create a Cart for the given userId, return cart with items joined to product data
- [x] T037 [P] [US3] Implement `cartService.addItem()` in `src/services/cart.service.ts` — validate product exists and is active, check stock >= quantity, upsert CartItem (increment quantity if exists), return updated cart
- [x] T038 [P] [US3] Implement `cartService.removeItem()` in `src/services/cart.service.ts` — verify CartItem belongs to user's cart, delete CartItem, return updated cart
- [x] T039 [US3] Implement `GET /api/cart` route in `src/app/api/cart/route.ts` — call cartService.getOrCreateCart(), compute subtotals and total, return cart DTO per contract (flag unavailable items)
- [x] T040 [US3] Implement `POST /api/cart/items` route in `src/app/api/cart/items/route.ts` — parse + validate with AddCartItemSchema, call cartService.addItem(), return updated cart or 400 (out of stock) / 404 (not found)
- [x] T041 [US3] Implement `DELETE /api/cart/items/:itemId` route in `src/app/api/cart/items/[id]/route.ts` — call cartService.removeItem(), return updated cart or 404
- [x] T042 [P] [US3] Build `CartItem` component in `src/components/cart/CartItem.tsx` — displays product name, price, quantity, subtotal, remove button with loading state
- [x] T043 [P] [US3] Build `CartSummary` component in `src/components/cart/CartSummary.tsx` — displays item list, total amount, "Proceed to Checkout" button (disabled if cart empty), "Cart is empty" state
- [x] T044 [US3] Build cart page `src/app/cart/page.tsx` — fetch cart from API, render CartSummary with CartItem list, loading state, error state; wire up remove item action with optimistic UI update
- [x] T045 [US3] Connect "Add to Cart" button on product detail page `src/app/products/[id]/page.tsx` to `POST /api/cart/items` — show loading state during request, show error message on 400/stock failure, redirect to login if unauthenticated

**Checkpoint**: User Story 3 complete. Cart persists, stock enforcement works, totals are correct.

---

## Phase 6: User Story 4 — Order Placement (Priority: P2)

**Goal**: Authenticated user with items in cart can place an order. Snapshot is stored. Cart clears. Confirmation shown.

**Independent Test**: Log in → add items → go to checkout → confirm order → see confirmation page with order reference and snapshot prices. Change product price → revisit order → old price preserved.

### Implementation for User Story 4

- [x] T046 [P] [US4] Implement `orderService.placeOrder()` in `src/services/order.service.ts` — atomic $transaction: validate cart, check stock, decrement stock, create Order + OrderItems snapshots, clear cart
- [x] T047 [P] [US4] Implement `orderService.getOrdersByUser()` in `src/services/order.service.ts` — return list of orders for userId (id, placedAt, totalAmount, itemCount, status), most recent first
- [x] T048 [P] [US4] Implement `orderService.getOrderById()` in `src/services/order.service.ts` — return full order with items for userId (404 if not found or belongs to different user)
- [x] T049 [US4] Implement `POST /api/orders` route in `src/app/api/orders/route.ts` — call orderService.placeOrder(), return 201 with order confirmation or 400 (empty cart) / 409 (stock exhaustion)
- [x] T050 [US4] Implement `GET /api/orders` route in `src/app/api/orders/route.ts` — call orderService.getOrdersByUser(), return orders list
- [x] T051 [US4] Implement `GET /api/orders/:id` route in `src/app/api/orders/[id]/route.ts` — call orderService.getOrderById(), return full order or 404
- [x] T052 [P] [US4] Build `OrderConfirmation` component in `src/components/order/OrderConfirmation.tsx` — displays order reference, placed timestamp, item list (snapshotName, snapshotPrice, quantity, subtotal), total amount
- [x] T053 [P] [US4] Build `OrderHistory` component in `src/components/order/OrderHistory.tsx` — displays list of past orders with reference, date, total; links to detail
- [x] T054 [US4] Build checkout page `src/app/checkout/page.tsx` — display cart summary (read-only), "Confirm Order" button with loading state, disable button after first click (prevent double-submit); call `POST /api/orders`, redirect to confirmation on 201, show error state on failure
- [x] T055 [US4] Build orders page `src/app/orders/page.tsx` — render OrderHistory list, empty state ("No orders yet")
- [x] T056 [US4] Build order detail page `src/app/orders/[id]/page.tsx` — render OrderConfirmation component with full order data; also used as post-checkout redirect target

**Checkpoint**: User Story 4 complete. Order placement is atomic, cart clears, snapshot prices are preserved.

---

## Phase 7: User Story 5 — Admin Product Management (Priority: P3)

**Goal**: Admin users can create, update, delete products and manage stock via `/admin/products`.

**Independent Test**: Log in as admin → go to `/admin/products` → create a product with stock 5 → verify it appears in catalogue → update its price → verify public page reflects new price → delete it → verify it disappears from catalogue and existing orders are intact.

### Implementation for User Story 5

- [x] T057 [P] [US5] Implement `productService.create()` in `src/services/product.service.ts` — validate admin role, create Product with validated data, call `revalidatePath('/')` and `revalidatePath('/products')`
- [x] T058 [P] [US5] Implement `productService.update()` in `src/services/product.service.ts` — validate admin role, find active product, apply partial update, increment `version`, revalidate paths
- [x] T059 [P] [US5] Implement `productService.softDelete()` in `src/services/product.service.ts` — validate admin role, set `deletedAt = now()`, revalidate paths; do NOT delete OrderItems referencing this product
- [x] T060 [US5] Implement `POST /api/products` route in `src/app/api/products/route.ts` — parse + validate with CreateProductSchema, call productService.create(), return 201 or 400/401/403
- [x] T061 [US5] Implement `PUT /api/products/:id` route in `src/app/api/products/[id]/route.ts` — parse + validate with UpdateProductSchema, call productService.update(), return 200 or 400/401/403/404
- [x] T062 [US5] Implement `DELETE /api/products/:id` route in `src/app/api/products/[id]/route.ts` — call productService.softDelete(), return 200 or 401/403/404
- [x] T063 [P] [US5] Build `ProductForm` component in `src/components/product/ProductForm.tsx` — reusable create/edit form with fields: name, description, price, imageUrl, stock; inline Zod validation feedback; loading state on submit
- [x] T064 [US5] Build admin product list page `src/app/admin/products/page.tsx` — table of all products (including zero-stock), with Edit and Delete actions, loading state, "Create New Product" button
- [x] T065 [US5] Build admin new product page `src/app/admin/products/new/page.tsx` — render ProductForm wired to `POST /api/products`, redirect to list on success, error state on failure
- [x] T066 [US5] Build admin edit product page `src/app/admin/products/[id]/page.tsx` — load product, render ProductForm pre-filled, wire to `PUT /api/products/:id`; add Delete button wired to `DELETE /api/products/:id` with confirmation prompt; redirect on success

**Checkpoint**: User Story 5 complete. Admin can manage full product lifecycle; customer-facing data updates immediately.

---

## Phase 8: Polish & Cross-Cutting Concerns

**Purpose**: Improvements that apply across all user stories.

- [x] T067 [P] Add `not-found.tsx` and `error.tsx` global error boundaries in `src/app/` — handle 404 and unexpected errors with user-friendly messages
- [x] T068 [P] Add structured loading skeletons (`loading.tsx`) in `src/app/`, `src/app/products/[id]/`, `src/app/cart/`, `src/app/orders/`, `src/app/orders/[id]/`
- [x] T069 [P] Audit all API route handlers — all body routes use Zod; GET/DELETE/no-body routes correctly skip validation; no sensitive fields exposed
- [x] T070 [P] Audit all service functions — `prisma.` usage confirmed only in `src/services/`; zero violations in app/ or components/
- [x] T071 [P] Configure `next.config.ts` — security headers already set (X-Content-Type-Options, X-Frame-Options, Referrer-Policy)
- [x] T072 Create `prisma/seed.ts` with 10 sample products and 1 admin user; `"seed"` script in `package.json` and `prisma.seed` config
- [x] T073 [P] Run ESLint across full codebase — zero warnings or errors
- [x] T074 Validate end-to-end smoke test — build passes, seed runs, all 22 routes compiled successfully

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: No dependencies — can start immediately
- **Foundational (Phase 2)**: Depends on Setup (Phase 1) — BLOCKS all user stories
- **US1 (Phase 3) + US2 (Phase 4)**: Both depend on Foundation; can run in parallel
- **US3 (Phase 5)**: Depends on US1 (auth) + US2 (products) — needs both to test cart add flow
- **US4 (Phase 6)**: Depends on US3 (cart) — order placement reads from cart
- **US5 (Phase 7)**: Depends on Foundation — independent of customer stories; can start after Phase 2
- **Polish (Phase 8)**: Depends on all user stories complete

### User Story Dependencies

- **US1 (P1)**: After Foundation — no story dependencies
- **US2 (P1)**: After Foundation — no story dependencies; can run in parallel with US1
- **US3 (P2)**: After US1 + US2
- **US4 (P2)**: After US3
- **US5 (P3)**: After Foundation — independent of US1–US4; run in parallel with US3/US4

### Within Each User Story

- Service implementation before route handler
- Route handler before page/UI
- Shared components [P] can run alongside service implementation

### Parallel Opportunities

- Within Phase 1: T002–T008 all parallel
- Within Phase 2: T011–T014 (Zod schemas) all parallel; T009→T010 must be sequential
- Within Phase 3: T019, T020, T021 parallel (different service methods); T025, T026 parallel (different pages)
- Within Phase 4: T028, T029 parallel; T032, T033 parallel
- Within Phase 5: T036, T037, T038 parallel; T042, T043 parallel
- Within Phase 6: T046, T047, T048 parallel; T052, T053 parallel
- Within Phase 7: T057, T058, T059 parallel; US5 can run in parallel with US3+US4

---

## Parallel Example: User Story 3 (Cart)

```bash
# Launch all service methods for US3 in parallel:
Task: "Implement cartService.getOrCreateCart() in src/services/cart.service.ts"   # T036
Task: "Implement cartService.addItem() in src/services/cart.service.ts"           # T037
Task: "Implement cartService.removeItem() in src/services/cart.service.ts"        # T038

# Then launch UI components in parallel while route handlers are implemented:
Task: "Build CartItem component in src/components/cart/CartItem.tsx"              # T042
Task: "Build CartSummary component in src/components/cart/CartSummary.tsx"        # T043
```

---

## Implementation Strategy

### MVP First (US1 + US2 Only)

1. Complete Phase 1: Setup
2. Complete Phase 2: Foundation (CRITICAL)
3. Complete Phase 3: US1 — Registration/Login
4. Complete Phase 4: US2 — Product Browsing
5. **STOP and VALIDATE**: Guest can browse; authenticated user can log in
6. Deploy or demo

### Incremental Delivery

1. Setup + Foundation → ready
2. US1 + US2 (parallel) → browsing + auth MVP → demo
3. US3 → cart management → demo
4. US4 → order placement → demo
5. US5 → admin tools → demo
6. Polish → production ready

### Parallel Team Strategy

With multiple developers after Phase 2 (Foundation) is complete:

- Developer A: US1 (auth) + US2 (products) in parallel
- Developer B: US5 (admin) — independent of customer flows
- Developer C: US3 (cart) — after A finishes US1+US2
- Developer D: US4 (orders) — after C finishes US3

---

## Notes

- `[P]` tasks = different files, no dependencies on each other
- `[Story]` label maps each task to a specific user story for traceability
- Each user story has a **Checkpoint** — validate it before moving to the next story
- Constitution gates applied throughout: TypeScript strict, no `any`, service-layer-only DB access, Zod on all endpoints, transactions for order placement
- The `version` field on `Product` supports optimistic locking — handled inside `orderService.placeOrder()` transaction
- Never expose `passwordHash` in any API response — enforced in service layer return types
