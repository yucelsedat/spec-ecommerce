# Research: Production Hardening

**Branch**: `006-production-hardening` | **Date**: 2026-04-08

---

## 1. Rate Limiting: In-Memory Sliding Window

**Decision**: `src/lib/rate-limit.ts`'e IP-bazlı sliding window rate limiter yazılır; route handler'lardan çağrılır. Next.js middleware'de stateful saklama kullanılmaz.

**Rationale**: Next.js middleware stateless ve ephemeral'dır — farklı process'ler arasında paylaşılamaz. Route handler'lar tek bir Node.js process'te çalışır; `Map<ip, {count, resetAt}>` bu scope'ta persist edilebilir. Redis veya harici servis gerekmez.

**Implementation Pattern**:
```typescript
// src/lib/rate-limit.ts
const store = new Map<string, { count: number; resetAt: number }>()

export function checkRateLimit(ip: string, limit: number, windowMs: number): boolean {
  const now = Date.now()
  const entry = store.get(ip)
  if (!entry || now > entry.resetAt) {
    store.set(ip, { count: 1, resetAt: now + windowMs })
    return true
  }
  if (entry.count < limit) { entry.count++; return true }
  return false
}
```

**X-Forwarded-For**: Production'da `request.headers.get("x-forwarded-for")?.split(",")[0]` ile gerçek IP okunmalı; `request.ip` Next.js 15'te `NextRequest.ip` olarak kullanılabilir.

**Limitler ve Caveats**:
- Single-instance deployment için geçerli; multi-instance Redis gerektirir
- Process restart'ta limit geçmişi sıfırlanır (kabul edilebilir trade-off)
- Memory leak'i önlemek için expired entry cleanup gerekli (`setInterval`)

**Limits (Bu Spec)**:
| Endpoint | Limit | Window |
|----------|-------|--------|
| `POST /api/auth/login` | 10 req | 60s |
| `POST /api/auth/register` | 5 req | 60s |
| `GET /api/search` | 30 req | 60s |

**Alternatives Considered**:
- Middleware'de rate limiting: stateless, her invocation'da sıfırlanır → işe yaramaz
- Prisma DB rate tracking: overhead çok yüksek
- Upstash/Redis: harici bağımlılık; bu spec'te kapsam dışı

---

## 2. Security Headers: Nonce-Bazlı CSP

**Decision**: Next.js middleware'de her request için `crypto.randomUUID()` ile nonce üretilir; `Content-Security-Policy` başlığına `'nonce-{nonce}'` ve `'strict-dynamic'` eklenir. Diğer headers (`HSTS`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`) `next.config.ts`'de statik olarak tanımlanır.

**Rationale**: Next.js 15 App Router nonce-based CSP'yi destekler; middleware'den gelen `x-nonce` header'ı framework tarafından otomatik olarak inline script'lere uygulanır. `unsafe-inline` kullanmak CSP'yi anlamsız kılar.

**CSP Direktifleri**:
```
default-src 'self';
script-src 'self' 'nonce-{nonce}' 'strict-dynamic';
style-src 'self' 'nonce-{nonce}' 'unsafe-inline';
img-src 'self' blob: data: https:;
font-src 'self';
object-src 'none';
base-uri 'self';
form-action 'self';
frame-ancestors 'none';
```

**Not**: `style-src 'unsafe-inline'` TailwindCSS'in utility class'larıyla uyumluluk için gerekebilir; sonraki versiyonda nonce-based style'a geçilebilir.

**Diğer Statik Headers** (`next.config.ts`):
- `Strict-Transport-Security: max-age=63072000; includeSubDomains`
- `X-Frame-Options: DENY`
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

**Alternatives Considered**:
- Hash-based CSP: build-time hesaplama gerektirir, dinamik içerikle çalışmaz
- `unsafe-inline` script-src: XSS korumasını tamamen devre dışı bırakır → reddedildi
- Yalnızca statik headers (no CSP): güvenlik açığı bırakır

---

## 3. Prisma Index'leri: SQLite Uyumlu @@index

**Decision**: `prisma/schema.prisma`'ya `@@index([field])` direktifleri eklenir. SQLite sözdizimi standart Prisma ile aynıdır. Composite index'ler sık birlikte sorgulanan alanlar için kullanılır.

**Eklenecek Index'ler**:
```prisma
model Order {
  @@index([userId])    // kullanıcının sipariş listesi
  @@index([status])    // admin filtreleme
}

model CartItem {
  @@index([cartId])    // sepet içeriği sorgusu
}

model OrderItem {
  @@index([orderId])   // sipariş detayı sorgusu
}

model Product {
  @@index([name])      // search.service.ts contains sorgusu
}
```

**Migration**: `prisma migrate dev --name add-performance-indexes` — additive, mevcut veriyi etkilemez.

