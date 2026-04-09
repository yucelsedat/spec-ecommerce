# Quickstart: Product Categories & Home Carousel

**Branch**: `003-product-categories`

## Kurulum

```bash
# Branch'e geç
git checkout 003-product-categories

# Bağımlılıklar (değişmedi)
npm install

# Migration çalıştır (Category tablosu + join tablosu eklenir)
npm run prisma:migrate

# Seed (kategori örnekleri + ürün atamaları dahil)
npm run seed
```

## Geliştirme Sunucusu

```bash
npm run dev
# → http://localhost:3000
```

## Admin Hesabı

```
email:    admin@example.com
password: admin1234
```

## Test Akışı

### US1 — Admin Kategori Yönetimi

1. `admin@example.com` ile giriş yap
2. `/admin/categories` → tüm kategoriler name, slug ve ürün sayısıyla listelenmeli
3. "Electronics" adında yeni kategori oluştur → slug otomatik `"electronics"` olmalı
4. Adını "Electronics & Gadgets" yap → slug otomatik `"electronics-gadgets"` güncellemeli
5. Sil → listeden kalkmalı; ürünler katalogda görünmeye devam etmeli

### US2 — Ürüne Kategori Atama

1. Admin → `/admin/products` → bir ürünü düzenle
2. Kategori multi-select'te "Electronics" ve "Featured" görünüyor mu?
3. İkisini de seç → kaydet
4. `GET /api/products/:id` → `categories` alanında her ikisi de var mı?
5. Kategorilerin tümünü kaldır → kaydet → ürün hâlâ katalogda görünmeli

### US3 — Ana Sayfa Kategori Carousel

1. Seed'den gelen kategorilere ürün atanmış olmalı
2. `/` → her kategori için başlık + yatay ürün listesi görünmeli
3. Ürünsüz bir kategori oluştur → ana sayfada görünmemeli
4. Bir kategorinin tüm ürünlerini kaldır → o carousel bölümü kaybolmalı

## API Smoke Test (curl)

```bash
# Session cookie al
curl -c cookies.txt -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin1234"}'

# Tüm kategoriler
curl -b cookies.txt http://localhost:3000/api/admin/categories

# Yeni kategori oluştur (slug otomatik)
curl -b cookies.txt -X POST http://localhost:3000/api/admin/categories \
  -H "Content-Type: application/json" \
  -d '{"name":"Featured"}'

# Kategori güncelle (CATEGORY_ID değiştir)
curl -b cookies.txt -X PUT http://localhost:3000/api/admin/categories/CATEGORY_ID \
  -H "Content-Type: application/json" \
  -d '{"name":"Featured Products","description":"Editor picks"}'

# Kategori sil
curl -b cookies.txt -X DELETE http://localhost:3000/api/admin/categories/CATEGORY_ID

# Ürüne kategori ata (PRODUCT_ID, CATEGORY_ID değiştir)
curl -b cookies.txt -X PUT http://localhost:3000/api/products/PRODUCT_ID \
  -H "Content-Type: application/json" \
  -d '{"categoryIds":["CATEGORY_ID"]}'
```

## Build & Lint

```bash
npm run lint    # 0 hata beklenir
npm run build   # Tüm route'lar compile olmalı
npx tsc --noEmit  # Strict mode geçmeli
```
