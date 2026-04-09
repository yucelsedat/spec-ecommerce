# Implementation Plan: Product Categories & Home Carousel

**Branch**: `003-product-categories` | **Date**: 2026-04-07 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/003-product-categories/spec.md`

## Summary

Mevcut e-ticaret uygulamasına `Category` entity'si eklenir; Prisma'da Product ile implicit
many-to-many ilişki kurulur. Admin paneline `/admin/categories` CRUD sayfası eklenir.
Ürün create/update formları kategori multi-select destekler. Ana sayfa düz grid'den
kategori bazlı carousel yapısına dönüştürülür. Tek yeni Prisma migration gereklidir.

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode)
**Primary Dependencies**: Next.js 15 App Router, Prisma 5.x, Zod 3.x, iron-session, TailwindCSS 3.x
**Storage**: SQLite (local dev) — additive Prisma migration (`add-categories`)
**Testing**: Jest + ts-jest (mevcut suite etkilenmez)
**Target Platform**: Web — Next.js Server Components + Client Components + API Routes
**Project Type**: Web application (full-stack Next.js)
**Performance Goals**: Carousel SSR < 500ms (ISR revalidate:60), admin CRUD < 300ms
**Constraints**: TypeScript strict, no `any`, DB sadece service katmanında, Zod tüm body route'larda
**Scale/Scope**: Admin-managed categories; carousel home page; max 10 ürün/kategori

## Constitution Check

| Gate | Status | Note |
|------|--------|------|
| TypeScript strict, no `any` | ✅ PASS | Tüm DTO'lar explicit interface |
| Business logic sadece service katmanında | ✅ PASS | `category.service.ts` tüm DB erişimini içerir |
| Zod validation tüm body route'larda | ✅ PASS | POST/PUT category ve product routes |
| Sensitive field exposure yok | ✅ PASS | Category yalnızca public metadata |
| DB erişimi sadece services/ | ✅ PASS | `category.service.ts` ve güncellenen `product.service.ts` |
| Migration additive | ✅ PASS | Yalnızca yeni tablo ve join tablosu; mevcut kolonlar değişmez |

## Project Structure

### Documentation (this feature)

```text
specs/003-product-categories/
├── plan.md              ✅ Bu dosya
├── spec.md              ✅ Mevcut
├── research.md          ✅ Phase 0 çıktısı
├── data-model.md        ✅ Phase 1 çıktısı
├── quickstart.md        ✅ Phase 1 çıktısı
├── contracts/           ✅ Phase 1 çıktısı
│   └── categories-api.md
└── tasks.md             ⏳ /speckit-tasks komutuyla üretilecek
```

### Source Code

```text
prisma/
├── schema.prisma         GÜNCELLENİYOR — Category model + Product relation
├── migrations/           YENİ migration: add_categories
└── seed.ts               GÜNCELLENİYOR — örnek kategoriler + ürün atamaları

src/
├── lib/validation/
│   ├── category.schemas.ts      YENİ — CreateCategorySchema, UpdateCategorySchema
│   └── product.schemas.ts       GÜNCELLENİYOR — categoryIds optional field
├── services/
│   ├── category.service.ts      YENİ — CRUD + getActiveWithProducts()
│   └── product.service.ts       GÜNCELLENİYOR — categoryIds set operation
├── app/
│   ├── page.tsx                 GÜNCELLENİYOR — grid → CategoryCarousel
│   ├── admin/
│   │   ├── layout.tsx           GÜNCELLENİYOR — Categories nav linki
│   │   └── categories/
│   │       ├── page.tsx         YENİ — liste
│   │       ├── new/page.tsx     YENİ — oluştur
│   │       └── [id]/page.tsx    YENİ — düzenle + sil
│   └── api/
│       ├── admin/categories/
│       │   ├── route.ts         YENİ — GET + POST
│       │   └── [id]/route.ts    YENİ — GET + PUT + DELETE
│       └── products/
│           ├── route.ts         GÜNCELLENİYOR — categoryIds POST
│           └── [id]/route.ts    GÜNCELLENİYOR — categoryIds PUT
└── components/
    ├── admin/
    │   └── CategoryForm.tsx     YENİ — name, slug (auto), description
    └── product/
        ├── ProductForm.tsx      GÜNCELLENİYOR — kategori multi-select
        └── CategoryCarousel.tsx YENİ — yatay scroll, kategori başlığı
```

**Structure Decision**: Mevcut App Router + service layer kalıbına %100 uygun. Implicit
Prisma many-to-many (`_CategoryToProduct`) otomatik yönetilir — explicit join model yok.
