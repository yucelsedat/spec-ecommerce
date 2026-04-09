# Quickstart: Professional Navbar

**Branch**: `004-navbar`

## Kurulum

```bash
# Branch'e geç
git checkout 004-navbar   # (veya git checkout -b 004-navbar)

# Bağımlılıklar (değişmedi)
npm install

# Migration yok — mevcut DB yeterli
# Seed zaten çalıştırılmışsa atla
npm run seed
```

## Geliştirme Sunucusu

```bash
npm run dev
# → http://localhost:3000
```

## Test Akışı

### US1 — Global Search

1. `http://localhost:3000` → navbar arama kutusuna "head" yaz
2. 300ms sonra öneri dropdown'ı açılır: "Wireless Headphones" ürünü + varsa kategori
3. ArrowDown ile aşağı in → öğe vurgulanır → Enter → ürün detay sayfasına git
4. Geri dön → Escape → dropdown kapanır
5. Arama kutusuna "sports" yaz → Enter → `/search?q=sports` adresine git

### US2 — Categories Dropdown

1. Navbar'da "Categories"e hover yap → dropdown açılır
2. "Electronics", "Sports", "Featured" kategorileri ve ürün sayıları görünür
3. "Sports"a tıkla → `/categories/sports` adresine git (veya 404 — stub yönlendirme)
4. Fare menü dışına çık → dropdown kapanır

### US3 — Sepet Badge

1. `admin@example.com` ile giriş yap
2. Herhangi bir ürün sayfasına git → "Add to Cart" → badge anında 1 gösterir
3. Farklı bir ürün ekle → badge 2 olur
4. Sepet ikonuna tıkla → `/cart` sayfasına git
5. Bir ürünü kaldır → badge düşer → son ürünü de kaldır → badge kaybolur
6. Çıkış yap → sepet ikonuna tıkla → `/auth/login?redirect=/cart` adresine yönlendir

### US4 — Profil Dropdown

1. Giriş yap → navbar sağında email baş harfi olan avatar görün
2. Avatar'a tıkla → dropdown: My Profile, My Orders, Settings, Sign Out görünür
3. ADMIN hesabı için: dropdown'da "Admin Panel" linki de görünür
4. "My Profile"a tıkla → `/profile` stub sayfasına git
5. "Sign Out"a tıkla → çıkış yapılır, "Sign In" + "Register" butonları görünür

### US5 — Mobil

1. Tarayıcıyı 375px genişliğe daralt
2. Logo + sepet + hamburger ikonları görünür; nav linkleri gizlenir
3. Hamburger'a tıkla → drawer açılır, arama ve linkler erişilebilir
4. Drawer içinde arama yap → öneriler çalışır
5. Bir linke tıkla → drawer kapanır

## API Smoke Test (curl)

```bash
# Arama — public, session gerekmez
curl "http://localhost:3000/api/search?q=head"
# → { "products": [...], "categories": [] }

curl "http://localhost:3000/api/search?q=sport"
# → { "products": [...], "categories": [{ "name": "Sports", ... }] }

curl "http://localhost:3000/api/search?q=xyz123notexist"
# → { "products": [], "categories": [] }

# Kısa sorgu (< 2 karakter) — boş yanıt
curl "http://localhost:3000/api/search?q=a"
# → { "products": [], "categories": [] }
```

## Build & Lint

```bash
npm run lint        # 0 hata beklenir
npm run build       # Tüm route'lar compile olmalı
npx tsc --noEmit    # Strict mode geçmeli
```
