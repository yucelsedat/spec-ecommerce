# Quickstart & Manuel Test Rehberi: Design System

**Phase 1 Output** | Spec: [spec.md](spec.md) | Data Model: [data-model.md](data-model.md)

---

## Gereksinimler

- Node.js 20.x LTS
- `.env` dosyası hazır (mevcut kurulum yeterli — DB değişikliği yok)

---

## Kurulum & Başlatma

```bash
# Bağımlılıklar zaten kurulu; design system saf UI değişikliği
npm run dev
# → http://localhost:3000
```

---

## Doğrulama Kontrol Listesi

### 1. Font Yükleme (US1)

```
1. http://localhost:3000 → aç
2. DevTools → Elements → <body> elementini seç
3. Computed → font-family değerini kontrol et:
   ✅ "Inter" içermeli (sistem fontu değil)
4. DevTools → Network → Font filter
   ✅ Google Fonts CDN isteği OLMAMALI (self-hosted)
5. Lighthouse → Performance → CLS skoru
   ✅ 0.000 olmalı (font swap shimmy yok)
```

### 2. Color Token Sistemi (US2)

```
1. http://localhost:3000/products → "Add to Cart" butonuna bak
   ✅ Indigo/mor ton (brand-600), mavi değil
2. http://localhost:3000/products → "Add to Cart" hover
   ✅ Koyu indigo (brand-700)
3. DevTools → Elements → button.bg-brand-600
   ✅ Tailwind class'ı brand-600, blue-600 değil
4. tailwind.config.ts kaynak kodunda → brand/success/warning/error/neutral tanımlı
```

### 3. Button Varyantları ve Boyutlar (US3)

```
1. http://localhost:3000/cart → sayfayı aç
   ✅ "Continue Shopping" (ghost/outline) ile "Checkout" (primary) görsel ağırlık farkı belirgin
2. DevTools → "Continue Shopping" butonu → sınıfları kontrol et:
   ✅ bg-transparent, text-brand-600 → hover:bg-brand-50
3. Admin panelde küçük action butonları (sm boyutu):
   ✅ px-3 py-1.5 text-xs uygulanmış
4. Button disabled state:
   ✅ opacity-50 + cursor-not-allowed
5. Button isLoading state:
   ✅ Spinner görünür, tıklanamaz (disabled)
```

### 4. Input & Label Bileşenleri (US4)

```
1. http://localhost:3000/auth/login → aç
   ✅ "Email" ve "Password" label'ları input'ların üzerinde görünmeli
   ✅ Label font: text-sm font-medium text-neutral-700
2. Email input'a tıkla (focus):
   ✅ Indigo focus ring (ring-brand-500), mavi değil
3. Formu boş submit et:
   ✅ Border kırmızı (border-error-500), ring kırmızı (ring-error-500)
4. http://localhost:3000/auth/register → ayn kontroller
   ✅ firstName, lastName, email, password label'ları mevcut
5. Tab ile navigate et:
   ✅ Her input'ta belirgin focus ring görünür
```

### 5. Badge & Status Chip Sistemi (US5)

**StockBadge:**
```
1. http://localhost:3000/products → ürün listesi
   ✅ Stok > 10: "In Stock" — yeşil (success)
   ✅ Stok 1-10: "Low Stock" — sarı/amber (warning)
   ✅ Stok = 0: "Out of Stock" — kırmızı (error)
   
Admin'de test verileri oluşturmak için DB'de stok değerlerini ayarla:
→ Prisma Studio: npx prisma studio
```

**Admin Order Status Badge:**
```
2. http://localhost:3000/admin/orders → sipariş listesi
   ✅ PLACED → gri (neutral)
   ✅ SHIPPED → mor/indigo (brand)
   ✅ DELIVERED → yeşil (success)
   ✅ CANCELLED → kırmızı (error)
```

---

## Build Doğrulama

```bash
# TypeScript kontrolü
npx tsc --noEmit
# ✅ 0 hata

# Lint
npm run lint
# ✅ 0 uyarı

# Build
npm run build
# ✅ Başarılı; CSS dosyası küçük (purged tokens)

# Testler
npm test
# ✅ 45/45 pass
```

---

## Olası Sorunlar & Çözümler

| Sorun | Çözüm |
|---|---|
| `brand-600` sınıfı CSS'de görünmüyor | `tailwind.config.ts` content array doğru mu? `src/**/*.{ts,tsx}` içermeli |
| Font yüklenmiyor | `next/font/google` import'u `layout.tsx`'te `"use client"` olmayan Server Component'te mi? |
| `warning` variant Badge'de TypeScript hatası | `Badge.tsx` interface'ine `"warning"` eklendi mi? |
| Test'ler başarısız | UI değişiklikleri 45 servis testini etkilemez — test dosyaları kontrol et |
| Tailwind JIT class'ları generate edilmiyor | `npm run dev` restart — JIT cache'ini temizler |
