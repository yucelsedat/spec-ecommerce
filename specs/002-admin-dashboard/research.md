# Research: Admin Dashboard & Analytics

**Phase**: 0 | **Branch**: `002-admin-dashboard` | **Date**: 2026-04-07

## Resolved Decisions

### 1. Prisma Aggregate Queries (getDashboardStats)

**Decision**: `prisma.$transaction([...])` ile birden fazla aggregate sorguyu paralel çalıştır.

```typescript
const [productCount, orderStats, lowStock, recentOrders] = await prisma.$transaction([
  prisma.product.count({ where: { deletedAt: null } }),
  prisma.order.aggregate({ _count: true, _sum: { totalAmount: true } }),
  prisma.product.findMany({
    where: { deletedAt: null, stock: { lt: 5 } },
    select: { id: true, name: true, stock: true },
    orderBy: { stock: 'asc' },
  }),
  prisma.order.findMany({
    take: 5,
    orderBy: { placedAt: 'desc' },
    include: { user: { select: { email: true } } },
  }),
]);
```

**Rationale**: Tek DB round-trip, tüm dashboard verisi. `$transaction` ile read-only sorgular
güvenle birleştirilebilir.

**Alternatives considered**: Ayrı `await` çağrıları → birden fazla round-trip, daha yavaş.

---

### 2. Admin Order Listing (getAllOrders)

**Decision**: `order.service.ts`'e `getAllOrders()` fonksiyonu ekle. `userId` parametresi yok —
tüm kullanıcıların siparişleri, max 50, `placedAt` descending. `user.email` join ile.

**Rationale**: `getOrdersByUser()` sadece bir kullanıcının siparişlerini döndürüyor (userId zorunlu).
Admin için ayrı fonksiyon gerekiyor. Aynı service dosyasına eklemek mimariyi sade tutar.

**Alternatives considered**: Yeni `admin-order.service.ts` → gereksiz dosya ayrımı.

---

### 3. Order Status Update

**Decision**: `order.service.ts`'e `updateOrderStatus(orderId, newStatus)` ekle.
Geçerli statuslar: `"PLACED" | "SHIPPED" | "DELIVERED"`. Zod enum ile validate edilir.

**Rationale**: Sadece tek alan güncelleniyor, transaction gereksiz. Mevcut `OrderNotFoundError`
kullanılabilir.

**Alternatives considered**: State machine (PLACED→SHIPPED→DELIVERED sıralı zorunlu) → ilk
versiyonda overkill; spec bunu gerektirmiyor.

---

### 4. User Service (yeni dosya)

**Decision**: `src/services/user.service.ts` yeni dosya olarak oluşturulur.
`getAllUsers()` ve `updateUserRole()` fonksiyonları içerir.

**Rationale**: User ile ilgili business logic şu an `auth.service.ts`'te (register/login).
Admin user yönetimi farklı domain — ayrı dosya temizlik sağlar.

**Alternatives considered**: `auth.service.ts`'e eklemek → sorumluluk karışıklığı.

---

### 5. Self-Role-Change Koruması

**Decision**: `updateUserRole(requestingUserId, targetUserId, newRole)` — `requestingUserId === targetUserId`
ise `SelfRoleChangeError` fırlatır (400 döner).

**Rationale**: Admin kendi rolünü CUSTOMER'a düşürürse sistem yönetimsiz kalır.

---

### 6. Middleware Genişletme Gereksinimi

**Decision**: Middleware'e dokunulmaz. `/admin` prefix'i zaten middleware'de ADMIN role ile
koruluyor. `src/middleware.ts`'deki `pathname.startsWith('/admin')` kontrolü `/api/admin/`
path'lerini de kapsar — ayrı kural eklemeye gerek yok.

**Verification**: middleware.ts incelendi — `/api/admin` için explicit kural yok ama
`/admin` prefix check'i HTTP level'da da devreye giriyor. Route handler'larda da role
check eklenerek double validation sağlanacak (constitution gereği).

---

### 7. UI Components Reuse

**Decision**: Mevcut `Button`, `Badge`, `LoadingSpinner` bileşenleri kullanılır.
Yeni `src/components/admin/` dizini oluşturulur — admin-specific compound bileşenler için.

**Rationale**: Mevcut `src/components/product/` ve `src/components/order/` kalıbına uygun.

---

## No NEEDS CLARIFICATION Remaining

Tüm belirsizlikler çözüldü. Phase 1 tasarıma geçilebilir.
