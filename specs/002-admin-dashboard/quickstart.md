# Quickstart: Admin Dashboard & Analytics

**Branch**: `002-admin-dashboard`

## Kurulum (ilk kez)

```bash
# Branch'e geç (zaten açık olmalı)
git checkout 002-admin-dashboard

# Bağımlılıklar (değişmedi)
npm install

# DB ve seed (zaten yapıldıysa atla)
npm run prisma:migrate
npm run seed
```

## Geliştirme Sunucusu

```bash
npm run dev
# → http://localhost:3000
```

## Admin Hesabı

Seed ile oluşturulan hesap:
```
email:    admin@example.com
password: admin1234
```

## Test Akışı

### US6 — Dashboard

1. `admin@example.com` ile giriş yap
2. `/admin` → dashboard sayfası görünmeli
3. Ürün sayısı, sipariş sayısı, toplam gelir doğru mu?
4. Stok < 5 olan ürün varsa "Düşük Stok" bölümünde görünmeli

### US7 — Sipariş Yönetimi

1. Admin olarak giriş → `/admin/orders`
2. Tüm kullanıcıların siparişleri listeleniyor olmalı
3. Bir siparişe tıkla → durum "SHIPPED" yap → kaydedildi mi?
4. Müşteri hesabıyla `/orders/:id`'ye git → yeni durum görünüyor mu?

### US8 — Kullanıcı Yönetimi

1. Admin olarak giriş → `/admin/users`
2. Bir kullanıcının rolünü ADMIN yap
3. O kullanıcıyla giriş → `/admin`'e erişebiliyor mu?
4. Admin kendi rolünü değiştirmeye çalış → hata mesajı görünmeli

## API Smoke Test (curl)

```bash
# Session cookie al (önce login)
curl -c cookies.txt -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"admin1234"}'

# Dashboard stats
curl -b cookies.txt http://localhost:3000/api/admin/stats

# Tüm siparişler
curl -b cookies.txt http://localhost:3000/api/admin/orders

# Sipariş durumu güncelle (id değiştir)
curl -b cookies.txt -X PATCH http://localhost:3000/api/admin/orders/ORDER_ID \
  -H "Content-Type: application/json" \
  -d '{"status":"SHIPPED"}'

# Tüm kullanıcılar
curl -b cookies.txt http://localhost:3000/api/admin/users
```

## Build & Lint

```bash
npm run lint    # 0 hata beklenir
npm run build   # Tüm route'lar compile olmalı
```
