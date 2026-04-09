# Tasks: Production Hardening

**Input**: Design documents from `/specs/006-production-hardening/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, contracts/hardening-api.md ✅, quickstart.md ✅

**Tests**: Spec'te yeni test dosyası eklenmesi talep edilmemiştir. Mevcut testlerin regression'a karşı çalıştırılması son fazda yapılır.

**Organization**: 8 user story'nin her biri ayrı bir faza ayrılmıştır; story'ler büyük ölçüde bağımsızdır ve paralel ilerlenebilir.

## Format: `[ID] [P?] [Story] Description`

- **[P]**: Farklı dosyalar, bağımlılık yok — paralel çalıştırılabilir
- **[Story]**: Hangi user story'ye ait (US1–US8)
- Her task açıklaması tam dosya yolunu içerir

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Birden fazla user story'nin ihtiyaç duyduğu statik varlıkları oluştur

- [ ] T001 Create `public/placeholder-product.png` — basit gri kare (200×200) statik fallback resim; US6'daki `imageUrl` null/boş kontrolü bu dosyaya fallback yapar

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: US1'in ihtiyaç duyduğu paylaşımlı utility; route handler'lardan çağrılacak

**⚠️ CRITICAL**: US1 rate limiting implementasyonu bu faz tamamlanmadan başlayamaz

- [ ] T002 Create `src/lib/rate-limit.ts` — modül-level `Map<string, {count, resetAt}>` store; `checkRateLimit(ip, limit, windowMs): boolean` ve `getRateLimitHeaders(ip, limit, windowMs): Record<string, string>` fonksiyonları; expired entry cleanup için `setInterval`; `X-Forwarded-For` ile gerçek IP okuma

**Checkpoint**: Rate limit utility hazır — US1 implementasyonu başlayabilir

---

## Phase 3: User Story 1 — Rate Limiting: Brute Force Koruması (Priority: P1) 🎯 MVP

**Goal**: `POST /api/auth/login` (10 req/60s), `POST /api/auth/register` (5 req/60s) ve `GET /api/search` (30 req/60s) endpoint'lerine aynı IP'den limit aşımında `429 Too Many Requests` + `Retry-After: 60` döndür

**Independent Test**: `for i in {1..12}; do curl -s -o /dev/null -w "%{http_code}" -X POST http://localhost:3000/api/auth/login -H "Content-Type: application/json" -d '{"email":"t@t.com","password":"x"}'; echo; done` — ilk 10 istek `200`/`401`, 11. istek `429`

- [ ] T003 [P] [US1] Add rate limit check to `src/app/api/auth/login/route.ts` — handler başında `checkRateLimit(ip, 10, 60000)` çağır; `false` dönerse `{ "error": "Too many requests. Please try again later." }` body ve `Retry-After`, `X-RateLimit-*` headers ile `NextResponse.json(…, { status: 429 })` döndür
- [ ] T004 [P] [US1] Add rate limit check to `src/app/api/auth/register/route.ts` — handler başında `checkRateLimit(ip, 5, 60000)` çağır; limit aşımında 429 yanıtı (T003 ile aynı pattern)
- [ ] T005 [P] [US1] Add rate limit check to `src/app/api/search/route.ts` — handler başında `checkRateLimit(ip, 30, 60000)` çağır; limit aşımında 429 yanıtı (T003 ile aynı pattern)

**Checkpoint**: Rate limiting tamamlandı — curl testi ile doğrula (quickstart.md US1 senaryosu)

---

## Phase 4: User Story 2 — Security Headers: Tarayıcı Güvenliği (Priority: P1)

**Goal**: Her HTTP yanıtında CSP (nonce-based), HSTS, X-Frame-Options, X-Content-Type-Options, Referrer-Policy ve Permissions-Policy başlıkları; `images.remotePatterns` wildcard kaldırılır

**Independent Test**: `curl -I http://localhost:3000 | grep -E "content-security-policy|strict-transport|x-frame|x-content-type|referrer-policy|permissions-policy"` — tüm başlıklar görünmeli

