# Quickstart: User Profile, Settings & Cart Quantity

**Branch**: `005-user-profile` | **Date**: 2026-04-08

---

## Ön Koşullar

- Node.js 20.x ve npm kurulu
- SQLite veritabanı mevcut (`.env` içinde `DATABASE_URL` tanımlı)
- Mevcut migration'lar uygulanmış (`npx prisma migrate dev` çalıştırılmış)

---

## 1. Branch ve Bağımlılıklar

```bash
git checkout 005-user-profile
npm install
```

Bu spec'te yeni npm bağımlılığı eklenmez. `bcryptjs` zaten `package.json`'da mevcut.

---

## 2. Veritabanı Migration

```bash
npx prisma migrate dev --name add-user-name-fields
npx prisma generate
```

Bu migration `User` tablosuna `firstName TEXT` ve `lastName TEXT` (her ikisi nullable) sütunları ekler. Mevcut kayıtlar `NULL` değer alır.

---

## 3. Geliştirme Sunucusu

```bash
npm run dev
```

---

## 4. El ile Test Senaryoları

### Profil Düzenleme

1. `npm run dev` ile uygulamayı başlat
2. `/auth/register` ile yeni kullanıcı oluştur
3. `/profile`'a git → Ad ve Soyad alanlarının boş geldiğini doğrula
4. "Ali" ve "Yılmaz" gir → "Kaydet" → başarı mesajını gör
5. Sayfayı yenile (F5) → değerlerin kalıcı olduğunu doğrula
6. `curl -b <cookie> http://localhost:3000/api/users/me` → `firstName: "Ali"` döndüğünü kontrol et

### Şifre Değiştirme

1. Profil sayfasında "Şifre Değiştir" bölümünü bul
2. Yanlış mevcut şifre gir → "Mevcut şifre hatalı" hatasını gör
3. Doğru mevcut şifre, yeni şifre (min 8 char), tekrar gir → "Kaydet"
4. Çıkış yap → eski şifreyle giriş dene → başarısız
5. Yeni şifreyle giriş dene → başarılı

### Sepet Quantity

1. Ürün detay sayfasından "Add to Cart"
2. `/cart`'a git → ürünün yanında − ve + butonlarını gör
3. + butonuna bas → miktar artar, subtotal güncellenir, navbar badge değişir
4. Stok sınırına ulaş → + butonu disabled olur
5. − butonuna bas (miktar 1'de) → − butonu disabled olur

### Sipariş İptali

1. Sepete ürün ekle → checkout → sipariş ver
2. `/orders/[id]`'e git → "Siparişi İptal Et" butonunu gör
3. Butona bas → onay dialog'ı açılır → "Vazgeç" → sipariş değişmez
4. Tekrar bas → onayla → sipariş "Cancelled" olur
5. Admin panelinden stok artışını doğrula

---

## 5. Testleri Çalıştır

```bash
# Sadece bu spec'le ilgili unit testler
npx jest tests/unit/services/user.service.test.ts --no-coverage

# Tüm unit testler
npx jest --testPathPattern="tests/unit" --no-coverage

# TypeScript kontrolü
npx tsc --noEmit

# Lint
npm run lint

# Production build
npm run build
```

---

## 6. Seed Verisi (İsteğe Bağlı)

Mevcut `prisma/seed.ts` varsa çalıştır:

```bash
npx prisma db seed
```

Seed'in `firstName`/`lastName` içermesi gerekmez — boş bırakılabilir.

---

## 7. Ortam Değişkenleri

Bu spec'te yeni ortam değişkeni eklenmez. Mevcut `.env`:

```
DATABASE_URL="file:./dev.db"
SESSION_SECRET="en-az-32-karakter-gizli-anahtar"
SESSION_COOKIE_NAME="ecommerce-session"
```
