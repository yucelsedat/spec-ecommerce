# API Contracts: Product Categories & Home Carousel

**Branch**: `003-product-categories` | **Date**: 2026-04-07  
**Auth**: `/api/admin/categories/*` endpoint'leri ADMIN role gerektirir.
Eksik session → 401, yanlış role → 403.

---

## US1 — Admin Kategori Yönetimi

### GET /api/admin/categories

**Auth**: ADMIN  
**Body**: yok

**Response 200**:
```json
[
  {
    "id": "cuid",
    "name": "Electronics",
    "slug": "electronics",
    "description": null,
    "productCount": 5
  },
  {
    "id": "cuid",
    "name": "Sports",
    "slug": "sports",
    "description": "Outdoor & indoor sports gear",
    "productCount": 3
  }
]
```

**Errors**:
- `401` — oturum yok
- `403` — ADMIN değil

---

### POST /api/admin/categories

**Auth**: ADMIN  
**Content-Type**: application/json

**Request Body**:
```json
{
  "name": "Sports",
  "slug": "sports",          // opsiyonel — verilmezse name'den üretilir
  "description": "Outdoor & indoor sports gear"  // opsiyonel
}
```

**Response 201**:
```json
{
  "id": "cuid",
  "name": "Sports",
  "slug": "sports",
  "description": "Outdoor & indoor sports gear",
  "createdAt": "2026-04-07T10:00:00.000Z",
  "updatedAt": "2026-04-07T10:00:00.000Z"
}
```

**Errors**:
- `400` — Zod validation hatası (name boş, slug geçersiz karakter vb.)
- `401` — oturum yok
- `403` — ADMIN değil
- `409` — slug zaten kullanımda

---

### GET /api/admin/categories/:id

**Auth**: ADMIN  
**Body**: yok

**Response 200**:
```json
{
  "id": "cuid",
  "name": "Sports",
  "slug": "sports",
  "description": "Outdoor & indoor sports gear",
  "createdAt": "2026-04-07T10:00:00.000Z",
  "updatedAt": "2026-04-07T10:00:00.000Z"
}
```

**Errors**:
- `401` — oturum yok
- `403` — ADMIN değil
- `404` — kategori bulunamadı

---

### PUT /api/admin/categories/:id

**Auth**: ADMIN  
**Content-Type**: application/json

**Request Body** (tüm alanlar opsiyonel):
```json
{
  "name": "Electronics & Gadgets",
  "slug": "electronics-gadgets",
  "description": "Updated description"
}
```

**Response 200**:
```json
{
  "id": "cuid",
  "name": "Electronics & Gadgets",
  "slug": "electronics-gadgets",
  "description": "Updated description",
  "createdAt": "2026-04-07T10:00:00.000Z",
  "updatedAt": "2026-04-07T11:00:00.000Z"
}
```

**Errors**:
- `400` — Zod validation hatası
- `401` — oturum yok
- `403` — ADMIN değil
- `404` — kategori bulunamadı
- `409` — yeni slug zaten başka kategoride kullanımda

---

### DELETE /api/admin/categories/:id

**Auth**: ADMIN  
**Body**: yok

**Response 204**: (body yok)

Silme sonrası: `_CategoryToProduct` join satırları CASCADE ile kaldırılır.
İlgili `Product` satırları **silinmez**.

**Errors**:
- `401` — oturum yok
- `403` — ADMIN değil
- `404` — kategori bulunamadı

---

## US2 — Ürüne Kategori Atama

Mevcut product endpoint'lerine `categoryIds` alanı eklenir.

### POST /api/products (güncelleme)

**Ek Request Body alanı**:
```json
{
  "name": "...",
  "categoryIds": ["cuid1", "cuid2"]   // opsiyonel — verilmezse kategori atanmaz
}
```

**Ek Response alanı** (ProductDetail):
```json
{
  "id": "cuid",
  "name": "...",
  "categories": [
    { "id": "cuid1", "name": "Electronics", "slug": "electronics" }
  ]
}
```

---

### PUT /api/products/:id (güncelleme)

**Ek Request Body alanı**:
```json
{
  "categoryIds": ["cuid1"]   // set operasyonu — mevcut ilişkiler bu listeyle değiştirilir
                              // boş dizi [] = tüm kategoriler kaldırılır
                              // undefined / alan yok = kategoriler değişmez
}
```

**Errors** (ek):
- `400` — geçersiz `categoryIds` (non-cuid değer)

---

## US3 — Ana Sayfa Carousel (Server Component)

Carousel verisi `GET /` Server Component içinde `getActiveWithProducts()` ile sunucu tarafında
çekilir; ayrı bir public API endpoint sunulmaz.

**Veri yapısı** (CategoryWithProductsDTO):
```typescript
interface CategoryWithProductsDTO {
  id: string;
  name: string;
  slug: string;
  products: {
    id: string;
    name: string;
    price: string;        // toFixed(2)
    imageUrl: string;
    stock: number;
    inStock: boolean;
  }[];
}
```

**ISR**: `export const revalidate = 60` — 60 saniyede bir yeniden oluşturulur (SC-003).

**Kural**: En az 1 aktif (`deletedAt: null`) ürüne sahip kategoriler gösterilir.
Ürünsüz kategoriler carousel'de sessizce atlanır (FR-008).
