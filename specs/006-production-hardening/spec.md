# Feature Specification: Production Hardening

**Feature Branch**: `006-production-hardening`
**Created**: 2026-04-08
**Status**: Draft
**Input**: Mevcut 001–005 spec'lerinin tamamlanmasının ardından yapılan production-readiness analizi; uygulamanın gerçek bir ortama deploy edilebilmesi için kapatılması gereken güvenlik, performans ve doğruluk boşlukları.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Rate Limiting: Brute Force Koruması (Priority: P1)

Bir saldırgan login veya register endpoint'ine saniyeler içinde yüzlerce istek gönderse bile sistem bu istekleri otomatik olarak reddeder. Gerçek bir kullanıcı normal hızda giriş yaparken hiçbir kısıtlamayla karşılaşmaz. Aşırı istek gönderen IP'ye `429 Too Many Requests` döner ve `Retry-After` başlığı ile ne kadar beklemesi gerektiği bildirilir.

**Why this priority**: Rate limiting olmadan login endpoint'i parola kaba kuvvet saldırısına, register endpoint'i ise sahte hesap oluşturmaya açıktır. Bu, her production servisinin olmazsa olmaz güvenlik katmanıdır.

**Independent Test**: `curl` ile aynı IP'den 10 saniyede 20'den fazla `POST /api/auth/login` isteği gönder → 21. istekten itibaren `429` gelsin, gövdede `{ "error": "Too many requests" }` ve `Retry-After` başlığı görünsün → 60 saniye bekle → tekrar istek gönder → `200` veya `401` (normal davranış) dönsün.

**Acceptance Scenarios**:

1. **Given** aynı IP'den 60 saniye içinde 10'dan fazla `POST /api/auth/login` isteği gelirse,
   **When** 11. istek ulaşırsa, **Then** `429 Too Many Requests` ve `Retry-After: 60` başlığı döner.
2. **Given** aynı IP'den 60 saniye içinde 5'ten fazla `POST /api/auth/register` isteği gelirse,
   **When** 6. istek ulaşırsa, **Then** `429` döner.
3. **Given** aynı IP'den 60 saniye içinde 30'dan fazla `GET /api/search` isteği gelirse,
   **When** 31. istek ulaşırsa, **Then** `429` döner.
4. **Given** normal bir kullanıcı eşiğin altında kaldığı sürece, **When** istek gönderirse,
   **Then** herhangi bir kısıtlamayla karşılaşmaz; yanıtlar normalde olduğu gibi gelir.
5. **Given** bekleme süresi dolduktan sonra aynı IP tekrar istek gönderirse,
   **Then** limit sıfırlanmış olur ve istek normal şekilde işlenir.

---

### User Story 2 — Security Headers: Tarayıcı Güvenliği (Priority: P1)

Uygulama her HTTP yanıtında güvenlik başlıklarını gönderir. Bir test aracı (Lighthouse, SecurityHeaders.com) uygulamayı taradığında A veya üstü bir puan verir. Özellikle XSS saldırısı denemeleri `Content-Security-Policy` tarafından engellenir; uygulamanın iframe içine alınması `X-Frame-Options` ile önlenir.

**Why this priority**: Modern tarayıcılar bu başlıkları destekler; eklemek sadece konfigürasyon değişikliğidir. Eksik olduğunda XSS, clickjacking ve protocol downgrade saldırıları kolaylaşır.

**Independent Test**: `curl -I http://localhost:3000` çıktısında şu başlıklar görünmeli: `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`. `next.config.ts`'deki image `hostname` listesi `"**"` yerine yalnızca meşru CDN domainlerini içermelidir.

**Acceptance Scenarios**:

1. **Given** herhangi bir sayfaya HTTP isteği yapılırsa, **When** yanıt gelirse,
   **Then** `Content-Security-Policy` başlığı mevcuttur ve `default-src 'self'` direktifi içerir.
2. **Given** herhangi bir sayfaya HTTP isteği yapılırsa, **When** yanıt gelirse,
   **Then** `Strict-Transport-Security: max-age=63072000; includeSubDomains` başlığı mevcuttur.
3. **Given** herhangi bir sayfaya HTTP isteği yapılırsa, **When** yanıt gelirse,
   **Then** `X-Frame-Options: DENY` başlığı mevcuttur; sayfa iframe içine alınamaz.
