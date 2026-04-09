# Implementation Plan: User Profile, Settings & Cart Quantity

**Branch**: `005-user-profile` | **Date**: 2026-04-08 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/005-user-profile/spec.md`

---

## Summary

Mevcut uygulamada `/profile` ve `/settings` sayfaları stub olarak bırakılmış; sepette quantity güncelleme eksik; kullanıcı taraflı sipariş iptali yok. Bu spec, `User` modeline `firstName`/`lastName` ekleyerek profil düzenleme, `bcryptjs` ile şifre değiştirme, `PUT /api/cart/items/[id]` ile sepet miktarı güncelleme ve `PATCH /api/orders/[id]` ile sipariş iptali (atomic transaction + stok iadesi) getirir. Ayrıca `categories/[slug]/page.tsx`'teki Constitution VI ihlali (doğrudan Prisma çağrısı) düzeltilir.

---

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode), Node.js 20.x LTS
**Primary Dependencies**: Next.js 15 App Router, Prisma 5.x, Zod 3.x, iron-session, bcryptjs, TailwindCSS 3.x
**Storage**: SQLite (local dev) — Prisma 5.x, additive migration (`add-user-name-fields`)
**Testing**: Jest — unit tests (`jest.mock('@/lib/prisma')`), mevcut `auth.service.test.ts` pattern'i
**Target Platform**: Next.js App Router (SSR + Client Components)
**Project Type**: Web application (e-commerce)
**Performance Goals**: Profile PATCH < 200ms p95; cart quantity update optimistic (badge anında güncellenir)
**Constraints**: SQLite uyumlu migration; `bcryptjs` yeni bağımlılık gerektirmez (zaten mevcut); iron-session token'ı şifre değişiminde geçersiz kılınmaz (spec gereği)
**Scale/Scope**: Single-user profile; tüm authenticated user'lar erişebilir

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Kural | Durum | Not |
|-------|-------|-----|
| **I. Code Quality** — İş mantığı service layer'da | ✅ PASS | `getMe`, `updateProfile`, `changePassword`, `updateItemQuantity`, `cancelOrder` → service katmanı |
| **I. Code Quality** — `any` yok, strict TypeScript | ✅ PASS | Tüm yeni DTO'lar explicit interface; Zod ile `z.infer` |
| **II. Testing** — Critical path unit testleri | ✅ PASS | `user.service.test.ts` — getMe, updateProfile, changePassword happy/error/boundary |
| **II. Testing** — API integration testleri | ⚠️ DEFERRED | Integration test bu spec'te plan dışı; `tasks.md`'de T023 unit test için yeterli |
| **III. UX Consistency** — Loading + error states | ✅ PASS | ProfileForm, PasswordForm, CartItem, CancelOrderButton hepsi loading/error state içerir |
| **III. UX Consistency** — Inline validation | ✅ PASS | Client-side + server-side (API 400) hatalar inline gösterilir |
| **IV. Performance** — Over-fetching yok | ✅ PASS | Tüm DTO'lar `select` ile minimal field döndürür; `buildCartDTO` + `cartItemSelect` reuse |
| **V. Security** — Zod validation tüm endpoint'lerde | ✅ PASS | `UpdateProfileSchema`, `ChangePasswordSchema`, `UpdateCartItemSchema`, cancel status literal |
| **V. Security** — `passwordHash` response'da yok | ✅ PASS | `UserProfileDTO` içinde `passwordHash` yok; `select` ile filtrelenir |
| **V. Security** — Auth kontrol tüm endpoint'lerde | ✅ PASS | Her route handler session kontrolü + 401 |
| **VI. DB Integrity** — Prisma sadece service layer'da | ✅ PASS | `categories/[slug]/page.tsx` Constitution VI ihlali bu spec'te düzeltilir (T004+T005) |
| **VI. DB Integrity** — Multi-table op → transaction | ✅ PASS | `cancelOrder`: `prisma.$transaction([order.update, ...product.updates])` |

**Sonuç**: Gate PASS — implementasyon başlayabilir.

---

## Project Structure

### Documentation (this feature)

```text
specs/005-user-profile/
├── plan.md              ← Bu dosya (/speckit-plan çıktısı)
├── research.md          ← Phase 0 çıktısı ✅
├── data-model.md        ← Phase 1 çıktısı ✅
├── quickstart.md        ← Phase 1 çıktısı ✅
├── contracts/
│   └── profile-api.md   ← Phase 1 çıktısı ✅
└── tasks.md             ← Phase 2 çıktısı (/speckit-tasks komutu)
```

### Source Code (repository root)

```text
src/
├── app/
│   ├── api/
│   │   ├── users/me/route.ts              CREATE — GET + PATCH
│   │   ├── users/me/password/route.ts     CREATE — PATCH
│   │   ├── cart/items/[id]/route.ts       MODIFY — PUT eklendi
│   │   └── orders/[id]/route.ts           MODIFY — PATCH eklendi
│   ├── profile/page.tsx                   CREATE — Server Component
│   └── settings/page.tsx                  MODIFY — stub → Client Component
├── components/
│   ├── profile/
│   │   ├── ProfileForm.tsx                CREATE — "use client"
│   │   └── PasswordForm.tsx               CREATE — "use client"
│   ├── cart/
│   │   └── CartItem.tsx                   MODIFY — +/- butonları eklendi
│   └── order/
│       └── CancelOrderButton.tsx          CREATE — "use client", onay dialog
├── services/
│   ├── user.service.ts                    MODIFY — getMe, updateProfile, changePassword
│   ├── cart.service.ts                    MODIFY — updateItemQuantity
│   ├── order.service.ts                   MODIFY — cancelOrder
│   └── category.service.ts               MODIFY — getProductsBySlug (Constitution VI fix)
└── lib/
    └── validation/
        ├── user.schemas.ts                CREATE — UpdateProfile + ChangePassword
        └── cart.schemas.ts               MODIFY — UpdateCartItem eklendi

prisma/
└── schema.prisma                          MODIFY — User.firstName?, User.lastName?

tests/
└── unit/
    └── services/
        └── user.service.test.ts           CREATE
```

**Structure Decision**: Next.js App Router single-project yapısı. Tüm business logic service katmanında; route handler'lar sadece validation + servis çağrısı + HTTP response. Client/Server Component ayrımı mevcut projeyle tutarlı.

---

## Complexity Tracking

> Constitution Check'te herhangi bir unjustified violation yok; bu tablo boş bırakılır.

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| — | — | — |
