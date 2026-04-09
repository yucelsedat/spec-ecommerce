# Data Model: Product Categories & Home Carousel

**Phase**: 1 | **Branch**: `003-product-categories` | **Date**: 2026-04-07

## Schema Changes

**Tek additive Prisma migration gerekir** (`add_categories`). Mevcut tablo veya kolonlar
değiştirilmez; yalnızca aşağıdakiler eklenir:

### Yeni: `Category` modeli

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
```

### Güncellenen: `Product` modeli

```prisma
model Product {
  // ... mevcut tüm alanlar korunur ...
  categories Category[]   // YENİ — implicit many-to-many
}
```

Prisma bu tanımdan `_CategoryToProduct` join tablosunu otomatik üretir.
Kategori silindiğinde join tablosundaki ilgili satırlar CASCADE ile kaldırılır;
`Product` satırları dokunulmaz.

---

## Read DTOs (Response Types)

### CategorySummaryDTO

```typescript
interface CategorySummaryDTO {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  productCount: number;
}
```

*Kullanım*: `GET /api/admin/categories` listesi

### CategoryDetailDTO

```typescript
interface CategoryDetailDTO {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  createdAt: string;   // ISO string
  updatedAt: string;   // ISO string
}
```

*Kullanım*: `GET /api/admin/categories/:id`, create/update yanıtı

### CategoryWithProductsDTO

```typescript
interface CategoryCarouselProduct {
  id: string;
  name: string;
  price: string;       // toFixed(2)
  imageUrl: string;
  stock: number;
  inStock: boolean;
}

interface CategoryWithProductsDTO {
  id: string;
  name: string;
  slug: string;
  products: CategoryCarouselProduct[];
}
```

*Kullanım*: Ana sayfa carousel — `getActiveWithProducts()` dönüş tipi

---

## Input DTOs (Request / Validation Types)

### CreateCategoryInput

```typescript
// src/lib/validation/category.schemas.ts
const CreateCategorySchema = z.object({
  name: z.string().min(1, "Name is required").max(100),
  slug: z.string()
    .max(120)
    .regex(/^[a-z0-9-]*$/, "Slug must be lowercase alphanumeric with hyphens")
    .optional(),
  description: z.string().max(500).optional(),
});
type CreateCategoryInput = z.infer<typeof CreateCategorySchema>;
```

### UpdateCategoryInput

```typescript
const UpdateCategorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  slug: z.string()
    .max(120)
    .regex(/^[a-z0-9-]*$/)
    .optional(),
  description: z.string().max(500).nullable().optional(),
});
type UpdateCategoryInput = z.infer<typeof UpdateCategorySchema>;
```

### UpdateProductCategoriesInput (product.schemas.ts güncellemesi)

```typescript
// CreateProductSchema ve UpdateProductSchema'ya eklenir:
categoryIds: z.array(z.string().cuid()).optional()
```

---

## Custom Errors (yeni — category.service.ts)

```typescript
export class CategoryNotFoundError extends Error {
  constructor(id: string) {
    super(`Category not found: ${id}`);
    this.name = "CategoryNotFoundError";
  }
}

export class CategorySlugConflictError extends Error {
  constructor(slug: string) {
    super(`Slug already exists: ${slug}`);
    this.name = "CategorySlugConflictError";
  }
}
```

---

## Slug Üretme Kuralları

| Giriş (name) | Üretilen slug |
|---|---|
| `"Sports"` | `"sports"` |
| `"Sports & Outdoors"` | `"sports-outdoors"` |
| `"Electronics & Gadgets"` | `"electronics-gadgets"` |
| `"  Spaces  "` | `"spaces"` |
| `"Café & Bistro"` | `"caf-bistro"` |

Kullanıcı slug sağlarsa sistem üretmez; yalnızca unique kontrolü yapılır.

---

## Veri Hacmi Tahminleri

| Kaynak | Limit |
|---|---|
| `GET /api/admin/categories` | Tüm kategoriler (sayfalama yok — admin managed) |
| `getActiveWithProducts()` carousel | Max 10 ürün/kategori |
| Carousel kategorisi | En az 1 aktif ürün filtresi |