4. **Given** `next.config.ts`'deki `images.remotePatterns`, **When** uygulama başladığında,
   **Then** `hostname: "**"` wildcard kullanılmaz; yalnızca izin verilen domain'ler listelenir.
5. **Given** `Permissions-Policy` başlığı, **When** herhangi bir yanıtta görüntülenirse,
   **Then** gereksiz browser API'leri (camera, microphone, geolocation) kapalıdır.

---

### User Story 3 — Veritabanı Index'leri: Sorgu Performansı (Priority: P1)

Uygulama büyüdükçe (binlerce kullanıcı, onbinlerce sipariş) sık kullanılan sorgular yavaşlamaz. Bir admin kullanıcı listesini açtığında ya da bir müşteri sipariş geçmişini görüntülediğinde yanıt süresi kabul edilebilir seviyelerde kalır çünkü ilgili sütunlar index'lidir.

**Why this priority**: Index'ler şu anda sıfır satırlık bir tabloda fark yaratmaz ama production verisiyle tam tablo taraması anlamına gelir. Sonradan eklemek mevcut migration'lara dokunmadan yapılabilir; erken eklemek maliyetsizdir.

**Independent Test**: `prisma/schema.prisma`'da `Order`, `CartItem`, `OrderItem` ve `Product` modellerinde `@@index` direktifleri görünmelidir. `npx prisma migrate dev` başarıyla çalışmalı ve oluşturulan SQL'de `CREATE INDEX` ifadeleri yer almalıdır.

**Acceptance Scenarios**:

1. **Given** `Order` modeli, **When** schema incelenirse, **Then** `userId` ve `status` alanları için `@@index` tanımı mevcuttur.
2. **Given** `CartItem` modeli, **When** schema incelenirse, **Then** `cartId` alanı için `@@index` tanımı mevcuttur.
3. **Given** `OrderItem` modeli, **When** schema incelenirse, **Then** `orderId` alanı için `@@index` tanımı mevcuttur.
4. **Given** `Product` modeli, **When** schema incelenirse, **Then** `name` alanı için `@@index` tanımı mevcuttur.
5. **Given** `npx prisma migrate dev --name add-performance-indexes` çalıştırılırsa,
   **Then** migration başarıyla uygulanır; mevcut veri korunur; rollback gerektirmez.

---

### User Story 4 — Admin Dashboard: İstatistik Paneli (Priority: P1)

Bir admin kullanıcı `/admin`'e gittiğinde boş bir sayfa veya 404 görmez; bunun yerine toplam kullanıcı sayısı, toplam sipariş sayısı, toplam gelir ve düşük stoklu ürünler gibi özet bilgileri içeren bir dashboard görür. Bu veriler tek bir API çağrısıyla (`GET /api/admin/stats`) alınır.

**Why this priority**: `analytics.service.ts`'deki `getDashboardStats()` fonksiyonu stub olarak bırakılmış, `/admin/page.tsx` bu fonksiyon çağrılmadan render ediliyor. Admin kullanıcı girdiğinde anlamlı bir sayfa görmesi temel kullanılabilirlik gereksinimidir.

**Independent Test**: Admin hesabıyla giriş yap → `/admin`'e git → toplam kullanıcı sayısı, toplam sipariş sayısı, toplam gelir ve stoku 5'in altındaki ürünlerin listesi görünsün. Yeni bir sipariş ver → admin dashboard'u yenile → sipariş sayısı ve gelir artsın.

**Acceptance Scenarios**:

1. **Given** admin kullanıcı `/admin`'e girdiğinde, **When** sayfa yüklenirse,
   **Then** toplam kullanıcı sayısı, toplam sipariş sayısı, toplam gelir (TL) ve düşük stoklu ürün sayısı görüntülenir.
2. **Given** `GET /api/admin/stats` çağrıldığında, **When** admin session'ı geçerliyse,
   **Then** `{ totalUsers, totalOrders, totalRevenue, lowStockProducts: [...] }` yapısında JSON döner.
3. **Given** `GET /api/admin/stats` çağrıldığında, **When** session admin değilse,
   **Then** `403 Forbidden` döner.
