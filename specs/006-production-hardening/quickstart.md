# Quickstart: Production Hardening

**Branch**: `006-production-hardening` | **Date**: 2026-04-08

---

## Ön Koşullar

- Node.js 20.x ve npm kurulu
- Mevcut 001–005 spec kodu mevcut (tüm servisler, route'lar, bileşenler implement edilmiş)
- `.env` dosyasında `DATABASE_URL`, `SESSION_SECRET` (min 32 karakter) mevcut

---

## 1. Branch ve Kurulum

```bash
git checkout 006-production-hardening
npm install
# Yeni paket eklenmez — tüm bağımlılıklar mevcut
```

---

## 2. Veritabanı Migration (Index'ler)

```bash
npx prisma migrate dev --name add-performance-indexes
npx prisma generate
```

Oluşturulan SQL'de `CREATE INDEX` ifadelerini doğrula:

```bash
cat prisma/migrations/*/migration.sql | grep "CREATE INDEX"
```

---

## 3. Geliştirme Sunucusu

```bash
npm run dev
```

---

## 4. El ile Test Senaryoları

### US1: Rate Limiting Testi

```bash
# Login endpoint rate limit testi (11. istek 429 dönmeli)
for i in {1..12}; do
  STATUS=$(curl -s -o /dev/null -w "%{http_code}" \
    -X POST http://localhost:3000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test@test.com","password":"wrong"}')
  echo "İstek $i: HTTP $STATUS"
done
```

Beklenen: İlk 10 istek `200` veya `401`, 11. istek `429`.

```bash
# 429 yanıtında Retry-After başlığını kontrol et
curl -v -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"a@a.com","password":"x"}' 2>&1 | grep -i "retry-after\|429"
```

### US2: Security Headers Testi

```bash
curl -I http://localhost:3000 | grep -E "content-security-policy|strict-transport|x-frame|x-content-type|referrer-policy|permissions-policy"
```

Beklenen çıktı (tüm başlıklar görünmeli):
```
content-security-policy: default-src 'self'; ...
strict-transport-security: max-age=63072000; ...
x-frame-options: DENY
x-content-type-options: nosniff
referrer-policy: strict-origin-when-cross-origin
permissions-policy: camera=(), microphone=(), geolocation=()
```

### US3: DB Index Doğrulama

```bash
# SQLite içinde index'leri listele
npx prisma db execute --stdin <<< "PRAGMA index_list('Order');"
npx prisma db execute --stdin <<< "PRAGMA index_list('CartItem');"
npx prisma db execute --stdin <<< "PRAGMA index_list('Product');"
```

### US4: Admin Dashboard Testi

1. Admin hesabıyla giriş yap → `/admin`'e git
2. Stat kartlarının göründüğünü doğrula (toplam kullanıcı, sipariş, gelir)
3. Düşük stoklu ürün varsa uyarı bölümünde listelendiğini doğrula
4. API testi:
```bash
curl -b <admin-cookie> http://localhost:3000/api/admin/stats
# Beklenen: { totalUsers, totalOrders, totalRevenue, lowStockProducts }
```

### US5: Pagination Testi

```bash
# Sayfa 1
curl -b <admin-cookie> "http://localhost:3000/api/admin/users?page=1&limit=5"
# Beklenen: { users: [...5 kullanıcı], meta: { total, page: 1, limit: 5, totalPages } }

# Limit cap testi
curl -b <admin-cookie> "http://localhost:3000/api/admin/users?limit=500"
# Beklenen: limit 100'e clamp edilmiş
```

### US6: next/image Testi

1. `/products` sayfasını aç → Chrome DevTools → Elements → `<img>` tag'i yerine `<img>` (Next.js Image render eder) görünmeli
2. Network tab → ürün resmi `.webp` olarak yüklenmeli
3. `imageUrl` boş olan ürün → placeholder resim görünmeli, hata yok

### US7: CANCELLED Status Testi

```bash
# Admin panelinden bir siparişi CANCELLED yap
curl -b <admin-cookie> -X PATCH http://localhost:3000/api/admin/orders/<orderId> \
  -H "Content-Type: application/json" \
  -d '{"status": "CANCELLED"}'
# Beklenen: 200, sipariş durumu CANCELLED
```

### US8: Session Secret Validation Testi

```bash
# SESSION_SECRET olmadan test
SESSION_SECRET="" npm run dev 2>&1 | grep "SESSION_SECRET"
# Beklenen: "SESSION_SECRET environment variable is required" hatası

SESSION_SECRET="short" npm run dev 2>&1 | grep "SESSION_SECRET"
# Beklenen: "SESSION_SECRET must be at least 32 characters" hatası
```

---

## 5. Build ve Kalite Kontrolleri

```bash
npx tsc --noEmit        # TypeScript strict mode — sıfır hata
npm run lint            # ESLint — sıfır uyarı
npm run build           # Production build — başarılı
npm test                # Mevcut unit testler — hepsi geçer (regression yok)
```

---

## 6. Ortam Değişkenleri

Bu spec yeni ortam değişkeni eklemez. Mevcut `.env`:

```
DATABASE_URL="file:./dev.db"
SESSION_SECRET="en-az-32-karakter-gizli-anahtar-buraya"  # min 32 char (zorunlu)
SESSION_COOKIE_NAME="ecommerce-session"
```

**Önemli**: `SESSION_SECRET` artık startup'ta 32 karakter uzunluk kontrolüne tabi; kısa veya eksik secret ile uygulama başlamaz.
