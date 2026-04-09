---
description: "Task list for Admin Dashboard & Analytics"
---

# Tasks: Admin Dashboard & Analytics

**Input**: Design documents from `/specs/002-admin-dashboard/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/ ✅

**Tests**: Not explicitly requested in the spec — test tasks are NOT included.

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no dependencies)
- **[Story]**: Which user story this task belongs to (US6–US8)
- Include exact file paths in all descriptions

## Path Conventions

All paths are relative to repo root. Mevcut Next.js App Router yapısına uygun.

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Tüm user story'lerin paylaştığı Zod schema'ları ve admin layout. US6–US8 bağımsız olarak implemente edilebilmesi için önce bu phase tamamlanmalı.

- [ ] T001 Create shared Zod validation schemas in `src/lib/validation/admin.schemas.ts` — `OrderStatusUpdateSchema` (`status: z.enum(["PLACED","SHIPPED","DELIVERED"])`), `UserRoleUpdateSchema` (`role: z.enum(["CUSTOMER","ADMIN"])`), export inferred input types
- [ ] T002 [P] Create shared admin layout in `src/app/admin/layout.tsx` — renders a persistent side-nav with links: Dashboard (`/admin`), Products (`/admin/products`), Orders (`/admin/orders`), Users (`/admin/users`); wraps `{children}` in a two-column layout (nav + content area); no auth check needed (middleware already enforces ADMIN)

**Checkpoint**: Foundation ready — US6, US7, US8 phases can now begin.

---

## Phase 2: User Story 6 — Admin Overview Dashboard (Priority: P1) 🎯 MVP

**Goal**: Admin `/admin`'e gittiğinde uygulama geneli metrikler (ürün sayısı, sipariş sayısı, toplam gelir, düşük stok uyarıları, son 5 sipariş) görür.

**Independent Test**: Admin olarak giriş → `/admin` → ürün sayısı, sipariş sayısı ve gelir rakamları seed verisiyle eşleşiyor; stok < 5 ürün listelenmiş.

### Implementation for User Story 6

- [ ] T003 [P] [US6] Implement `getDashboardStats()` in `src/services/analytics.service.ts` — prisma.$transaction ile tek round-trip: `product.count({ where: { deletedAt: null } })`, `order.aggregate({ _count: true, _sum: { totalAmount: true } })`, `product.findMany({ where: { deletedAt: null, stock: { lt: 5 } }, select: { id, name, stock }, orderBy: { stock: 'asc' } })`, `order.findMany({ take: 5, orderBy: { placedAt: 'desc' }, include: { user: { select: { email: true } } } })`; return `DashboardStatsDTO` (prices as `toFixed(2)` strings, dates as ISO strings)
- [ ] T004 [P] [US6] Build `DashboardStats` component in `src/components/admin/DashboardStats.tsx` — props: `{ productCount: number; orderCount: number; totalRevenue: string }`; renders 3 stat cards with label + value using Tailwind (bg-white, shadow, rounded); no client-side state needed (pure presentational)
- [ ] T005 [P] [US6] Build `LowStockAlert` component in `src/components/admin/LowStockAlert.tsx` — props: `{ products: { id: string; name: string; stock: number }[] }`; if empty renders nothing; otherwise renders a warning list with product name and stock count; uses yellow/amber color scheme from Tailwind
- [ ] T006 [US6] Implement `GET /api/admin/stats` route in `src/app/api/admin/stats/route.ts` — read session from cookies, verify `user.role === "ADMIN"` (401/403 if not), call `getDashboardStats()`, return 200 JSON; no request body → no Zod validation needed
- [ ] T007 [US6] Build admin dashboard page in `src/app/admin/page.tsx` — Server Component with `force-dynamic`; read session server-side (getIronSession), 401/redirect if not admin; fetch stats directly via `getDashboardStats()` (no HTTP call from server); render `DashboardStats`, `LowStockAlert`, and a "Recent Orders" table showing last 5 orders (id truncated, userEmail, totalAmount, status, placedAt); link each row to `/admin/orders/:id`

**Checkpoint**: User Story 6 complete. `/admin` sayfası metrikleri gösteriyor, seed verisiyle test edilebilir.

---

## Phase 3: User Story 7 — Admin Sipariş Yönetimi (Priority: P2)

**Goal**: Admin tüm kullanıcıların siparişlerini görebilir, sipariş detayına bakabilir ve durum güncelleyebilir (PLACED → SHIPPED → DELIVERED).

**Independent Test**: Admin → `/admin/orders` → tüm siparişler listeleniyor → bir sipariş seç → durumu "SHIPPED" yap → değişiklik kaydedildi; müşterinin `/orders/:id` sayfasında yeni durum görünüyor.

### Implementation for User Story 7

- [ ] T008 [P] [US7] Add `getAllOrders()` and `updateOrderStatus()` to `src/services/order.service.ts` — `getAllOrders()`: `prisma.order.findMany({ take: 50, orderBy: { placedAt: 'desc' }, include: { user: { select: { email: true } }, _count: { select: { items: true } } } })`, return `AdminOrderSummaryDTO[]`; `updateOrderStatus(orderId, status)`: `prisma.order.update({ where: { id: orderId }, data: { status } })`, throw `OrderNotFoundError` if not found, return updated `AdminOrderSummaryDTO`
- [ ] T009 [P] [US7] Build `AdminOrderTable` component in `src/components/admin/AdminOrderTable.tsx` — props: `{ orders: AdminOrderSummaryDTO[] }`; renders a table with columns: Order ID (truncated, links to `/admin/orders/:id`), Customer Email, Items, Total, Status (`Badge` component), Date; "No orders yet" empty state
- [ ] T010 [US7] Implement `GET /api/admin/orders` route in `src/app/api/admin/orders/route.ts` — verify ADMIN role (401/403), call `getAllOrders()`, return 200 JSON array
- [ ] T011 [US7] Implement `PATCH /api/admin/orders/[id]` route in `src/app/api/admin/orders/[id]/route.ts` — verify ADMIN role; `params` as Promise (Next.js 15); parse + validate body with `OrderStatusUpdateSchema` (400 on failure); call `updateOrderStatus(id, status)`; catch `OrderNotFoundError` → 404; return 200 with updated order
- [ ] T012 [US7] Build admin orders list page in `src/app/admin/orders/page.tsx` — Server Component, `force-dynamic`; session check + redirect; call `getAllOrders()` directly; render `AdminOrderTable`; "Create test order" hint in empty state
- [ ] T013 [US7] Build admin order detail page in `src/app/admin/orders/[id]/page.tsx` — Server Component, `force-dynamic`; `params` as Promise; session check; call `getOrderById` with a bypass for userId check (admin sees all orders — add optional `isAdmin?: boolean` param or new `getOrderByIdAdmin(orderId)` function to order.service.ts); render order items table + status update form (Client Component dropdown + Save button calling `PATCH /api/admin/orders/:id`); redirect to `/admin/orders` on success

**Checkpoint**: User Story 7 complete. Admin tüm siparişleri görebiliyor ve durum güncelleyebiliyor.

---

## Phase 4: User Story 8 — Admin Kullanıcı Yönetimi (Priority: P3)

**Goal**: Admin tüm kayıtlı kullanıcıları görebilir ve rol değiştirebilir (CUSTOMER ↔ ADMIN). Kendi rolünü değiştirmeye çalışırsa hata alır.

**Independent Test**: Admin → `/admin/users` → kullanıcı listesi görünüyor → bir kullanıcıya ADMIN rol ver → o kullanıcı `/admin`'e erişebiliyor → admin kendi rolünü değiştirmeye çalışır → hata mesajı görünür.

### Implementation for User Story 8

- [ ] T014 [P] [US8] Create `src/services/user.service.ts` — `getAllUsers()`: `prisma.user.findMany({ select: { id, email, role, createdAt, _count: { select: { orders: true } } }, orderBy: { createdAt: 'desc' } })`, return `AdminUserDTO[]` (no passwordHash); `updateUserRole(requestingUserId, targetUserId, role)`: throw `SelfRoleChangeError` if `requestingUserId === targetUserId`, `prisma.user.update({ where: { id: targetUserId }, data: { role } })`, throw `UserNotFoundError` if not found; export `UserNotFoundError` and `SelfRoleChangeError` classes
- [ ] T015 [P] [US8] Build `AdminUserTable` component in `src/components/admin/AdminUserTable.tsx` — Client Component; props: `{ users: AdminUserDTO[]; currentUserId: string }`; renders table with columns: Email, Role (`Badge`), Orders, Joined Date, Actions; "Change Role" button per row (disabled for current user with tooltip "Cannot change own role"); clicking calls `PATCH /api/admin/users/:id` with `{ role }` toggle (CUSTOMER→ADMIN or ADMIN→CUSTOMER); updates local state on success; shows error message on failure
- [ ] T016 [US8] Implement `GET /api/admin/users` route in `src/app/api/admin/users/route.ts` — verify ADMIN role (401/403), call `getAllUsers()`, return 200 JSON array
- [ ] T017 [US8] Implement `PATCH /api/admin/users/[id]` route in `src/app/api/admin/users/[id]/route.ts` — verify ADMIN role; `params` as Promise; parse + validate body with `UserRoleUpdateSchema` (400 on failure); call `updateUserRole(session.user.id, params.id, role)`; catch `SelfRoleChangeError` → 400 `{ error: "Cannot change your own role" }`; catch `UserNotFoundError` → 404; return 200 with updated user
- [ ] T018 [US8] Build admin users page in `src/app/admin/users/page.tsx` — Server Component, `force-dynamic`; session check; call `getAllUsers()` directly; pass `currentUserId={session.user.id}` to `AdminUserTable`

**Checkpoint**: User Story 8 complete. Admin kullanıcı listesi ve rol yönetimi çalışıyor.

---

## Phase 5: Polish & Cross-Cutting Concerns

**Purpose**: Admin sayfaları için eksik loading/error boundary'ler ve final build/lint doğrulaması.

- [ ] T019 [P] Add `src/app/admin/loading.tsx` — LoadingSpinner centered in `flex justify-center py-20` (mevcut kalıpla aynı)
- [ ] T020 [P] Add `src/app/admin/error.tsx` — `"use client"`, `error` + `reset` props, `console.error` in `useEffect`, "Something went wrong" mesajı + "Try again" butonu (mevcut `src/app/error.tsx` ile aynı kalıp)
- [ ] T021 Run `npm run lint` (0 hata), `npm run build` (tüm yeni route'lar compile, `no-explicit-any` ihlali yok), `npm run seed` + `npm run dev` ile quickstart.md akışlarını manuel doğrula

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Bağımlılık yok — hemen başlanabilir
- **US6 (Phase 2)**: Phase 1'e bağımlı (`admin.schemas.ts` T001, admin `layout.tsx` T002)
- **US7 (Phase 3)**: Phase 1'e bağımlı; US6'dan bağımsız — paralel yürütülebilir
- **US8 (Phase 4)**: Phase 1'e bağımlı; US6 ve US7'den bağımsız — paralel yürütülebilir
- **Polish (Phase 5)**: Tüm user story'ler tamamlandıktan sonra

### User Story Dependencies

- **US6 (P1)**: Phase 1 sonrası — bağımsız
- **US7 (P2)**: Phase 1 sonrası — US6'dan bağımsız (paralel koşabilir)
- **US8 (P3)**: Phase 1 sonrası — US6 ve US7'den bağımsız (paralel koşabilir)

### Within Each User Story

- Service implementation before route handler
- Route handler before page/UI
- Shared components [P] can run alongside service implementation

### Parallel Opportunities

- T001 ve T002: Farklı dosyalar, paralel
- T003, T004, T005: Farklı dosyalar, paralel (US6 service + components)
- T008, T009: Farklı dosyalar, paralel (US7 service + component)
- T014, T015: Farklı dosyalar, paralel (US8 service + component)
- Phase 2 (US6) + Phase 3 (US7) + Phase 4 (US8): Phase 1 bittikten sonra tamamı paralel

---

## Parallel Example: User Story 7 (Sipariş Yönetimi)

```bash
# Phase 1 biter bitmez US7 servis + component paralel başlar:
Task: "Add getAllOrders() and updateOrderStatus() to src/services/order.service.ts"  # T008
Task: "Build AdminOrderTable in src/components/admin/AdminOrderTable.tsx"            # T009

