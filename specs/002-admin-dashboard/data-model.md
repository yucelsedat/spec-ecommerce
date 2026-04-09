# Data Model: Admin Dashboard & Analytics

**Phase**: 1 | **Branch**: `002-admin-dashboard` | **Date**: 2026-04-07

## Schema Changes

**Hiçbir Prisma migration gerekmez.** Mevcut schema yeterli:
- `User.role: String` (default "CUSTOMER")
- `Order.status: String` (default "PLACED")
- `User.createdAt`, `Order.placedAt` mevcut
- `Product.stock`, `Product.deletedAt` mevcut

---

## Read DTOs (Response Types)

### DashboardStatsDTO

```typescript
interface LowStockProduct {
  id: string;
  name: string;
  stock: number;
}

interface RecentOrderSummary {
  id: string;
  userEmail: string;
  totalAmount: string;   // toFixed(2)
  placedAt: string;      // ISO string
  status: string;
}

interface DashboardStatsDTO {
  productCount: number;
  orderCount: number;
  totalRevenue: string;           // toFixed(2), "0.00" if no orders
  lowStockProducts: LowStockProduct[];   // stock < 5, deletedAt null
  recentOrders: RecentOrderSummary[];    // last 5
}
```

### AdminOrderSummaryDTO

```typescript
interface AdminOrderSummaryDTO {
  id: string;
  userEmail: string;
  totalAmount: string;   // toFixed(2)
  itemCount: number;
  status: string;
  placedAt: string;      // ISO string
}
```

### AdminOrderDetailDTO

```typescript
interface AdminOrderDetailDTO {
  id: string;
  userEmail: string;
  status: string;
  totalAmount: string;
  placedAt: string;
  items: OrderItemSnapshot[];   // mevcut tip — snapshotName, snapshotPrice, quantity, subtotal
}
```

### AdminUserDTO

```typescript
interface AdminUserDTO {
  id: string;
  email: string;
  role: string;          // "CUSTOMER" | "ADMIN"
  createdAt: string;     // ISO string
  orderCount: number;
}
```

---

## Input DTOs (Request / Validation Types)

### OrderStatusUpdateInput

```typescript
// src/lib/validation/admin.schemas.ts
const OrderStatusUpdateSchema = z.object({
  status: z.enum(["PLACED", "SHIPPED", "DELIVERED"]),
});
type OrderStatusUpdateInput = z.infer<typeof OrderStatusUpdateSchema>;
```

### UserRoleUpdateInput

```typescript
const UserRoleUpdateSchema = z.object({
  role: z.enum(["CUSTOMER", "ADMIN"]),
});
type UserRoleUpdateInput = z.infer<typeof UserRoleUpdateSchema>;
```

---

## Custom Errors (yeni)

```typescript
// src/services/analytics.service.ts
// (mevcut hata sınıfları yeniden kullanılır)

// src/services/user.service.ts
export class UserNotFoundError extends Error {}
export class SelfRoleChangeError extends Error {}   // 400 — admin kendi rolünü değiştiremez
```

---

## State Transitions

### Order Status

```
PLACED → SHIPPED → DELIVERED
```

İlk versiyonda sıra zorunlu değil — Zod sadece geçerli değerleri kontrol eder.
Geriye dönük geçiş (DELIVERED → PLACED) engellenmiyor; ilk versiyonda kapsam dışı.

---

## Veri Hacmi Tahminleri

| Kaynak | İlk Versiyon Limiti |
|--------|---------------------|
| `/api/admin/orders` | max 50, `placedAt` desc |
| `/api/admin/users`  | tüm kullanıcılar (sayfalama yok) |
| `lowStockProducts`  | stock < 5, sınır yok |
| `recentOrders`      | son 5 sipariş |
