# Implementation Plan: Professional Navbar

**Branch**: `004-navbar` | **Date**: 2026-04-07 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/004-navbar/spec.md`

## Summary

Mevcut minimal `AuthNav` + layout header yapısı, profesyonel e-ticaret navbarıyla değiştirilir.
Yeni navbar: debounced global arama (ürün + kategori önerileri), kategoriler hover dropdown,
sepet badge (real-time cart count), rol bazlı profil dropdown ve mobil hamburger drawer
içerir. Tek yeni API route (`GET /api/search`) ve bir `CartProvider` context eklenir.
Hiçbir yeni Prisma migration gerekmez.

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode)
**Primary Dependencies**: Next.js 15 App Router, TailwindCSS 3.x, iron-session, Prisma 5.x
**External UI Libs**: Yok — sıfırdan yazılan bileşenler, mevcut `Button`/`Input` design system
**Storage**: N/A — mevcut DB yeterli, yeni migration yok
**Testing**: Jest + ts-jest (mevcut suite etkilenmez)
**Target Platform**: Web — Next.js Server Components + Client Components
**Performance Goals**: Arama önerileri ≤ 400ms (localhost), badge güncelleme ≤ 1s
**Constraints**: Strict TypeScript, no `any`, Tailwind-only styling, no external dropdown libs
**Scale/Scope**: Tüm public + authenticated sayfalar etkilenir (layout.tsx üzerinden)

## Constitution Check

| Gate | Status | Note |
|------|--------|------|
| TypeScript strict, no `any` | ✅ PASS | Tüm prop ve DTO'lar explicit interface |
| Business logic sadece service katmanında | ✅ PASS | `search.service.ts` DB sorgularını içerir |
| Zod validation tüm body route'larda | ✅ PASS | `GET /api/search` query param validation |
| Sensitive field exposure yok | ✅ PASS | User sadece email + role expose edilir |
| DB erişimi sadece services/ | ✅ PASS | `search.service.ts` yeni; CartProvider API'ye çağrı yapar |
| Migration additive | ✅ PASS | Yeni migration yok |

## Project Structure

### Documentation (this feature)

```text
specs/004-navbar/
├── plan.md              ✅ Bu dosya
├── spec.md              ✅ Mevcut
├── research.md          ✅ Phase 0 çıktısı
├── data-model.md        ✅ Phase 1 çıktısı
├── quickstart.md        ✅ Phase 1 çıktısı
├── contracts/           ✅ Phase 1 çıktısı
│   └── navbar-api.md
└── tasks.md             ⏳ /speckit-tasks komutuyla üretilecek
```

### Source Code

```text
src/
├── context/
│   └── CartContext.tsx          YENİ — CartProvider, useCart hook, cart count state
├── hooks/
│   └── useOutsideClick.ts       YENİ — Reusable hook, dropdown close logic
├── services/
│   └── search.service.ts        YENİ — searchProducts + searchCategories, Prisma contains
├── app/
│   ├── layout.tsx               GÜNCELLENİYOR — <header> → <Navbar>, CartProvider wrap
│   ├── profile/
│   │   └── page.tsx             YENİ stub — profil sayfası placeholder
│   ├── settings/
│   │   └── page.tsx             YENİ stub — ayarlar sayfası placeholder
│   ├── search/
│   │   └── page.tsx             YENİ — temel arama sonuçları sayfası (v1: /search?q= ile liste)
│   └── api/
│       └── search/
│           └── route.ts         YENİ — GET /api/search?q=...
└── components/
    ├── navbar/
    │   ├── Navbar.tsx           YENİ — Server Component, session okur, layout'a entegre
    │   ├── NavbarClient.tsx     YENİ — Client shell, tüm interactive child'ları barındırır
    │   ├── SearchBar.tsx        YENİ — debounce, öneri dropdown, klavye nav
    │   ├── CategoriesMenu.tsx   YENİ — hover/click dropdown, kategori listesi
    │   ├── CartIcon.tsx         YENİ — badge, useCart hook'unu tüketir
    │   ├── ProfileMenu.tsx      YENİ — avatar/initials, rol bazlı menü, sign out
    │   └── MobileDrawer.tsx     YENİ — hamburger toggle, slide-in panel
    └── AuthNav.tsx              KALDIRILACAK (Navbar ile replace edilir)
```

**Structure Decision**: `Navbar.tsx` Server Component olarak session'ı okur; `NavbarClient.tsx`
tüm interactive bileşenleri (`SearchBar`, `CategoriesMenu`, `CartIcon`, `ProfileMenu`,
`MobileDrawer`) client boundary ile sarar. `CartProvider` `layout.tsx`'te `<body>` wrapper'ına
eklenir; böylece her sayfadaki "Add to Cart" butonu `useCart()` ile count'u güncelleyebilir.

## Complexity Tracking

> Constitution violations yok — bu bölüm boş.