4. **Given** stoku 5 veya altında olan ürünler varsa, **When** dashboard yüklenirse,
   **Then** bu ürünler uyarı alanında listelenir (ürün adı ve mevcut stok).
5. **Given** düşük stoklu ürün yoksa, **When** dashboard yüklenirse,
   **Then** uyarı alanı gizlenir veya "Tüm ürünler yeterli stokta" mesajı gösterilir.

---

### User Story 5 — Admin Kullanıcı Listesi: Sayfalama (Priority: P2)

Bir admin kullanıcı yönetim sayfasını açtığında tüm kullanıcı listesi tek seferde yüklenmez; sayfa bazlı (veya offset bazlı) yükleme ile çalışır. Böylece sistemde binlerce kullanıcı olsa bile sayfa hızlıca açılır.

**Why this priority**: `getAllUsers()` şu anda `findMany()` ile limit koymadan tüm tabloyu çekiyor. 10.000 kullanıcıda bu sorgu hem yavaş hem de gereksiz bellek tüketimine yol açar.

**Independent Test**: `GET /api/admin/users?page=1&limit=20` → ilk 20 kullanıcı gelsin, `meta: { total, page, limit, totalPages }` içersin. `page=2` → sonraki 20 kullanıcı gelsin. Toplam kullanıcı sayısı `meta.total`'e eşit olsun.

**Acceptance Scenarios**:

1. **Given** `GET /api/admin/users` çağrıldığında, **When** `page` ve `limit` parametre gönderilmezse,
   **Then** varsayılan olarak ilk 20 kullanıcı döner.
2. **Given** `GET /api/admin/users?page=2&limit=10` çağrıldığında, **When** admin session'ı geçerliyse,
   **Then** 11.–20. kullanıcılar ve `meta: { total, page: 2, limit: 10, totalPages }` döner.
3. **Given** son sayfanın ötesinde bir `page` değeri istenirse, **When** API çağrılırsa,
   **Then** boş `users: []` ve doğru `meta` döner; hata olmaz.
4. **Given** `limit > 100` gönderilirse, **When** API çağrılırsa,
   **Then** limit `100` olarak yukarıdan sınırlandırılır; daha fazla kayıt döndürülmez.
5. **Given** admin kullanıcı yönetim sayfası yüklendiğinde, **When** kullanıcı listesi görüntülenirse,
   **Then** sayfalama kontrolü (Önceki / Sonraki veya sayfa numaraları) UI'da görünür.

---

### User Story 6 — next/image: Resim Optimizasyonu (Priority: P2)

Ürün resimleri `<img>` HTML tag'i yerine Next.js `<Image>` bileşeniyle render edilir. Bu sayede resimler otomatik olarak WebP formatına dönüştürülür, lazy load edilir ve doğru boyutlarda sunulur. Sayfa açılış performansı (LCP skoru) iyileşir.

**Why this priority**: Tüm ürün resimleri `<img>` tag'i kullanıyor; Next.js Image optimizasyonu tamamen devre dışı. E-ticaret sitelerinde resim yükleme, kullanıcı deneyiminin ve SEO'nun kritik bileşenidir.

**Independent Test**: `/products/[id]` sayfasını Chrome DevTools ile aç → Network tab'ında ürün resminin `.webp` veya boyutlandırılmış versiyonu olarak yüklendiğini gör. `ProductCard` bileşenindeki resimler Lighthouse'da lazy load olarak işaretlensin.

**Acceptance Scenarios**:

1. **Given** `ProductCard` bileşeni render edildiğinde, **When** ürün resmi gösterilirse,
   **Then** `<img>` yerine Next.js `<Image>` bileşeni kullanılmıştır; `alt`, `width`, `height` prop'ları mevcuttur.
2. **Given** `/products/[id]` detay sayfası yüklendiğinde, **When** ürün resmi gösterilirse,
   **Then** `<Image>` bileşeni kullanılmıştır; hero resim için `priority` prop'u set edilmiştir (LCP optimizasyonu).
3. **Given** ürünün `imageUrl` alanı boş veya geçersizse, **When** bileşen render edilirse,
   **Then** placeholder resim gösterilir; hata fırlatılmaz.
