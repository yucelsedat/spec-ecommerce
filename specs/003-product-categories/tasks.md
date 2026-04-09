# Tasks: Product Categories & Home Carousel

**Input**: Design documents from `/specs/003-product-categories/`  
**Branch**: `003-product-categories` | **Date**: 2026-04-07  
**Prerequisites**: [plan.md](plan.md) · [spec.md](spec.md) · [research.md](research.md) · [data-model.md](data-model.md) · [contracts/categories-api.md](contracts/categories-api.md) · [quickstart.md](quickstart.md)

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no shared state dependencies)
- **[Story]**: User story this task belongs to (US1, US2, US3)
- All file paths are relative to repo root

---

## Phase 1: Setup (Prisma Schema & Migration)

**Purpose**: DB schema değişikliklerini uygula — tüm diğer aşamaların önkoşulu.

- [ ] T001 Update `prisma/schema.prisma` — add `Category` model (`id`, `name` unique, `slug` unique, `description?`, `createdAt`, `updatedAt`) and add `categories Category[]` implicit many-to-many relation field to existing `Product` model
- [ ] T002 Run `npx prisma migrate dev --name add_categories` — generates migration file under `prisma/migrations/` and regenerates Prisma client; verify migration applies cleanly on SQLite

---

## Phase 2: Foundational (Service Layer & Validation — Blocks All Stories)

**Purpose**: Zod şemaları ve servis katmanı hazır olmadan hiçbir user story route'u veya bileşeni tamamlanamaz.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T003 [P] Create `src/lib/validation/category.schemas.ts` — export `CreateCategorySchema` (name required max 100, slug optional regex `^[a-z0-9-]*$` max 120, description optional max 500), `UpdateCategorySchema` (all optional), and their inferred types `CreateCategoryInput` / `UpdateCategoryInput`
- [ ] T004 [P] Update `src/lib/validation/product.schemas.ts` — add `categoryIds: z.array(z.string().cuid()).optional()` to both `CreateProductSchema` and `UpdateProductSchema`; update exported types accordingly
- [ ] T005 Create `src/services/category.service.ts` — implement: `generateSlug(name)` pure function (lowercase, spaces→hyphen, strip non-alphanumeric), `listAll()` returning `CategorySummaryDTO[]` with `_count.products`, `getById(id)` returning `CategoryDetailDTO`, `create(role, data)` with slug auto-gen + P2002→`CategorySlugConflictError`, `update(role, id, data)` with P2002→`CategorySlugConflictError`, `hardDelete(role, id)`, `getActiveWithProducts(limit=10)` returning `CategoryWithProductsDTO[]` ordered by name asc with `deletedAt: null` product filter; export `CategoryNotFoundError` and `CategorySlugConflictError`
- [ ] T006 Update `src/services/product.service.ts` — (a) extend `ProductDetail` interface to include `categories: { id: string; name: string; slug: string }[]`; (b) update `getById()` to `include: { categories: { select: { id, name, slug } } }`; (c) update `create()` and `update()` to accept optional `categoryIds?: string[]` and apply `categories: { set: categoryIds.map(id => ({ id })) }` when defined (set semantics — not append)

**Checkpoint**: Service layer complete — route handlers and UI can now be built in parallel.

---

## Phase 3: User Story 1 — Admin Kategori Yönetimi (Priority: P1) 🎯 MVP

**Goal**: Admin `/admin/categories`'te kategori CRUD işlemlerini yapabilir.

**Independent Test**: Admin → `/admin/categories` → "Electronics" oluştur → listede görün → "Electronics & Gadgets" güncelle → sil → listeden kaybol. Ürünlere dokunulmadan test edilebilir.

