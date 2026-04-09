# Tasks: Professional Navbar

**Input**: Design documents from `/specs/004-navbar/`
**Branch**: `004-navbar` | **Date**: 2026-04-07
**Prerequisites**: [plan.md](plan.md) · [spec.md](spec.md) · [research.md](research.md) · [data-model.md](data-model.md) · [contracts/navbar-api.md](contracts/navbar-api.md) · [quickstart.md](quickstart.md)

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no shared state dependencies)
- **[Story]**: User story this task belongs to (US1–US5)
- All file paths are relative to repo root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Tüm user story'lerin bağımlı olduğu hook'lar ve CartContext altyapısı.

- [ ] T001 [P] Create `src/hooks/useDebounce.ts` — generic `useDebounce<T>(value, delay)` hook; `setTimeout` + `clearTimeout` cleanup pattern
- [ ] T002 [P] Create `src/hooks/useOutsideClick.ts` — `useOutsideClick<T extends HTMLElement>(ref, handler)` hook; `mousedown` event listener; `document.addEventListener` + cleanup
- [ ] T003 Create `src/context/CartContext.tsx` — `CartContextValue` interface (`count`, `incrementCount`, `decrementCount`, `setCount`); `CartProvider` client component (mount'ta `GET /api/cart` fetch, 401 → count=0 sessiz), `useCart()` hook; export both

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Search service + API route olmadan US1 tamamlanamaz. CartProvider entegrasyonu olmadan badge çalışmaz.

**⚠️ CRITICAL**: No user story work can begin until this phase is complete.

- [ ] T004 Create `src/services/search.service.ts` — `SearchProductDTO`, `SearchCategoryDTO`, `SearchResultDTO` interface'leri; `search(q, limit=5)` fonksiyonu: `Promise.all` ile paralel `prisma.product.findMany({ where: { deletedAt: null, name: { contains: q } }, select: { id, name, price, imageUrl }, take: limit })` ve `prisma.category.findMany({ where: { name: { contains: q } }, select: { id, name, slug, _count: { products } }, take: 3 })`; price'ı `toFixed(2)` ile string'e dönüştür; q boşsa veya 2 karakterden kısaysa `{ products: [], categories: [] }` döndür
- [ ] T005 Create `src/app/api/search/route.ts` — `GET` handler; `q` query param'ını oku (eksikse 400); `search.service.search(q)` çağır; 200 JSON döndür; Zod ile `z.string().min(1)` query validation
- [ ] T006 Update `src/app/layout.tsx` — `CartProvider` import'u ekle; `<body>` içini `<CartProvider>` ile sar; mevcut `<AuthNav>` import'unu ve inline `<header>` bloğunu kaldır; `<Navbar />` Server Component'ini import et ve `<CartProvider>` içinde header yerine ekle

**Checkpoint**: Foundation hazır — navbar bileşenleri ve user story implementasyonları başlayabilir.

---

## Phase 3: User Story 1 — Global Search Bar (Priority: P1) 🎯 MVP

**Goal**: Kullanıcı navbar'da arama yapabilir; ürün ve kategori önerileri debounced olarak açılır, klavye ile gezinilebilir.

**Independent Test**: Arama kutusuna "head" yaz → 300ms sonra "Wireless Headphones" önerisi görün → ArrowDown → Enter → ürün detay sayfasına git → Escape → dropdown kapanır.

- [ ] T007 [US1] Create `src/components/navbar/SearchBar.tsx` — `"use client"`; `query` state (controlled input); `useDebounce(query, 300)` ile `debouncedQuery`; `useEffect` → debouncedQuery ≥ 2 char ise `GET /api/search?q=...` fetch, sonuçları `SuggestionItem[]` discriminated union'a map'le (`kind: "product"` | `kind: "category"`); `activeSuggestionIndex` state (ArrowDown/Up/Enter/Escape keyboard handler); `useOutsideClick` ile dropdown kapat; suggestion dropdown: ürünler için küçük `<Image>` + name + price, kategoriler için name + productCount; `"No results"` empty state; form `onSubmit` → `router.push("/search?q=...")`; loading spinner fetch süresince

**Checkpoint**: US1 tamamdır — arama bağımsız test edilebilir.

---

## Phase 4: User Story 2 — Categories Dropdown (Priority: P1)

**Goal**: Navbar'da "Categories"e hover/click yapınca tüm kategoriler ürün sayısıyla listelenir; tıklamak `/categories/[slug]`'a yönlendirir.

**Independent Test**: "Categories"e hover → dropdown açılır, "Electronics (3)" görün → tıkla → `/categories/electronics`'e git.

- [ ] T008 [P] [US2] Create `src/app/categories/[slug]/page.tsx` — Server Component stub; `slug` param'ını okur; `category.service.listAll()` ile slug'ı eşleştir; bulunamazsa `notFound()`; başlık + "Coming soon" placeholder; (tam filtreleme sonraki spec)
- [ ] T009 [US2] Create `src/components/navbar/CategoriesMenu.tsx` — `"use client"`; `useEffect` ile mount'ta `GET /api/admin/categories` fetch → state'te cache; `isOpen` state; container `div`'ine `onMouseEnter` → `isOpen=true`, `onMouseLeave` → 150ms delay ile `isOpen=false`; `useOutsideClick` ile fallback kapat; dropdown: her kategori için `<Link href="/categories/[slug]">` + name + `(productCount)` badge; 10'dan fazla kategoride `max-h-72 overflow-y-auto`; empty state; `isOpen` ile `Escape` keydown handler

**Checkpoint**: US2 tamamdır — kategoriler dropdown bağımsız test edilebilir.

---

## Phase 5: User Story 3 — Sepet İkonu & Badge (Priority: P2)

**Goal**: Navbar'da sepet ikonu; giriş yapan kullanıcı için ürün adedi badge'i real-time güncellenir.

**Independent Test**: Giriş yap → ürün ekle → badge anında 1 → başka ürün ekle → badge 2 → `/cart`'ta sil → badge düşer.

- [ ] T010 [US3] Create `src/components/navbar/CartIcon.tsx` — `"use client"`; `useCart()` ile `count` oku; sepet SVG ikonu veya emoji; `count > 0` ise kırmızı badge (count ≤ 99 → sayı, > 99 → "99+"); scale/bounce CSS geçiş animasyonu `count` değiştiğinde (key prop trick veya `useEffect` + class toggle); `Link href="/cart"` (giriş yapmış) veya `href="/auth/login?redirect=/cart"` (guest); `user` prop ile durum ayrımı
- [ ] T011 [US3] Update `src/components/product/AddToCartButton.tsx` — başarılı `POST /api/cart/items` sonrasında `useCart().incrementCount(quantity)` çağır; `useCart` import ekle

**Checkpoint**: US3 tamamdır — badge real-time güncellenir, sayfa yenilemesiz.

---

## Phase 6: User Story 4 — Profil Dropdown (Priority: P2)

**Goal**: Giriş yapan kullanıcı profil ikonundan hesap menüsüne erişir; misafir Sign In/Register görür.

**Independent Test**: Giriş yap → avatar'a tıkla → My Profile, My Orders, Settings, Sign Out görün → ADMIN: Admin Panel de görün → Sign Out → misafir butonlarına dön.

- [ ] T012 [P] [US4] Create `src/app/profile/page.tsx` — Server Component stub; auth redirect (middleware ile korunur); "My Profile — Coming soon" placeholder
- [ ] T013 [P] [US4] Create `src/app/settings/page.tsx` — Server Component stub; auth redirect; "Settings — Coming soon" placeholder
- [ ] T014 [US4] Create `src/components/navbar/ProfileMenu.tsx` — `"use client"`; `user` prop (`{ email, role } | null`); misafir view: `<Link>` Sign In + Register butonları; giriş yapan view: email baş harfi(leri) avatar (dairesel div, bg-blue-600); `isOpen` state; `useOutsideClick` kapat; dropdown menü öğeleri: My Profile (`/profile`), My Orders (`/orders`), Settings (`/settings`), divider, Sign Out (onClick → `POST /api/auth/logout` + `router.push("/")` + `router.refresh()`); ADMIN ise ek öğe: Admin Panel (`/admin`); Escape keydown handler; her öğe tıklandığında dropdown kapanır
- [ ] T015 [US4] Update `src/middleware.ts` — `PROTECTED_ROUTES` dizisine `"/profile"` ve `"/settings"` ekle

**Checkpoint**: US4 tamamdır — profil dropdown ve stub sayfalar bağımsız test edilebilir.

---

## Phase 7: User Story 5 — Mobil Hamburger Drawer (Priority: P3)

**Goal**: 768px altında hamburger menü açılır; tüm nav içeriği drawer'da erişilebilir.

**Independent Test**: 375px viewport → hamburger görün → tıkla → drawer açılır, arama + kategoriler + profil erişilebilir → bir linke tıkla → drawer kapanır.

- [ ] T016 [US5] Create `src/components/navbar/MobileDrawer.tsx` — `"use client"`; `isOpen` + `setIsOpen` prop'ları veya internal state (NavbarClient'tan); `isOpen` iken `document.body.style.overflow = "hidden"` (useEffect cleanup ile reset); overlay `div` (semi-transparent bg, onClick → kapat); slide-in panel (transform translate-x CSS transition); içerik: `<SearchBar />`, "Categories" linki + kategori listesi, profil linkleri (giriş durumuna göre), Sign Out butonu; X kapatma düğmesi; panel dışı click overlay → kapat