- [ ] T006 [US2] Update `src/middleware.ts` — her request için `crypto.randomUUID()` ile nonce üret; `x-nonce` request header'ına ekle; `Content-Security-Policy` response header'ını nonce-based direktiflerle set et (`default-src 'self'; script-src 'self' 'nonce-{nonce}' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';`)
- [ ] T007 [US2] Update `next.config.ts` — `headers()` async fonksiyonuna `Strict-Transport-Security: max-age=63072000; includeSubDomains`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy: camera=(), microphone=(), geolocation=()` ekle; `images.remotePatterns` içindeki `hostname: "**"` wildcard'ı kaldır, yalnızca meşru CDN domain'lerini listele

**Checkpoint**: Security headers tamamlandı — curl -I testi ile doğrula (quickstart.md US2 senaryosu)

---

## Phase 5: User Story 3 — Veritabanı Index'leri: Sorgu Performansı (Priority: P1)

**Goal**: `Order`, `CartItem`, `OrderItem` ve `Product` modellerinde `@@index` direktifleri eklenir; additive migration uygulanır

**Independent Test**: `npx prisma migrate dev --name add-performance-indexes` başarıyla çalışmalı; `cat prisma/migrations/*/migration.sql | grep "CREATE INDEX"` çıktısında index ifadeleri görünmeli

- [ ] T008 [US3] Update `prisma/schema.prisma` — `Order` modeline `@@index([userId])` ve `@@index([status])`, `CartItem` modeline `@@index([cartId])`, `OrderItem` modeline `@@index([orderId])`, `Product` modeline `@@index([name])` direktiflerini ekle; ardından `npx prisma migrate dev --name add-performance-indexes && npx prisma generate` çalıştır

**Checkpoint**: DB index migration tamamlandı — `npx prisma db execute --stdin <<< "PRAGMA index_list('Order');"` ile doğrula

---

## Phase 6: User Story 4 — Admin Dashboard: İstatistik Paneli (Priority: P1)

**Goal**: `/admin` sayfasında toplam kullanıcı, sipariş, gelir (CANCELLED hariç) ve düşük stoklu ürünler (stock ≤ 5) görünür; `GET /api/admin/stats` admin session kontrolü yapar

**Independent Test**: Admin olarak giriş → `/admin` → stat kartları görünür; `curl -b <cookie> http://localhost:3000/api/admin/stats` → `{ totalUsers, totalOrders, totalRevenue, lowStockProducts }` JSON döner

- [ ] T009 [US4] Implement `getDashboardStats()` in `src/services/analytics.service.ts` — `DashboardStatsDTO` ve `LowStockProductDTO` interface'lerini export et; `prisma.$transaction([prisma.user.count(), prisma.order.aggregate({ where: { status: { not: "CANCELLED" } }, _count: { _all: true }, _sum: { totalAmount: true } }), prisma.product.findMany({ where: { deletedAt: null, stock: { lte: 5 } }, select: { id, name, stock }, orderBy: { stock: "asc" }, take: 20 })])` ile paralel sorgula; `totalRevenue` için `toFixed(2)` kullan
- [ ] T010 [US4] Update `src/app/api/admin/stats/route.ts` — admin session kontrolü ekle (session yoksa 401, admin değilse 403); `getDashboardStats()` çağır; sonucu `NextResponse.json()` ile döndür
- [ ] T011 [US4] Update `src/app/admin/page.tsx` — server component olarak `getDashboardStats()` çağır; `totalUsers`, `totalOrders`, `totalRevenue` için stat kartları render et; `lowStockProducts.length > 0` ise uyarı bölümünde ürün adı ve stok listesi göster, yoksa "Tüm ürünler yeterli stokta" mesajı göster

**Checkpoint**: Admin dashboard tamamlandı — `/admin` sayfasında tüm stat kartlarının göründüğünü doğrula

---

## Phase 7: User Story 5 — Admin Kullanıcı Listesi: Sayfalama (Priority: P2)

**Goal**: `GET /api/admin/users?page=1&limit=20` ile sayfalı yanıt; `meta: { total, page, limit, totalPages }` içerir; limit max 100'de clamp edilir

**Independent Test**: `curl -b <cookie> "http://localhost:3000/api/admin/users?page=1&limit=5"` → 5 kullanıcı + meta; `limit=500` → 100'e clamp

- [ ] T012 [US5] Update `getAllUsers()` in `src/services/user.service.ts` — imzayı `getAllUsers(page?: number, limit?: number): Promise<PaginatedUsersDTO>` şeklinde güncelle; `PaginatedUsersDTO` ve `PaginationMeta` interface'lerini export et; `page` min 1, `limit` min 1 max 100 clamp; `skip = (page-1)*limit`; `Promise.all([prisma.user.findMany({ skip, take: limit, orderBy: { createdAt: "desc" }, select: { id, email, role, createdAt } }), prisma.user.count()])` ile paralel sorgula; `totalPages: Math.ceil(total/limit)` hesapla
- [ ] T013 [US5] Update `src/app/api/admin/users/route.ts` — `request.nextUrl.searchParams` ile `page` ve `limit` query param'larını parse et; Zod ile validate et (varsayılan page=1, limit=20); güncellenmiş `getAllUsers(page, limit)` çağır; `{ users, meta }` döndür
- [ ] T014 [US5] Update `src/app/admin/users/page.tsx` — URL'den `searchParams.page` oku; "Önceki" ve "Sonraki" butonları ekle (page=1'de Önceki disabled, son sayfada Sonraki disabled); toplam kullanıcı sayısını ve mevcut sayfa bilgisini göster

**Checkpoint**: Pagination tamamlandı — sayfa 1 ve 2 sonuçlarının farklı kullanıcılar getirdiğini doğrula

---

## Phase 8: User Story 6 — next/image: Resim Optimizasyonu (Priority: P2)

**Goal**: `ProductCard` ve ürün detay sayfasındaki `<img>` tag'leri Next.js `<Image>` bileşeniyle değiştirilir; null/boş `imageUrl` için placeholder fallback

**Independent Test**: `/products/[id]` sayfasını DevTools ile aç → Network tab'ında `.webp` formatında resim yüklenmeli; `npx tsc --noEmit` sıfır hata

- [ ] T015 [US6] Update `src/components/product/ProductCard.tsx` — `import Image from "next/image"` ekle; `<img>` → `<Image>`; `src={imageUrl?.trim() ? imageUrl : "/placeholder-product.png"}`, `alt`, `width`, `height` prop'larını sağla; TypeScript strict mode uyumlu
- [ ] T016 [US6] Update `src/app/products/[id]/page.tsx` — hero ürün resminde `<img>` → `<Image priority>`; `src={imageUrl?.trim() ? imageUrl : "/placeholder-product.png"}`; `alt`, `width`, `height` prop'larını sağla

**Checkpoint**: next/image tamamlandı — DevTools'ta WebP formatında resim yüklemesini doğrula; `npx tsc --noEmit` sıfır hata

---

## Phase 9: User Story 7 — Sipariş Durumu Tutarlılığı: CANCELLED Schema Düzeltmesi (Priority: P2)

**Goal**: `OrderStatusUpdateSchema`'ya `"CANCELLED"` eklenir; admin panelinden sipariş iptali artık 400 değil 200 döner

**Independent Test**: `curl -b <cookie> -X PATCH http://localhost:3000/api/admin/orders/<id> -H "Content-Type: application/json" -d '{"status":"CANCELLED"}'` → 200 döner

- [ ] T017 [US7] Update `src/lib/validation/admin.schemas.ts` — `OrderStatusUpdateSchema`'daki `z.enum(["PLACED", "SHIPPED", "DELIVERED"])` ifadesine `"CANCELLED"` ekle; izin verilen tüm değerler: `["PLACED", "SHIPPED", "DELIVERED", "CANCELLED"]`

**Checkpoint**: CANCELLED schema fix tamamlandı — PATCH isteği ile doğrula; geçersiz status için 400 hâlâ dönmeli

---

## Phase 10: User Story 8 — Session Secret Doğrulaması: Güvenli Başlatma (Priority: P2)

**Goal**: `SESSION_SECRET` eksik veya 32 karakterden kısaysa uygulama başlarken açık hata fırlatır; sessiz başarısızlık olmaz

**Independent Test**: `SESSION_SECRET="" npm run dev 2>&1 | grep SESSION_SECRET` → `"SESSION_SECRET environment variable is required"` mesajı görünmeli

- [ ] T018 [US8] Update `src/lib/session.ts` — modül scope'una (export'ların dışına, import sırası korunarak) startup validation ekle: `const secret = process.env.SESSION_SECRET; if (!secret) throw new Error("SESSION_SECRET environment variable is required"); if (secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters")`

**Checkpoint**: Session validation tamamlandı — kısa ve eksik secret senaryolarını test et (quickstart.md US8 senaryosu)

---

## Phase 11: Polish & Cross-Cutting Concerns

**Purpose**: Tüm değişikliklerin kalite kontrolleri; regression doğrulaması

- [ ] T019 [P] Run `npx tsc --noEmit` → sıfır TypeScript hatası; `npm run lint` → sıfır ESLint uyarısı; `npm run build` → production build başarılı (SC-009 kriterleri)
- [ ] T020 [P] Run `npm test` → mevcut tüm unit testler geçer; regression yok (SC-010 kriteri); CANCELLED eklenmesinden etkilenen test dosyaları varsa güncelle

**Checkpoint**: Tüm kalite kontrolleri yeşil — production deployment için hazır

---

## Dependencies & Execution Order

### Phase Dependencies

- **Setup (Phase 1)**: Bağımlılık yok — hemen başlanabilir
- **Foundational (Phase 2)**: Setup tamamlandıktan sonra — US1'i bloklar
- **US1 (Phase 3)**: Phase 2 tamamlandıktan sonra — T003/T004/T005 kendi aralarında paralel
- **US2–US8 (Phase 4–10)**: Phase 1 tamamlandıktan sonra birbirleriyle bağımsız — paralel ilerlenebilir
- **Polish (Phase 11)**: Tüm user story fazları tamamlandıktan sonra

### User Story Dependencies

| Story | Başlangıç Koşulu | Diğer Story'lere Bağımlılık |
|-------|-------------------|----------------------------|
| US1 (Rate Limiting) | Phase 2 tamamlanmalı | Yok |
| US2 (Security Headers) | Phase 1 tamamlanmalı | Yok |
| US3 (DB Indexes) | Phase 1 tamamlanmalı | Yok |
| US4 (Admin Dashboard) | Phase 1 tamamlanmalı | Yok |
| US5 (Pagination) | Phase 1 tamamlanmalı | Yok |
| US6 (next/image) | T001 (placeholder.png) tamamlanmalı | Yok |
| US7 (CANCELLED) | Phase 1 tamamlanmalı | Yok |
| US8 (Session) | Phase 1 tamamlanmalı | Yok |

### Parallel Opportunities

- **Phase 1 sonrası**: US2, US3, US4, US5, US6, US7, US8 tamamen bağımsız — tüm stories paralel başlayabilir
- **US1 içinde**: T003, T004, T005 farklı dosyalar — paralel
- **US4 içinde**: T009 → T010 → T011 sıralı (T010 T009'a, T011 T010'a bağlı)
- **Polish**: T019 ve T020 paralel

---

## Parallel Example: P1 Stories (Sonrası Phase 2)

```bash
# US1 (T003/T004/T005) + US2 (T006/T007) + US3 (T008) + US4 (T009) paralel başlatılabilir:
Task: "T003 — login rate limit"
Task: "T004 — register rate limit"
Task: "T005 — search rate limit"
Task: "T006 — middleware nonce+CSP"
Task: "T007 — next.config.ts security headers"
Task: "T008 — prisma schema indexes + migration"
Task: "T009 — getDashboardStats implementation"
```

---

## Implementation Strategy

### MVP First (US1 + US2 + US3 + US4 — P1 Stories)

1. Phase 1: Setup (T001)
2. Phase 2: Foundational (T002)
3. Phase 3–6: US1, US2, US3, US4 paralel
4. **STOP and VALIDATE**: quickstart.md test senaryoları US1–US4 için çalıştır
5. P2 stories'e geç veya deploy

### Incremental Delivery

1. Setup + Foundational → hazır
2. US1 (Rate Limiting) → test → güvenlik katmanı aktif
3. US2 (Security Headers) → test → browser security aktif
4. US3 (DB Indexes) → test → performans artışı
5. US4 (Admin Dashboard) → test → admin anlamlı veri görür
6. US5–US8 (P2) → test → tüm gap'ler kapatıldı
7. Polish → build yeşil → production'a hazır

---

## Notes

- `[P]` marker = farklı dosyalar, bağımlılık yok — paralel çalıştırılabilir
- `[USN]` label = o user story'ye izlenebilirlik
- Testler bu spec'te yeni test dosyası eklenmesi olarak talep edilmemiştir; yalnızca mevcut testlerin regression kontrolü yapılır (T020)
- Her task sonrası `git commit` önerilir
- `npx prisma migrate dev` çalıştırılmadan önce `DATABASE_URL` env var'ının ayarlı olduğundan emin ol
- US6 tamamlanmadan önce T001 (placeholder image) mevcut olmalıdır