4. **Given** `next.config.ts` içindeki `images.remotePatterns`, **When** kontrol edilirse,
   **Then** izin verilen domain listesi mevcuttur ve wildcard `"**"` kullanılmamaktadır.
5. **Given** `npx tsc --noEmit` çalıştırıldığında, **When** Image bileşeni kullanıldıktan sonra,
   **Then** sıfır TypeScript hatası vardır.

---

### User Story 7 — Sipariş Durumu Tutarlılığı: CANCELLED Schema Düzeltmesi (Priority: P2)

Admin panelinden veya kullanıcı tarafından bir sipariş iptal edildiğinde, hem API validation hem de veritabanı tutarlı bir şekilde `CANCELLED` durumunu tanır. Şu anda `OrderStatusUpdateSchema` bu değeri içermediği için admin paneli üzerinden iptal işlemi çalışmamaktadır.

**Why this priority**: `cancelOrder()` servisi `CANCELLED` değerini set ediyor ancak `OrderStatusUpdateSchema` bu değeri reddediyor. Bu doğrudan bir çalışmayan özellik — admin `CANCELLED` status'ını set edemiyor.

**Independent Test**: Admin panelinde bir sipariş seç → status dropdown'ından "Cancelled" seç → Kaydet → 400 yerine 200 dönmeli, sipariş durumu `CANCELLED` olarak güncellenmiş olmalı.

**Acceptance Scenarios**:

1. **Given** `OrderStatusUpdateSchema`, **When** `status: "CANCELLED"` değeri ile validate edilirse,
   **Then** validation başarılı olur; `400` hatası dönmez.
2. **Given** admin `PATCH /api/admin/orders/[id]` ile `{ status: "CANCELLED" }` gönderirse,
   **When** istek işlenirse, **Then** sipariş durumu güncellenir ve güncel DTO döner.
3. **Given** geçersiz bir status değeri (`"INVALID"`) gönderilirse, **When** API çağrılırsa,
   **Then** `400 Bad Request` döner; izin verilen değerler listesi hata mesajında yer alır.
4. **Given** tüm izin verilen status değerleri (`PLACED`, `SHIPPED`, `DELIVERED`, `CANCELLED`),
   **When** `OrderStatusUpdateSchema` ile validate edilirse, **Then** hepsi başarıyla geçer.

---

### User Story 8 — Session Secret Doğrulaması: Güvenli Başlatma (Priority: P2)

Uygulama, `SESSION_SECRET` environment variable'ı eksik veya çok kısa olduğunda sessizce başarısız olmak yerine başlangıçta açık bir hata mesajıyla durur. Bu, yanlış konfigürasyonlu bir production deployment'ını önceden tespit etmeyi sağlar.

**Why this priority**: `SESSION_SECRET` set edilmemişse iron-session runtime'da beklenmedik şekillerde davranır. Geliştirici hatası olan bu durum deployment'ta tespit edilmeli, production'da kullanıcıya sessiz hata olarak yansımamalıdır.

**Independent Test**: `.env` dosyasından `SESSION_SECRET` satırını sil → `npm run dev` başlat → terminal'de açık hata mesajı görünsün: `"SESSION_SECRET must be set and at least 32 characters long"` → uygulama başlamasın (veya istek geldiğinde 500 yerine açık hata log'lansın).

**Acceptance Scenarios**:

1. **Given** `SESSION_SECRET` environment variable'ı set edilmemiş, **When** session helper import edilirse,
   **Then** açık bir hata fırlatılır: `"SESSION_SECRET environment variable is required"`.
2. **Given** `SESSION_SECRET` 32 karakterden kısaysa, **When** session helper import edilirse,
   **Then** açık bir hata fırlatılır: `"SESSION_SECRET must be at least 32 characters"`.
3. **Given** `SESSION_SECRET` 32+ karakter uzunluğundaysa, **When** uygulama başlatılırsa,
   **Then** herhangi bir hata fırlatılmaz; uygulama normal şekilde çalışır.

---

### Edge Cases