**Checkpoint**: US5 tamamdır — mobil drawer bağımsız test edilebilir.

---

## Phase 8: Navbar Assembly & AuthNav Removal

**Purpose**: Tüm bileşenleri bir araya getir, AuthNav'ı kaldır, layout'u tamamla.

- [ ] T017 Create `src/components/navbar/NavbarClient.tsx` — `"use client"`; `NavbarClientProps` (`user: SessionUser | null`); desktop layout: logo (Link `/`), "Categories" (`<CategoriesMenu />`), `<SearchBar />`, `<CartIcon user={user} />`, `<ProfileMenu user={user} />`; mobil: logo, `<CartIcon />`, hamburger butonu (onClick → `<MobileDrawer>` aç); `md:hidden` / `hidden md:flex` Tailwind breakpoint ayrımı; `MobileDrawer` state yönetimi burada
- [ ] T018 Create `src/components/navbar/Navbar.tsx` — Server Component; `getIronSession` ile `user` oku; `<header>` wrapper (sticky top-0, shadow, bg-white, z-50); `<NavbarClient user={user ?? null} />` render et; max-w-7xl container
- [ ] T019 Update `src/app/layout.tsx` — `Navbar` import et; mevcut `<header>` bloğunu ve `<AuthNav>` import'unu kaldır; `CartProvider` ile tüm body'yi sar; `<Navbar />` ekle
- [ ] T020 Delete `src/components/AuthNav.tsx` — dosyayı kaldır; tüm import'ların temizlendiğini doğrula (`grep -r "AuthNav" src/`)

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T021 [P] Create `src/app/search/page.tsx` — Server Component; `searchParams.q` oku; `search.service.search(q, 20)` çağır; ürünleri grid'de listele + kategori eşleşmelerini üstte göster; sonuç yoksa "No results" mesajı; page title: `Search results for "..."`
- [ ] T022 [P] Run `npm run lint` → tüm ESLint hatalarını düzelt
- [ ] T023 [P] Run `npx tsc --noEmit` → TypeScript strict mode sıfır hata
- [ ] T024 Run `npm run build` → production build başarılı; tüm yeni route'lar listede görünür

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Bağımsız — hemen başlanabilir
- **Phase 2 (Foundational)**: Phase 1 tamamlandıktan sonra — tüm user story'leri bloklar
- **Phase 3 (US1)**: Phase 2 sonrası (search service + API + CartProvider gerekli)
- **Phase 4 (US2)**: Phase 2 sonrası; Phase 3 ile paralel çalışabilir
- **Phase 5 (US3)**: Phase 2 sonrası; T011 için `AddToCartButton` güncellenmesi `useCart`'a bağımlı (T003)
- **Phase 6 (US4)**: Phase 2 sonrası; Phase 3/4/5 ile paralel çalışabilir
- **Phase 7 (US5)**: Phase 3–6 sonrası (drawer içinde tüm bileşenleri kullanır)
- **Phase 8 (Assembly)**: Phase 3–7 tamamlandıktan sonra — tüm child bileşenler hazır olmalı
- **Phase 9 (Polish)**: Phase 8 sonrası

