# Data Model: User Profile, Settings & Cart Quantity

**Branch**: `005-user-profile` | **Date**: 2026-04-08

---

## Schema Değişiklikleri

### User (Mevcut → Güncellenmiş)

```prisma
model User {
  id           String   @id @default(cuid())
  email        String   @unique
  passwordHash String
  role         String   @default("CUSTOMER")
  firstName    String?  // YENİ — nullable, max 50 char (servis katmanında)
  lastName     String?  // YENİ — nullable, max 50 char (servis katmanında)
  createdAt    DateTime @default(now())
  updatedAt    DateTime @updatedAt

  cart   Cart?
  orders Order[]
}
```

**Migration**: `prisma migrate dev --name add-user-name-fields`
- Additive — mevcut kayıtlar `NULL` değer alır; uygulama katmanı `null` → `""` veya gösterim yapar.
- SQLite uyumlu — `String?` = `TEXT NULL`.

### Diğer Modeller

`Order`, `CartItem`, `Product` — schema değişikliği yok.

---

## DTO'lar

### UserProfileDTO

```typescript
export interface UserProfileDTO {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: string;
  createdAt: string; // ISO 8601
}
```

**Kullanım**: `GET /api/users/me` yanıtı, profil formu başlangıç değerleri.

### UpdateProfileInput (Zod)

```typescript
// src/lib/validation/user.schemas.ts
export const UpdateProfileSchema = z.object({
  firstName: z.string().max(50).nullable().optional(),
  lastName: z.string().max(50).nullable().optional(),
});
export type UpdateProfileInput = z.infer<typeof UpdateProfileSchema>;
```

**Whitelist**: `email`, `role`, `passwordHash` bu schema'da yok → route handler'a gelse bile işlenmez.

### ChangePasswordInput (Zod)

```typescript
export const ChangePasswordSchema = z.object({
  currentPassword: z.string().min(1),
  newPassword: z.string().min(8),
  confirmPassword: z.string().min(1),
}).refine((d) => d.newPassword === d.confirmPassword, {
  message: "Passwords do not match",
  path: ["confirmPassword"],
}).refine((d) => d.currentPassword !== d.newPassword, {
  message: "New password must differ from current",
  path: ["newPassword"],
});
export type ChangePasswordInput = z.infer<typeof ChangePasswordSchema>;
```

### UpdateCartItemQuantityInput (Zod)

```typescript
// src/lib/validation/cart.schemas.ts — eklenir
export const UpdateCartItemSchema = z.object({
  quantity: z.number().int().min(1),
});
export type UpdateCartItemInput = z.infer<typeof UpdateCartItemSchema>;
```

### CategoryPageProductDTO (Yeni)

```typescript
// src/services/category.service.ts — eklenir
export interface CategoryPageProductDTO {
  id: string;
  name: string;
  price: string;       // toFixed(2)
  imageUrl: string;
  stock: number;
}
```

---

## Servis Fonksiyonları

### `user.service.ts` — Yeni Fonksiyonlar

```typescript
// Mevcut kullanıcı bilgisi
export async function getMe(userId: string): Promise<UserProfileDTO>

// Ad/soyad güncelleme
export async function updateProfile(userId: string, data: UpdateProfileInput): Promise<UserProfileDTO>

// Şifre değiştirme
export async function changePassword(userId: string, data: ChangePasswordInput): Promise<void>
// - bcrypt.compare(currentPassword, user.passwordHash)
// - currentPassword === newPassword → InvalidPasswordError
// - bcrypt.hash(newPassword, 12)
// - prisma.user.update({ passwordHash })
```

**Yeni Error sınıfları**:
```typescript
export class WrongCurrentPasswordError extends Error { ... }
export class SamePasswordError extends Error { ... }
```

### `cart.service.ts` — Yeni Fonksiyon

```typescript
export async function updateItemQuantity(
  userId: string,
  cartItemId: string,
  quantity: number  // min: 1
): Promise<CartDTO>
// - cart ve item ownership kontrolü
// - product stok kontrolü: product.stock < quantity → OutOfStockError
// - prisma.cartItem.update({ quantity })
// - güncel CartDTO döndür
```

### `order.service.ts` — Yeni Fonksiyon

```typescript
export async function cancelOrder(userId: string, orderId: string): Promise<OrderDTO>
// - ownership: order.userId === userId, aksi halde OrderNotFoundError (403 gibi davranır)
// - status kontrolü: order.status !== "PLACED" → OrderNotCancellableError
// - prisma.$transaction([
//     prisma.order.update({ status: "CANCELLED" }),
//     ...items.map(item =>
//       prisma.product.update({ stock: { increment: item.quantity } })
//     )
//   ])
// - güncel OrderDTO döndür
```

**Yeni Error sınıfı**:
```typescript
export class OrderNotCancellableError extends Error { ... }
```

### `category.service.ts` — Yeni Fonksiyon

```typescript
export async function getProductsBySlug(slug: string): Promise<CategoryPageProductDTO[]>
// - prisma.product.findMany({
//     where: { deletedAt: null, categories: { some: { slug } } },
//     select: { id, name, price, imageUrl, stock },
//     orderBy: { createdAt: "desc" }
//   })
// - price.toFixed(2)
```

---

## State Geçişleri

### Sipariş Durumu

```
PLACED ──→ CANCELLED  (kullanıcı veya admin)
PLACED ──→ PROCESSING (sadece admin)
PROCESSING ──→ SHIPPED (sadece admin)
SHIPPED ──→ DELIVERED  (sadece admin)
```

**Bu spec**: Yalnızca `PLACED → CANCELLED` geçişi kullanıcı tarafından tetiklenebilir.

### CartItem Quantity Sınırları

```
min: 1  (− butonu, quantity=1'de disabled)
max: product.stock  (+ butonu, quantity=stock'da disabled)
```

---

## Etkilenen Dosyalar — Özet

| Dosya | Değişiklik Türü |
|-------|----------------|
| `prisma/schema.prisma` | MODIFY — `firstName?`, `lastName?` eklendi |
| `src/lib/validation/user.schemas.ts` | CREATE — UpdateProfile + ChangePassword Zod şemaları |
| `src/lib/validation/cart.schemas.ts` | MODIFY — UpdateCartItem Zod şeması eklendi |
| `src/services/user.service.ts` | MODIFY — `getMe`, `updateProfile`, `changePassword` eklendi |
| `src/services/cart.service.ts` | MODIFY — `updateItemQuantity` eklendi |
| `src/services/order.service.ts` | MODIFY — `cancelOrder` eklendi |
| `src/services/category.service.ts` | MODIFY — `getProductsBySlug` eklendi |
| `src/app/api/users/me/route.ts` | CREATE — GET + PATCH |
| `src/app/api/users/me/password/route.ts` | CREATE — PATCH |
| `src/app/api/cart/items/[id]/route.ts` | MODIFY — PUT eklendi |
| `src/app/api/orders/[id]/route.ts` | MODIFY — PATCH eklendi |