- Rate limiting, yük dengeleyici arkasında `X-Forwarded-For` başlığından gerçek IP'yi okuyabilmeli; aksi hâlde tüm kullanıcılar aynı IP gibi görünür.
- `Content-Security-Policy`, Next.js inline script'lerini kırabileceğinden `nonce` veya `unsafe-inline` politikası dikkatlice ayarlanmalıdır; build'in kırılmadığı doğrulanmalıdır.
- Veritabanı index migration'ları additive'dir; mevcut veriyi etkilemez ve geri alınması gerekmez.
- `getDashboardStats()` toplam geliri `CANCELLED` olmayan siparişlerden hesaplar; iptal edilmiş siparişler gelire dahil edilmez.
- Sayfalama `limit` parametresi negatif veya sıfır gönderilirse minimum `1` olarak clamp edilir.
- `next/image` için `imageUrl` alanı boş string veya `null` olabilir; fallback placeholder belirlenmeli, `Image` bileşeni hata fırlatmamalıdır.
- `CANCELLED` status artık admin şemasına eklendiğinde mevcut unit testlerin kırılmaması için test dosyaları güncellenmeli.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Sistem MUST `POST /api/auth/login` için aynı IP'den 60 saniyede 10'dan fazla isteği reddetmeli; `429` ve `Retry-After` başlığı ile yanıt vermeli.
- **FR-002**: Sistem MUST `POST /api/auth/register` için aynı IP'den 60 saniyede 5'ten fazla isteği reddetmeli.
- **FR-003**: Sistem MUST `GET /api/search` için aynı IP'den 60 saniyede 30'dan fazla isteği reddetmeli.
- **FR-004**: `next.config.ts` MUST `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options: DENY`, `Referrer-Policy` ve `Permissions-Policy` başlıklarını tüm yanıtlara eklemeli.
- **FR-005**: `next.config.ts` içindeki `images.remotePatterns` MUST wildcard `hostname: "**"` kullanmamalı; izin verilen domain'ler açıkça listelenmeli.
- **FR-006**: `prisma/schema.prisma` MUST `Order.userId`, `Order.status`, `CartItem.cartId`, `OrderItem.orderId` ve `Product.name` alanları için `@@index` direktifleri içermeli.
- **FR-007**: `src/services/analytics.service.ts` içindeki `getDashboardStats()` MUST `totalUsers`, `totalOrders`, `totalRevenue` (CANCELLED olmayan) ve `lowStockProducts` (stok ≤ 5) alanlarını içeren bir nesne döndürmeli.
- **FR-008**: `GET /api/admin/stats` MUST admin session kontrolü yapmalı; `getDashboardStats()` çağırmalı; sonucu JSON olarak döndürmeli.
- **FR-009**: `src/app/admin/page.tsx` MUST `getDashboardStats()` verilerini server component olarak render etmeli; stat kartları ve düşük stok uyarısı göstermeli.
- **FR-010**: `GET /api/admin/users` MUST `page` (varsayılan: 1) ve `limit` (varsayılan: 20, maksimum: 100) query parametrelerini desteklemeli; `{ users, meta: { total, page, limit, totalPages } }` döndürmeli.
- **FR-011**: `getAllUsers()` servisi MUST `skip` ve `take` ile sayfalama desteği eklemeli; total count için `prisma.user.count()` kullanmalı.
- **FR-012**: `src/components/product/ProductCard.tsx` MUST `<img>` yerine `next/image`'dan `Image` bileşenini kullanmalı; `alt`, `width`, `height` prop'ları sağlanmalı.
- **FR-013**: `src/app/products/[id]/page.tsx` MUST ürün hero resmi için `<Image priority>` kullanmalı.
- **FR-014**: `src/lib/validation/admin.schemas.ts` içindeki `OrderStatusUpdateSchema` MUST `"CANCELLED"` değerini izin verilen status listesine eklemeli.
- **FR-015**: `src/lib/session.ts` MUST uygulama başlatılırken `SESSION_SECRET` varlığını ve minimum 32 karakter uzunluğunu kontrol etmeli; koşul sağlanmazsa açık hata mesajıyla `throw` etmeli.

### Key Entities / Components

