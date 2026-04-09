# API Contracts: Professional Navbar

**Branch**: `004-navbar` | **Date**: 2026-04-07
**Auth**: `GET /api/search` public — session gerekmez.
Diğer tüm endpoint'ler mevcut ve değişmez.

---

## US1 — Global Search

### GET /api/search

**Auth**: Public — session zorunlu değil
**Query Params**:
- `q` (string, required) — arama sorgusu
- `limit` (number, optional, default: 5) — ürün sonuç sayısı üst limiti

**Minimum sorgu uzunluğu**: `q` 2 karakterden kısaysa boş sonuç döner (API call yapılmaz —
client-side kısa devre).

**Response 200**:
```json
{
  "products": [
    {
      "id": "cuid",
      "name": "Wireless Headphones",
      "price": "149.00",
      "imageUrl": "https://..."
    }
  ],
  "categories": [
    {
      "id": "cuid",
      "name": "Electronics",
      "slug": "electronics",
      "productCount": 3
    }
  ]
}
```

Ürün limiti: `limit` parametresi (varsayılan 5). Kategori limiti: sabit 3.
Eşleşme yoksa ilgili dizi boş `[]` döner — 404 yerine 200.

**Errors**:
- `400` — `q` parametresi eksik (veya tip hatası)

---

## US2 — Categories Dropdown

### GET /api/admin/categories  *(mevcut, değişmez)*

`CategoriesMenu` bu endpoint'i kullanır. Auth olmadan GET çalışır (mevcut implementasyon).

**Response 200**: `CategorySummaryDTO[]` — name, slug, productCount (mevcut format, değişmez)

---

## US3 — Sepet Badge

### GET /api/cart  *(mevcut, değişmez)*

`CartProvider` mount'ta bu endpoint'i çağırır.

**Response 200**: `CartDTO` — `items: CartItemDTO[]`, her item'da `quantity` alanı mevcut.
Badge count = `items.reduce((sum, item) => sum + item.quantity, 0)`

**Response 401**: Guest kullanıcı → `CartProvider` count = 0 olarak set eder, hata yutulur.

---

## US4 — Profil Dropdown

Profil dropdown yeni API endpoint'i gerektirmez. Mevcut:

- `POST /api/auth/logout` — `ProfileMenu` "Sign Out" menü öğesinde çağrılır *(mevcut, değişmez)*

---

## Client-Side Olaylar (API değil)

### Cart Count Güncelleme

`AddToCartButton` → başarılı `POST /api/cart/items` sonrası:

```typescript
// useCart() hook'u üzerinden
const { incrementCount } = useCart();
incrementCount(quantity);   // Badge optimistic güncelleme
```

`CartProvider`'daki `incrementCount` fonksiyonu `count` state'ini artırır.
Sayfa yenilenmez; `GET /api/cart` tekrar çağrılmaz.

---

## Yeni Route Özeti

| Method | Path | Auth | Değişim |
|--------|------|------|---------|
| GET | `/api/search` | Public | **YENİ** |
| GET | `/api/admin/categories` | Public GET | Mevcut — değişmez |
| GET | `/api/cart` | Session | Mevcut — değişmez |
| POST | `/api/auth/logout` | Session | Mevcut — değişmez |
| GET | `/profile` | Auth required | **YENİ stub** |
| GET | `/settings` | Auth required | **YENİ stub** |
| GET | `/search` | Public | **YENİ** — basic results page |
| GET | `/categories/[slug]` | Public | **YENİ** — category filter page |
