# Research: Product Categories & Home Carousel

**Phase**: 0 | **Branch**: `003-product-categories` | **Date**: 2026-04-07

## Resolved Decisions

### 1. Prisma Implicit Many-to-Many (Category ↔ Product)

**Decision**: Prisma'nın implicit many-to-many mekanizması kullanılır. `Category` modelinde
`products Product[]` ve `Product` modelinde `categories Category[]` alanı tanımlanır.
Join tablosu (`_CategoryToProduct`) Prisma tarafından otomatik yönetilir; explicit
`CategoryProduct` modeli gerekmez.

```prisma
model Category {
  id          String    @id @default(cuid())
  name        String    @unique
  slug        String    @unique
  description String?
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  products Product[]
}

model Product {
  // ... mevcut alanlar ...
  categories Category[]
}
```

**Rationale**: Implicit many-to-many, Prisma'nın CASCADE silme işlemini join tablosunda
otomatik yönetir. Spec'in FR-010 (additive migration) ve kategori silme davranışı
(ürünler silinmez, yalnızca ilişki kaldırılır) bu yaklaşımla tam uyumlu.

**Alternatives considered**: Explicit `CategoryProduct` join modeli → gereksiz karmaşıklık,
spec bunu gerektirmiyor.

---

### 2. Slug Auto-Generation Stratejisi

**Decision**: `category.service.ts` içinde saf fonksiyon olarak `generateSlug(name: string): string`
tanımlanır. Kurallar: küçük harf, boşluk → tire, non-alphanumeric (tire hariç) → kaldır,
ardışık tireler → tek tire, baş/son tire kırpma.

```typescript
function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}
```

**Rationale**: SQLite'da `GENERATED ALWAYS AS` kolonu desteklenmez; uygulama katmanında
üretmek zorunlu. Saf fonksiyon olması unit testini kolaylaştırır.

**Edge cases**: "Sports & Outdoors" → "sports-outdoors", "  Spaces  " → "spaces".

---

### 3. Slug Unique Constraint & 409 Hatası

**Decision**: `prisma.category.create` / `prisma.category.update` çağrısı sırasında
Prisma `P2002` (unique constraint violation) hatası fırlatırsa `CategorySlugConflictError`
olarak yakalanıp route handler'da 409 döndürülür.

```typescript
try {
  return await prisma.category.create({ ... });
} catch (e) {
  if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") {
    throw new CategorySlugConflictError(slug);
  }
  throw e;
}
```

**Rationale**: DB-level unique constraint, uygulama düzeyinde race condition'a karşı güvenli.
Ayrı `findUnique` çağrısıyla kontrol etmek TOCTOU açığı yaratır.

---

### 4. Product Service — categoryIds Set Operation

**Decision**: `product.service.ts`'deki `create` ve `update` fonksiyonlarına opsiyonel
`categoryIds?: string[]` eklenir. Güncelleme sırasında mevcut ilişkiler `set` operasyonuyla
değiştirilir (append değil), boş dizi ise tüm ilişkileri kaldırır.

```typescript
await prisma.product.update({
  where: { id },
  data: {
    ...fields,
    categories: categoryIds !== undefined
      ? { set: categoryIds.map((id) => ({ id })) }
      : undefined,
  },
});
```

**Rationale**: `set` semantiği spec'in FR-005 gereksinimiyle tam uyumlu —
"sync ... set, not append". `categoryIds` undefined olduğunda mevcut ilişkilere
dokunulmaz; `[]` verildiğinde tüm ilişkiler kaldırılır.

---

### 5. Home Page Carousel — getActiveWithProducts()

**Decision**: `category.service.ts`'e yeni `getActiveWithProducts(limit = 10)` fonksiyonu
eklenir. En az bir aktif ürüne sahip kategorileri, ürünleriyle birlikte döndürür.
Sıralama: kategori adı ascending. Her kategoride max 10 ürün.

```typescript
export async function getActiveWithProducts(limit = 10): Promise<CategoryWithProducts[]> {
  return prisma.category.findMany({
    where: { products: { some: { deletedAt: null } } },
    orderBy: { name: "asc" },
    include: {
      products: {
        where: { deletedAt: null },
        take: limit,
        select: { id: true, name: true, price: true, imageUrl: true, stock: true },
        orderBy: { createdAt: "desc" },
      },
    },
  });
}
```

**Rationale**: Tek DB sorgusuyla tüm carousel verisi çekilir. `some: { deletedAt: null }`
filtresi ürünsüz kategorileri otomatik dışlar (FR-008). ISR `revalidate: 60` ile SSR
üzerinden cache'lenir (SC-003).

---

### 6. Home Page — Mevcut Grid Kaldırılıyor

**Decision**: `src/app/page.tsx` tamamen yeniden yazılır. `listActive()` import'u kaldırılır;
`getActiveWithProducts()` çağrılır. Sayfalama kaldırılır — carousel view bunu karşılar.

**Rationale**: Spec açıkça belirtmiş: "mevcut `listActive()` pagination ana sayfada carousel
view ile değiştirilir." Ayrı `/products` katalog sayfası bu feature scope'u dışında.

---

### 7. CategoryForm — Slug Preview

**Decision**: `CategoryForm.tsx`'te name input'u değiştikçe slug preview otomatik
güncellenir (controlled component, `useState`). Kullanıcı slug alanını manuel
düzenleyebilir; düzenlediğinde auto-sync durur.

**Rationale**: UX spec'inde FR-002 "slug belirtilmezse addan üretilir" ifadesi admin
için anlamlı geri bildirim gerektirir. Ekstra JS maliyeti minimumdur.

---

### 8. ProductForm — Multi-Select Kategori Kontrolü

**Decision**: Mevcut `ProductForm.tsx`'e `categories` prop eklenir (tüm aktif kategoriler),
`selectedCategoryIds` state ile native `<select multiple>` veya checkbox listesi kullanılır.
Kaydet sırasında `categoryIds: string[]` form verisine eklenir.

**Rationale**: JS carousel kütüphanesi kapsam dışı (spec assumption); form kontrolü için
de harici kütüphane gerekmez — native multi-select veya checkbox listesi yeterli.

---

## No NEEDS CLARIFICATION Remaining

Tüm belirsizlikler çözüldü. Phase 1 tasarıma geçilebilir.
