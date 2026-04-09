# Tasks: Design System — Profesyonel Görsel Kimlik

**Input**: Design documents from `/specs/007-design-system/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, quickstart.md ✅

**Organization**: Tasks are grouped by user story to enable independent implementation and testing.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Paralel çalıştırılabilir (farklı dosyalar, bağımlılık yok)
- **[Story]**: Hangi user story'ye ait (US1–US5)
- Her task'ta kesin dosya yolu belirtilmiştir

---

## Phase 1: Setup (Yok)

Bu spec mevcut Next.js projesinde saf UI değişikliği; proje iskeleti kurulumu gerekmez.

---

## Phase 2: Foundational (Tüm US'leri Bloke Eden Prerequisite)

**Purpose**: Tailwind color token'ları ve fontFamily tanımlanmadan hiçbir bileşen güncellemesi yapılamaz.

**⚠️ CRITICAL**: Bu phase tamamlanmadan hiçbir user story task'ı başlayamaz.

- [ ] T001 `tailwind.config.ts` — `theme.extend.colors`'a brand/success/warning/error/neutral token aileleri ekle; `fontFamily.sans`'a `var(--font-inter)` prefix'i ekle (data-model.md → Bölüm 1)

**Checkpoint**: `tailwind.config.ts` kaydedildiğinde JIT mode token'ları tanımalı — `bg-brand-600` class'ı artık geçerli.

---

## Phase 3: User Story 1 — Tutarlı Tipografi (Priority: P1) 🎯 MVP

**Goal**: Inter font `next/font/google` üzerinden entegre edilir; CLS = 0 garantili; `globals.css`'de base typography kurulur.

**Independent Test**: `npm run dev` → DevTools → `body` font-family'de "Inter" görünmeli; Lighthouse CLS = 0.000.

- [ ] T002 [US1] `src/app/layout.tsx` — `Inter` fontunu `next/font/google`'dan import et; `variable: "--font-inter"` CSS variable tanımla; `<body>` className'e `inter.variable font-sans` ekle
- [ ] T003 [US1] `src/app/globals.css` — `@layer base` bloğu ile `body`, `h1`–`h4`, `p`, `a` elementlerine color token ve typography stilleri uygula (data-model.md → Bölüm 3)

**Checkpoint**: Tarayıcıda herhangi bir sayfa açıldığında DevTools'ta font-family Inter içermeli.

---

## Phase 4: User Story 2 — Brand Color Token Sistemi (Priority: P1)

**Goal**: Tüm bileşenlerde hardcoded `blue-*`, `gray-*`, `red-*`, `green-*` Tailwind sınıfları kaldırılır; color token'lar kullanılır.

**Independent Test**: `Button.tsx` kaynak kodunda `blue-600` arama yapıldığında sonuç çıkmamalı.

- [ ] T004 [P] [US2] `src/components/ui/ErrorMessage.tsx` — `text-red-600` → `text-error-600` token ile güncelle
- [ ] T005 [P] [US2] `src/components/ui/LoadingSpinner.tsx` — `border-t-blue-600` (veya mevcut hardcoded renk) → `border-t-brand-600` ile güncelle
- [ ] T006 [P] [US2] `src/components/admin/LowStockAlert.tsx` — uyarı renklerini `warning` token'larına (`text-warning-700`, `bg-warning-50`, `border-warning-200`) geçir
- [ ] T007 [P] [US2] `src/components/admin/AdminUserTable.tsx` — hata text sınıfını `text-error-600` token'ına geçir
- [ ] T008 [P] [US2] `src/components/admin/OrderStatusForm.tsx` — focus ring sınıfını `focus:ring-brand-500` token'ına geçir
- [ ] T009 [P] [US2] `src/components/admin/CategoryForm.tsx` — focus ring `focus:ring-brand-500` ve hata border `border-error-500` token'larına geçir

**Checkpoint**: T004–T009 paralel tamamlanabilir. Ardından UI'da hiçbir `blue-`, `gray-`, `red-`, `green-` hardcoded sınıf kalmamalı (Button/Input/Badge sonraki phase'de).

---

## Phase 5: User Story 3 — Button Visual Hierarchy (Priority: P1)

**Goal**: Button `ghost` ve `outline` variant'ları; `size` prop (`sm`/`md`/`lg`); tüm renklerde color token'lar.

**Independent Test**: `/checkout` sayfasında "Back to Cart" (ghost) ile "Confirm Order" (primary) görsel ağırlık farkı belirgin olmalı.

- [ ] T010 [US3] `src/components/ui/Button.tsx` — `variant` tipine `"outline" | "ghost"` ekle; `size?: "sm" | "md" | "lg"` prop ekle; `sizes` map ile CSS sınıfları tanımla; tüm mevcut variant sınıflarını color token'lara geçir (`blue-600` → `brand-600`, `red-600` → `error-600`, `gray-` → `neutral-`) (data-model.md → Bölüm 2.1)

**Checkpoint**: Mevcut `variant="primary"`, `"secondary"`, `"danger"` kullanıcı kodları kırılmamalı; yeni `"ghost"`/`"outline"` çalışmalı.

---

## Phase 6: User Story 4 — Input & Label Form Polish (Priority: P1)

**Goal**: Input focus/error renkleri token'a taşınır; Label bileşeni oluşturulur; login/register formları güncellenir.

**Independent Test**: `/auth/login` → email input'a tıkla → indigo focus ring görünmeli; Label'lar her input'un üzerinde mevcut olmalı.

- [ ] T011 [US4] `src/components/ui/Input.tsx` — focus ring `focus:ring-blue-500` → `focus:ring-brand-500`; error border `border-red-500` → `border-error-500`; error ring `focus:ring-red-500` → `focus:ring-error-500`; default border `border-gray-300` → `border-neutral-300`
- [ ] T012 [US4] `src/components/ui/Label.tsx` — YENİ bileşen oluştur: `htmlFor`, `children`, `required?`, `className?` props; `block text-sm font-medium text-neutral-700` stilleri; `required` için `text-error-500` kırmızı yıldız (data-model.md → Bölüm 2.3)
- [ ] T013 [US4] `src/app/auth/login/page.tsx` — email ve password input'larının üzerine Label bileşeni ekle (`htmlFor` ile eşleştir); `Input` `id` prop'larını Label ile senkronize et
- [ ] T014 [P] [US4] `src/app/auth/register/page.tsx` — firstName, lastName, email, password input'larının üzerine Label bileşeni ekle (T013 ile paralel çalışabilir)

**Checkpoint**: Login ve register formlarında Tab navigasyonu ile her input'a geçişte label-input bağlantısı screen reader dostu olmalı.

---

## Phase 7: User Story 5 — Badge & Status Chip Sistemi (Priority: P2)

**Goal**: Badge `warning` variant; StockBadge 3-tier; AdminOrderTable 4 status badge rengi.

**Independent Test**: Admin → Orders → 4 farklı renk badge; ürün listesi → stok 1-10 arası "Low Stock" amber badge.

- [ ] T015 [US5] `src/components/ui/Badge.tsx` — `variant` tipine `"warning"` ekle; `variants` map'e `warning: "bg-warning-100 text-warning-700"` ekle; mevcut `success`/`error`/`neutral` sınıflarını color token'lara geçir (`green-100` → `success-100`, `red-100` → `error-100`, `gray-100` → `neutral-100`)
- [ ] T016 [P] [US5] `src/components/product/StockBadge.tsx` — `stock === 0` → `error` ("Out of Stock"), `stock <= 10` → `warning` ("Low Stock"), `stock > 10` → `success` ("In Stock") 3-tier logic ile güncelle (data-model.md → Bölüm 2.5)
- [ ] T017 [US5] `src/components/admin/AdminOrderTable.tsx` — sipariş durumu badge mapping: PLACED → `neutral`, SHIPPED → inline `bg-brand-100 text-brand-700`, DELIVERED → `success`, CANCELLED → `error` (T015 tamamlandıktan sonra Badge güncel interface kullanılabilir)

**Checkpoint**: Admin sipariş tablosunda 4 farklı renk badge görünmeli; ürün stok badge'i 3 seviye göstermeli.

---

## Phase 8: Polish & Quality Assurance

**Purpose**: TypeScript doğrulama, lint, build ve regression test.

- [ ] T018 [P] `npx tsc --noEmit` çalıştır — sıfır hata beklenir; hata varsa ilgili bileşende düzelt
- [ ] T019 [P] `npm run lint` çalıştır — sıfır uyarı beklenir; `any` tipi veya unused import varsa temizle
- [ ] T020 `npm run build` çalıştır — başarılı build; CSS output'unda token sınıfları generate edilmeli
- [ ] T021 `npm test` çalıştır — 45/45 test geçmeli; UI değişiklikleri servis testlerini etkilememeli

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 2 (Foundational)**: Başlangıç — T001 hemen çalıştırılabilir
- **Phase 3 (US1)**: T001 tamamlanınca → T002, T003 paralel başlayabilir
- **Phase 4 (US2)**: T001 tamamlanınca → T004–T009 hepsi paralel çalıştırılabilir
- **Phase 5 (US3)**: T001 tamamlanınca → T010 (Phase 4 ile paralel, farklı dosya)
- **Phase 6 (US4)**: T001 tamamlanınca → T011 önce; T012 sonra; T013+T014 paralel
- **Phase 7 (US5)**: T015 önce; T016 paralel (T015'e bağımlı değil); T017 T015 sonra
- **Phase 8 (Polish)**: Tüm implementation task'ları tamamlandıktan sonra

### User Story Dependencies

- **US1 (P1)**: Sadece T001'e bağımlı
- **US2 (P1)**: Sadece T001'e bağımlı; US1 ile paralel çalışabilir
- **US3 (P1)**: Sadece T001'e bağımlı; US1/US2 ile paralel çalışabilir (farklı dosya)
- **US4 (P1)**: T001 + T012 (Label.tsx oluşturulduktan sonra login/register)
- **US5 (P2)**: T001 + T015 (Badge interface güncellendikten sonra AdminOrderTable)

---

## Parallel Execution Örnekleri

### T001 Sonrası Paralel Grup

```
T001 tamamlanınca aynı anda başlatılabilir:
├── T002 + T003  (US1 typography)
├── T004 + T005 + T006 + T007 + T008 + T009  (US2 token migration)
└── T010  (US3 Button — ayrı dosya, bağımlılık yok)
```

### US4 Paralel Grup

```
T011 → T012 tamamlanınca:
├── T013  (login page)
└── T014  (register page — paralel)
```

### Polish Paralel Grup

```
T018 (tsc) || T019 (lint)  → T020 (build) → T021 (test)
```

---

## Implementation Strategy

### MVP First (US1 — Font & Typography)

1. T001: Tailwind config → T002: layout.tsx → T003: globals.css
2. **STOP ve VALIDATE**: DevTools'ta Inter font görün, CLS = 0 doğrula
3. Commit: `feat(design): add Inter font and typography scale`

### Incremental Delivery

1. T001 + US1 (T002–T003) → Font sistemi kuruldu
2. US2 token migration (T004–T009) → Hardcoded renkler kaldırıldı
3. US3 (T010) → Button hierarchy tamamlandı
4. US4 (T011–T014) → Form polish tamamlandı
5. US5 (T015–T017) → Badge sistemi tamamlandı
6. Polish (T018–T021) → Build yeşil, regression yok

---

## Summary

| Phase | Tasks | Story | Paralel? |
|---|---|---|---|
| Foundational | T001 | — | — |
| US1 Typography | T002–T003 | US1 (P1) | T002+T003 paralel |
| US2 Token Migration | T004–T009 | US2 (P1) | T004–T009 hepsi paralel |
| US3 Button | T010 | US3 (P1) | US2 ile paralel |
| US4 Form Polish | T011–T014 | US4 (P1) | T013+T014 paralel |
| US5 Badge/Status | T015–T017 | US5 (P2) | T015+T016 paralel |
| Polish | T018–T021 | — | T018+T019 paralel |
| **Toplam** | **21 task** | **5 user story** | |

**Suggested MVP**: T001 → T002 → T003 (font/typography, 3 task)