- [ ] T007 [P] [US1] Create `src/app/api/admin/categories/route.ts` — GET: call `category.service.listAll()`, return 200 JSON array; POST: verify `session.user.role === "ADMIN"` (401/403), parse body with `CreateCategorySchema` (400 on error), call `category.service.create()`, return 201; catch `CategorySlugConflictError` → 409 with message
- [ ] T008 [P] [US1] Create `src/app/api/admin/categories/[id]/route.ts` — GET: `getById()` → 200 or 404; PUT: ADMIN check, parse `UpdateCategorySchema`, call `update()` → 200 or 404 or 409; DELETE: ADMIN check, call `hardDelete()` → 204 or 404; all handlers catch `CategoryNotFoundError` → 404
- [ ] T009 [US1] Create `src/components/admin/CategoryForm.tsx` — `"use client"` controlled form with fields: name (required), slug (auto-synced from name via `generateSlug` while user hasn't manually edited; stops auto-sync once user edits slug field), description (optional textarea); submit calls POST or PUT `/api/admin/categories`; show inline field errors and form-level error; loading state on submit button; redirect to `/admin/categories` on success
- [ ] T010 [US1] Create `src/app/admin/categories/page.tsx` — Server Component; call `GET /api/admin/categories` (or import service directly); render table with columns: Name, Slug, Products, Actions (Edit / Delete); Delete triggers client-side fetch then `router.refresh()`; empty state message if no categories
- [ ] T011 [P] [US1] Create `src/app/admin/categories/new/page.tsx` — render `<CategoryForm />` with back link to `/admin/categories` and heading "Create Category"
- [ ] T012 [P] [US1] Create `src/app/admin/categories/[id]/page.tsx` — fetch category by id from API; render `<CategoryForm category={data} />` for editing; include Delete button with confirm dialog that calls DELETE endpoint then redirects; handle 404 gracefully
- [ ] T013 [US1] Update `src/app/admin/layout.tsx` — add `{ href: "/admin/categories", label: "Categories" }` entry to `navLinks` array (after "Products", before "Orders" or at logical position)

**Checkpoint**: US1 fully functional — `/admin/categories` CRUD works end-to-end independently.

---

## Phase 4: User Story 2 — Ürüne Kategori Atama (Priority: P2)

**Goal**: Admin ürün formunda multi-select ile kategori atayabilir; API ilişkileri set semantiğiyle kaydeder.

**Independent Test**: Admin → ürün düzenle → "Electronics" + "Featured" seç → kaydet → `GET /api/products/:id` yanıtında her iki kategori → tüm kategorileri kaldır → kaydet → ürün kategorisiz ama katalogda görünür.

- [ ] T014 [P] [US2] Update `src/app/api/products/route.ts` — POST handler: extract `categoryIds` from parsed body (already in schema after T004), pass to `product.service.create()`; no other changes needed
- [ ] T015 [P] [US2] Update `src/app/api/products/[id]/route.ts` — PUT handler: extract `categoryIds` from parsed body, pass to `product.service.update()`; GET handler: response now includes `categories` array (from updated `getById()` — no extra code needed, types already updated in T006)
- [ ] T016 [US2] Update `src/components/product/ProductForm.tsx` — add `useEffect` to fetch `GET /api/admin/categories` on mount; add `selectedCategoryIds` state initialized from `product?.categories?.map(c => c.id) ?? []`; render checkbox list (or `<select multiple>`) for available categories with toggle handler; include `categoryIds: selectedCategoryIds` in the POST/PUT request body; show loading state while categories are fetching

**Checkpoint**: US2 fully functional — product create/edit form shows and saves category assignments.

---

## Phase 5: User Story 3 — Ana Sayfa Kategori Carousel (Priority: P3)

**Goal**: Ana sayfa düz grid yerine kategori bazlı carousel bölümleri gösterir. Ürünsüz kategoriler sessizce atlanır.

**Independent Test**: Admin'de kategori oluştur + ürün ata → `/` → carousel bölümü başlık + ürünlerle görünür. Tüm ürünleri kaldır → bölüm kayboluyor.

- [ ] T017 [US3] Create `src/components/product/CategoryCarousel.tsx` — accepts `category: CategoryWithProductsDTO` prop; renders `<section>` with category name heading and `<Link href="/products">` (show all); horizontal scroll container (`overflow-x-auto flex gap-4`) with `<ProductCard>` for each product (max 10, from prop); pure presentational component
- [ ] T018 [US3] Update `src/app/page.tsx` — remove `listActive` import and `searchParams` prop; import `getActiveWithProducts` from `category.service`; call `getActiveWithProducts()` in the Server Component body; render one `<CategoryCarousel>` per category; if no categories with products show a fallback empty-state message; keep `export const revalidate = 60`

**Checkpoint**: US3 fully functional — home page shows category-based carousel, ürünsüz kategoriler gizlenir.

---

## Phase 6: Polish & Cross-Cutting Concerns

**Purpose**: Seed verisi + build/lint doğrulaması.

- [ ] T019 Update `prisma/seed.ts` — add at least 2–3 sample `Category` records (e.g. "Electronics", "Sports", "Featured"); update existing product seed records to assign `categories: { connect: [...] }` so at least one category has products (enables carousel smoke test per SC-005)
- [ ] T020 [P] Run `npm run lint` — fix any ESLint violations introduced by new files; ensure `@typescript-eslint/no-explicit-any` passes
- [ ] T021 [P] Run `npm run build` — confirm zero TypeScript errors and zero build errors; run `npx tsc --noEmit` separately to verify strict mode compliance

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: No dependencies — start immediately
- **Phase 2 (Foundational)**: Depends on Phase 1 (Prisma client must be generated) — **BLOCKS all user stories**
- **Phase 3 (US1)**: Depends on Phase 2 — T007/T008 need `category.service`, T009–T012 need API routes/service
- **Phase 4 (US2)**: Depends on Phase 2 — T014/T015 need updated `product.service`, T016 needs `/api/admin/categories` route from Phase 3
- **Phase 5 (US3)**: Depends on Phase 2 (service) + Phase 4 (products need categories to show in carousel)
- **Phase 6 (Polish)**: Depends on all prior phases

### User Story Dependencies

- **US1 (P1)**: Unblocks US2 and US3 — `CategoryForm` multi-select calls `/api/admin/categories` (T007)
- **US2 (P2)**: Soft dependency on US1 (needs categories to exist in DB for meaningful test); technically implementable in parallel after Phase 2
- **US3 (P3)**: Depends on US2 (products need categories assigned for carousel to show anything)

### Within Each Phase

- Models → services → routes → UI components
- T005 (`category.service`) must complete before T007/T008 (routes) and T009 (CategoryForm)
- T006 (`product.service` update) must complete before T014/T015 (product routes)
- T009 (`CategoryForm`) must complete before T010/T011/T012 (pages that render it)

### Parallel Opportunities

- T003 and T004 (schema files) — different files, no dependencies
- T007 and T008 (admin category routes) — different files, same service
- T011 and T012 (new/[id] pages) — different files, same component
- T014 and T015 (product routes) — different files, same service
- T020 and T021 (lint + build) — independent checks

---

## Parallel Example: Phase 3 (US1)

```
# After T005 completes (category.service ready):

Parallel batch 1:
  T007 — src/app/api/admin/categories/route.ts
  T008 — src/app/api/admin/categories/[id]/route.ts

# After T007+T008 complete:
Sequential:
  T009 — CategoryForm.tsx

# After T009 completes:
Parallel batch 2:
  T010 — admin/categories/page.tsx
  T011 — admin/categories/new/page.tsx
  T012 — admin/categories/[id]/page.tsx

Sequential:
  T013 — admin/layout.tsx (can be done at any point after Phase 2)
```

---

## Implementation Strategy

### MVP First (User Story 1 Only)

1. Complete **Phase 1**: Prisma schema + migration
2. Complete **Phase 2**: Validation schemas + service layer
3. Complete **Phase 3**: Admin category CRUD
4. **STOP and VALIDATE**: Test US1 independently via acceptance scenarios in spec.md
5. Admin can create/edit/delete categories — foundation for US2 and US3

### Incremental Delivery

1. Phase 1 + 2 → Foundation ready
2. Phase 3 (US1) → Admin kategori yönetimi → validate → **MVP demo**
3. Phase 4 (US2) → Ürüne kategori atama → validate
4. Phase 5 (US3) → Carousel ana sayfa → validate
5. Phase 6 → Seed + lint/build → release-ready

---

## Notes

- `generateSlug` is a pure function in `category.service.ts` — import it in `CategoryForm.tsx` via a shared utility or duplicate the logic in the client component (no server import in client bundle)
- Prisma P2002 error code is the only reliable way to catch unique constraint violations — do NOT use a pre-check `findUnique` (TOCTOU race)
- `categories: { set: [...] }` in product update removes all prior relations and replaces with the new list — this is intentional per FR-005
- `CategoryCarousel` must import `ProductCard` from `src/components/product/ProductCard.tsx` (existing component) — no new card design needed
- Admin layout nav link (T013) does not require session check — middleware already enforces ADMIN for all `/admin/*` routes
- [P] = different files, safe to assign to separate agents or run in parallel