**SQLite Notları**: SQLite'ta partial WHERE index desteği Prisma'da desteklenmez; yalnızca `@@index([field])` kullanılır. Composite index `@@index([field1, field2])` en sık birlikte kullanılan pair için.

**Alternatives Considered**:
- Raw SQL migration: Prisma tip güvenliğini kırar
- Index olmadan bırakmak: development'ta hissedilmez ama production'da yavaşlama

---

## 4. next/image: remotePatterns ve Null Handling

**Decision**: `next.config.ts`'deki `hostname: "**"` wildcard kaldırılır; izin verilen domain'ler `**.cloudinary.com`, `placehold.co`, `via.placeholder.com` gibi açıkça listelenir. `imageUrl` null/boş ise `/placeholder-product.png` gösterilir.

**Rationale**: `hostname: "**"` tüm HTTPS domain'lere izin verir; saldırgan kontrollü domain'ler dahil. `remotePatterns` allowlist mantığıyla çalışır — listelenmeyenler 400 döner.

**null/empty Handling**:
```typescript
const src = imageUrl?.trim() ? imageUrl : "/placeholder-product.png"
```

`/public/placeholder-product.png` statik dosya olarak eklenir.

**Placeholder Dosyası**: `/public/placeholder-product.png` — basit gri kare SVG; harici servis gerektirmez.

**Alternatives Considered**:
- `unoptimized: true` tüm resimler için: optimizasyonu devre dışı bırakır, fayda sağlamaz
- `loader` fonksiyonu override: gereksinimden fazla karmaşık

---

## 5. getDashboardStats: Prisma Aggregation Pattern

**Decision**: `prisma.$transaction([count, aggregate, findMany])` ile 4 paralel sorgu: toplam kullanıcı sayısı, toplam sipariş + gelir (CANCELLED hariç), düşük stoklu ürünler (stock ≤ 5), kullanıcı sayısı.

**Rationale**: `$transaction` read-only paralel çalışmayı garanti eder; atomic snapshot sağlar. `aggregate({ _count, _sum })` single sorgu ile hem count hem sum döndürür.

**Query Pattern**:
```typescript
const [totalUsers, orderAgg, lowStock] = await prisma.$transaction([
  prisma.user.count(),
  prisma.order.aggregate({
    where: { status: { not: "CANCELLED" } },
    _count: { _all: true },
    _sum: { totalAmount: true },
  }),
  prisma.product.findMany({
    where: { deletedAt: null, stock: { lte: 5 } },
    select: { id: true, name: true, stock: true },
    orderBy: { stock: "asc" },
    take: 20,
  }),
])
```

**DashboardStatsDTO**:
```typescript
interface DashboardStatsDTO {
  totalUsers: number
  totalOrders: number
  totalRevenue: string   // toFixed(2)
  lowStockProducts: { id: string; name: string; stock: number }[]
}
```

**Alternatives Considered**:
- `findMany` + manuel sum: N+1 problem, bellek tüketimi
- Raw SQL: tip güvenliği yok

---

## 6. Pagination: Offset-Based (skip/take)

**Decision**: Admin user ve order listleri için offset pagination: `skip = (page - 1) * limit`, `take = limit`. `prisma.user.count()` ile total count parallel çekilir.

**Rationale**: Cursor-based pagination API stream veya milyonlarca kayıt için iyidir; admin tabloları için gereksiz karmaşıklık. SQLite offset < 100K kayıt için performanslıdır.

**Pattern**:
```typescript
const [users, total] = await Promise.all([
  prisma.user.findMany({ skip, take, orderBy: { createdAt: "desc" } }),
  prisma.user.count(),
])
return { users, meta: { total, page, limit, totalPages: Math.ceil(total / limit) } }
```

**Validation**: `limit` max 100'de clamp edilir; `page` min 1'de clamp.

**Response Shape**: `{ users: AdminUserDTO[], meta: { total, page, limit, totalPages } }`

**Alternatives Considered**:
- Cursor pagination: scroll UI için gerekli; tablo UI'ında gereksiz
- Hardcoded limit (mevcut): yeterli değil, limit aşılınca tüm veriyi çekiyor

---

## 7. Session Secret Validation

**Decision**: `src/lib/session.ts` modülü yüklendiğinde `SESSION_SECRET`'ın var olduğunu ve minimum 32 karakter uzunluğunda olduğunu kontrol eder; değilse açık hata fırlatır.

**Pattern**:
```typescript
const secret = process.env.SESSION_SECRET
if (!secret) throw new Error("SESSION_SECRET environment variable is required")
if (secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters")
```

**Rationale**: Iron-session, kısa veya eksik secret ile sessizce başarısız olabilir. Startup-time validation hataları erken yakalar.
