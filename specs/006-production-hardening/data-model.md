# Data Model: Production Hardening

**Branch**: `006-production-hardening` | **Date**: 2026-04-08

---

## Schema Değişiklikleri

### Yeni Index'ler (Additive Migration)

```prisma
model Order {
  // ... mevcut alanlar değişmez
  @@index([userId])
  @@index([status])
}

model CartItem {
  // ... mevcut alanlar değişmez
  @@index([cartId])
}

model OrderItem {
  // ... mevcut alanlar değişmez
  @@index([orderId])
}

model Product {
  // ... mevcut alanlar değişmez
  @@index([name])
}
```

**Migration**: `prisma migrate dev --name add-performance-indexes`
- Additive — veri kaybı yok, mevcut migration'lar bozulmaz
- SQLite `CREATE INDEX` olarak uygulanır

---

## Yeni DTO'lar

### DashboardStatsDTO

```typescript
// src/services/analytics.service.ts
export interface DashboardStatsDTO {
  totalUsers: number
  totalOrders: number
  totalRevenue: string        // toFixed(2), CANCELLED siparişler hariç
  lowStockProducts: LowStockProductDTO[]
}

export interface LowStockProductDTO {
  id: string
  name: string
  stock: number
}
```

### PaginatedUsersDTO

```typescript
// src/services/user.service.ts
export interface PaginatedUsersDTO {
  users: AdminUserDTO[]
  meta: PaginationMeta
}

export interface PaginationMeta {
  total: number
  page: number
  limit: number
  totalPages: number
}
```

---

## Yeni Modüller (Schema Değişikliği Yok)

### src/lib/rate-limit.ts (CREATE)

```typescript
interface RateLimitEntry {
  count: number
  resetAt: number
}

// Route-level rate limit check — her endpoint kendi limit/window değerini belirtir
export function checkRateLimit(ip: string, limit: number, windowMs: number): boolean
export function getRateLimitHeaders(ip: string, limit: number, windowMs: number): Record<string, string>
```

**Store**: Modül-level `Map<string, RateLimitEntry>` — process lifetime boyunca persist.
**Cleanup**: `setInterval` ile expired entry'leri periyodik temizle (bellek sızıntısı önlemi).

---

## Değişen Modüller

### src/lib/session.ts (MODIFY)

```typescript
// Startup validation — modül import edildiğinde çalışır
const secret = process.env.SESSION_SECRET
if (!secret) throw new Error("SESSION_SECRET environment variable is required")
if (secret.length < 32) throw new Error("SESSION_SECRET must be at least 32 characters")
```

### src/services/analytics.service.ts (MODIFY)

```typescript
// getDashboardStats — stub'dan gerçek implementasyona
export async function getDashboardStats(): Promise<DashboardStatsDTO>
// prisma.$transaction([count, aggregate, findMany])
```

### src/services/user.service.ts (MODIFY)

```typescript
// getAllUsers — limit olmadan tüm veri yerine paginated
export async function getAllUsers(page?: number, limit?: number): Promise<PaginatedUsersDTO>
// Signature değişiyor — mevcut callers güncellenmeli
```

### src/lib/validation/admin.schemas.ts (MODIFY)

```typescript
// Mevcut:
const OrderStatusUpdateSchema = z.object({
  status: z.enum(["PLACED", "SHIPPED", "DELIVERED"]),
})

// Sonraki (CANCELLED eklendi):
const OrderStatusUpdateSchema = z.object({
  status: z.enum(["PLACED", "SHIPPED", "DELIVERED", "CANCELLED"]),
})
```

---

## Etkilenen Dosyalar — Özet

| Dosya | Değişiklik Türü | Açıklama |
|-------|----------------|----------|
| `prisma/schema.prisma` | MODIFY | 5 `@@index` direktifi eklendi |
| `src/lib/rate-limit.ts` | CREATE | IP-based rate limiter utility |
| `src/lib/session.ts` | MODIFY | SESSION_SECRET startup validation |
| `src/middleware.ts` | MODIFY | Nonce üretimi + CSP header; rate limit çağrısı |
| `next.config.ts` | MODIFY | Security headers + image remotePatterns whitelist |
| `src/services/analytics.service.ts` | MODIFY | getDashboardStats implement edildi |
| `src/app/api/admin/stats/route.ts` | MODIFY | getDashboardStats çağrısı eklendi |
| `src/app/admin/page.tsx` | MODIFY | Stats verilerini render eder |
| `src/services/user.service.ts` | MODIFY | getAllUsers paginated |
| `src/app/api/admin/users/route.ts` | MODIFY | page/limit query params |
| `src/app/admin/users/page.tsx` | MODIFY | Sayfalama UI eklendi |
| `src/lib/validation/admin.schemas.ts` | MODIFY | CANCELLED status eklendi |
| `src/components/product/ProductCard.tsx` | MODIFY | `<img>` → `<Image>` |
| `src/app/products/[id]/page.tsx` | MODIFY | Hero resim `<Image priority>` |
| `src/app/api/auth/login/route.ts` | MODIFY | Rate limit check |
| `src/app/api/auth/register/route.ts` | MODIFY | Rate limit check |
| `src/app/api/search/route.ts` | MODIFY | Rate limit check |