# Sonra route'lar (T008'e bağımlı):
Task: "Implement GET /api/admin/orders in src/app/api/admin/orders/route.ts"         # T010
Task: "Implement PATCH /api/admin/orders/[id] route"                                # T011

# Sonra sayfalar (T009, T010, T011'e bağımlı):
Task: "Build src/app/admin/orders/page.tsx"                                          # T012
Task: "Build src/app/admin/orders/[id]/page.tsx"                                     # T013
```

---

## Implementation Strategy

### MVP First (US6 Only)

1. Complete Phase 1: Setup (T001, T002)
2. Complete Phase 2: US6 Dashboard (T003–T007)
3. **STOP and VALIDATE**: Admin `/admin`'e gidip metrikleri görüyor mu?
4. Demo edilebilir — US7 ve US8 opsiyonel

### Incremental Delivery

1. Setup → US6 Dashboard → demo (admin genel bakış çalışıyor)
2. US7 Sipariş Yönetimi → demo (admin sipariş durumu güncelleyebiliyor)
3. US8 Kullanıcı Yönetimi → demo (admin rol atayabiliyor)
4. Polish → production ready

### Parallel Team Strategy

Phase 1 tamamlandıktan sonra:
- Developer A: US6 (Dashboard)
- Developer B: US7 (Sipariş Yönetimi)
- Developer C: US8 (Kullanıcı Yönetimi)

---

## Notes

- `[P]` tasks = farklı dosyalar, birbirine bağımlılık yok
- `[Story]` etiketi her görevi spec.md'deki user story'ye bağlar
- Her user story Phase 1 tamamlandıktan sonra bağımsız olarak implemente ve test edilebilir
- Mevcut `OrderNotFoundError` (`order.service.ts`), `ForbiddenError` (`product.service.ts`) kalıpları yeniden kullanılmalı
- Tüm price değerleri `toFixed(2)` string olarak dönmeli (mevcut servis kalıbıyla tutarlı)
- `params` Next.js 15'te Promise — `await params` kullanılmalı (mevcut pattern: `src/app/api/cart/items/[id]/route.ts`)