### Within Each Phase

- T001/T002/T003 (Phase 1): T001 ve T002 tam paralel; T003 bağımsız
- T007 (SearchBar): `useDebounce` (T001) ve `useOutsideClick` (T002) gerektirir
- T009 (CategoriesMenu): `useOutsideClick` (T002) gerektirir
- T010 (CartIcon): `useCart` (T003) gerektirir
- T011 (AddToCartButton): `useCart` (T003) gerektirir
- T014 (ProfileMenu): `useOutsideClick` (T002) gerektirir
- T017 (NavbarClient): T007, T008/T009, T010, T014, T016 tamamlanmış olmalı
- T018 (Navbar): T017 tamamlanmış olmalı
- T019 (layout): T018 ve T003 tamamlanmış olmalı
- T020 (AuthNav delete): T019 tamamlanmış olmalı

### Parallel Opportunities

- T001 + T002 (iki farklı hook dosyası)
- T003 + T004 + T005 (context, service, route — farklı dosyalar, Phase 2 içinde)
- T007 + T009 (SearchBar + CategoriesMenu — farklı dosyalar, Phase 3+4 birlikte)
- T008 + T012 + T013 (stub sayfalar — tamamen bağımsız)
- T010 + T014 (CartIcon + ProfileMenu — farklı dosyalar)
- T022 + T023 (lint + tsc — birbirinden bağımsız)