- **`src/middleware.ts`**: Rate limiting mantığı buraya eklenir; her endpoint için farklı pencere/limit konfigürasyonu.
- **`next.config.ts`**: Security headers ve image domain whitelist burada tanımlanır.
- **`prisma/schema.prisma`**: Index direktifleri eklenir; `npx prisma migrate dev` ile uygulanır.
- **`src/services/analytics.service.ts`**: `getDashboardStats()` implement edilir.
- **`src/app/api/admin/stats/route.ts`**: `getDashboardStats()` çağırır ve döndürür.
- **`src/app/admin/page.tsx`**: Stats API'yi server-side okur; stat kartları ve low-stock uyarısı render eder.
- **`src/services/user.service.ts`**: `getAllUsers()` fonksiyonuna `page`/`limit` parametresi eklenir.
- **`src/app/api/admin/users/route.ts`**: Query parametrelerini parse eder; `getAllUsers()` çağırır.
- **`src/components/product/ProductCard.tsx`**: `<img>` → `<Image>` geçişi.
- **`src/app/products/[id]/page.tsx`**: Hero resim için `<Image priority>` geçişi.
- **`src/lib/validation/admin.schemas.ts`**: `OrderStatusUpdateSchema`'ya `"CANCELLED"` eklenir.
- **`src/lib/session.ts`**: Startup validation eklenir.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `POST /api/auth/login`'e aynı IP'den 60 saniyede 11+ istek gönderildiğinde 11. istek `429` döner; `Retry-After` başlığı mevcuttur.
- **SC-002**: `curl -I http://localhost:3000` çıktısında `Content-Security-Policy`, `Strict-Transport-Security`, `X-Frame-Options` başlıkları görünür.
- **SC-003**: `npx prisma migrate dev` başarıyla çalışır; oluşturulan migration SQL'inde `CREATE INDEX` ifadeleri yer alır.
- **SC-004**: Admin kullanıcı `/admin`'e gittiğinde `totalUsers`, `totalOrders`, `totalRevenue` ve düşük stoklu ürün listesi görünür; boş sayfa veya 404 yoktur.
- **SC-005**: `GET /api/admin/users?page=1&limit=20` yanıtı `{ users: [...], meta: { total, page, limit, totalPages } }` yapısındadır; `users` dizisi en fazla 20 eleman içerir.
- **SC-006**: `ProductCard` ve ürün detay sayfası artık `<img>` değil Next.js `<Image>` bileşeni kullanır; `npx tsc --noEmit` sıfır hata verir.
- **SC-007**: `PATCH /api/admin/orders/[id]` ile `{ status: "CANCELLED" }` gönderildiğinde `400` yerine `200` döner.
- **SC-008**: `SESSION_SECRET` olmadan uygulama başlatıldığında terminal'de açık hata mesajı görünür; sessiz başarısızlık olmaz.
- **SC-009**: `npx tsc --noEmit` sıfır hata, `npm run lint` sıfır uyarı, `npm run build` başarılı.
- **SC-010**: `npm test` çalıştırıldığında mevcut tüm unit testler hâlâ geçer; regression yoktur.

---

## Assumptions

- Rate limiting için harici bir servis (Redis, Upstash) gerekmez; Next.js middleware içinde in-memory Map ile basit IP-based sliding window yeterlidir (single-instance deployment varsayımı).
- `Content-Security-Policy` direktifi Next.js inline script'lerini (`_next/static`) kapsayacak şekilde ayarlanır; strict nonce tabanlı CSP bu spec kapsamı dışındadır.
- `next/image` geçişi için `imageUrl` boş veya null olabilir; bu durumda uygulamada kullanılan statik placeholder resim gösterilir (harici bir CDN gerektirmez).
- `getDashboardStats()` sorgusu anlık veriler döndürür; caching veya polling bu spec kapsamı dışındadır.
- `getAllUsers()` sayfalama değişikliği mevcut admin kullanıcı yönetim UI'ını etkiler; UI'da sayfa navigasyon kontrolü eklenmesi bu spec içindedir (ek spec gerektirmez).
- `SESSION_SECRET` doğrulaması `src/lib/session.ts` modülü import edildiğinde çalışır; ayrı bir startup script gerekmez.
- Index migration'ları additive'dir; üretim verisi ya da mevcut migration geçmişi zarar görmez.
- Bu spec, 001–005 spec'lerinin tüm kodunun mevcut olduğunu varsayar; herhangi bir bağımlı servisi değiştirmez, yalnızca ekler veya düzeltir.