---

## Parallel Example: Phase 1 + 2

```
# Tam paralel — farklı dosyalar:
T001 — src/hooks/useDebounce.ts
T002 — src/hooks/useOutsideClick.ts
T003 — src/context/CartContext.tsx
T004 — src/services/search.service.ts
T005 — src/app/api/search/route.ts

# T006 (layout.tsx) T003 + yeni Navbar bileşeni tamamlandıktan sonra:
T006 — src/app/layout.tsx  (Phase 8'de T019 ile birleştirilir)
```

---

## Implementation Strategy

### MVP First (US1 + US2 — P1 Stories Only)

1. Phase 1: T001, T002, T003
2. Phase 2: T004, T005 (search service + API)
3. Phase 3: T007 (SearchBar)
4. Phase 4: T008, T009 (CategoriesMenu + slug stub)
5. Minimal assembly: T017 → T018 → T019 (T020 dahil)
6. **VALIDATE**: Arama ve kategoriler dropdown çalışıyor

### Incremental Delivery

1. Phase 1+2 → altyapı hazır
2. Phase 3 (US1) → arama çalışıyor
3. Phase 4 (US2) → kategoriler çalışıyor
4. Phase 5 (US3) → sepet badge çalışıyor
5. Phase 6 (US4) → profil menüsü çalışıyor
6. Phase 8 (Assembly) → her şey birleşiyor, AuthNav kaldırılıyor
7. Phase 7 (US5) → mobil drawer ekleniyor
8. Phase 9 → polish + build

---

## Notes

- `useOutsideClick` `mousedown` kullanır (`click` değil) — input blur race condition'ını önler
- `CartProvider` guest için 401 hatayı sessizce yutar; `console.error` bile basma
- `SearchBar` içindeki `<Image>` next.config'de domain izni gerektirebilir — `unoptimized` prop ile bypass edilebilir (v1)
- `ProfileMenu` avatar baş harfi: `user.email.charAt(0).toUpperCase()`
- `CartIcon` badge animasyonu için `key={count}` prop trick kullanılabilir (React remount animasyonu tetikler)
- T020 (AuthNav silme): `grep -r "AuthNav" src/` ile sıfır sonuç doğrulanmalı
- Tüm dropdown'lar `z-50` veya üzeri `z-index` almalı; navbar `z-40`, dropdown'lar `z-50`
- [P] = farklı dosyalar, paralel atanabilir
