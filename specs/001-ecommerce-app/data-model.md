# Data Model: E-Commerce Web Application

**Phase 1 output for**: `001-ecommerce-app`
**Date**: 2026-04-06

---

## Entities & Schema

### User

Represents a registered account. One user has exactly one cart and zero or more orders.

```prisma
model User {
  id           String    @id @default(cuid())
  email        String    @unique
  passwordHash String
  role         Role      @default(CUSTOMER)
  createdAt    DateTime  @default(now())
  updatedAt    DateTime  @updatedAt

  cart         Cart?
  orders       Order[]
}

enum Role {
  CUSTOMER
  ADMIN
}
```

**Validation rules**:
- `email`: valid email format, unique, max 255 chars
- `passwordHash`: stored as bcrypt hash; plain password must be ≥ 8 characters before hashing
- `role`: defaults to `CUSTOMER`; `ADMIN` assigned only by system operator

---

### Product

Represents an item in the catalogue. Soft-deleted via `deletedAt` to preserve order history
references.

```prisma
model Product {
  id          String    @id @default(cuid())
  name        String
  description String
  price       Decimal   @db.Decimal(10, 2)
  imageUrl    String
  stock       Int       @default(0)
  version     Int       @default(0)   -- optimistic lock counter
  deletedAt   DateTime?               -- null = active; set = soft-deleted
  createdAt   DateTime  @default(now())
  updatedAt   DateTime  @updatedAt

  cartItems   CartItem[]
}
```

**Validation rules**:
- `name`: non-empty, max 200 chars
- `description`: non-empty, max 2000 chars
- `price`: positive, ≥ 0.01, max 2 decimal places
- `imageUrl`: valid URL format
- `stock`: non-negative integer
- A product with `stock = 0` is considered out of stock; `deletedAt != null` means deleted

**State transitions**:
- Active (stock > 0) → Out of stock (stock = 0) → Active (stock incremented by admin)
- Active → Soft-deleted (admin delete action sets `deletedAt`)
- Soft-deleted products are excluded from catalogue queries (`WHERE deletedAt IS NULL`)

---

### Cart

One cart per user. Created automatically on first add-to-cart action.

```prisma
model Cart {
  id        String     @id @default(cuid())
  userId    String     @unique
  createdAt DateTime   @default(now())
  updatedAt DateTime   @updatedAt

  user      User       @relation(fields: [userId], references: [id], onDelete: Cascade)
  items     CartItem[]
}
```

---

### CartItem

A line in the cart. References the live Product (for stock checking). Quantity is validated
against current stock at the time of any mutation and again at order placement.

```prisma
model CartItem {
  id        String   @id @default(cuid())
  cartId    String
  productId String
  quantity  Int      @default(1)
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt

  cart      Cart     @relation(fields: [cartId], references: [id], onDelete: Cascade)
  product   Product  @relation(fields: [productId], references: [id])

  @@unique([cartId, productId])
}
```

**Validation rules**:
- `quantity`: positive integer ≥ 1
- Adding an item that already exists in cart increments quantity (upsert)
- Quantity MUST NOT exceed `product.stock` at mutation time
- If product becomes out of stock or is deleted, the cart item is stale; handled gracefully
  on cart render (warn and exclude from order)

---

### Order

Immutable record of a confirmed purchase. Created in a single transaction.

```prisma
model Order {
  id          String      @id @default(cuid())
  userId      String
  status      OrderStatus @default(PLACED)
  totalAmount Decimal     @db.Decimal(10, 2)
  placedAt    DateTime    @default(now())

  user        User        @relation(fields: [userId], references: [id])
  items       OrderItem[]
}

enum OrderStatus {
  PLACED
}
```

**Notes**:
- `totalAmount` is the sum of `(OrderItem.snapshotPrice × OrderItem.quantity)` computed at
  placement time and stored — not derived dynamically.
- `status` is `PLACED` for v1; future values (SHIPPED, CANCELLED) are reserved.

---

### OrderItem

Snapshot of a cart line at the moment of order placement. No live reference to product
price/name.

```prisma
model OrderItem {
  id            String  @id @default(cuid())
  orderId       String
  productId     String?          -- nullable; set to null if product is later deleted
  snapshotName  String           -- product name at time of purchase
  snapshotPrice Decimal @db.Decimal(10, 2)  -- product price at time of purchase
  quantity      Int

  order         Order   @relation(fields: [orderId], references: [id])
}
```

**Notes**:
- `snapshotName` and `snapshotPrice` are copied from the live product at order creation.
  Subsequent product edits or deletions do NOT affect these values.
- `productId` is retained as a nullable reference for analytics/admin cross-referencing but is
  not relied upon for order display.

---

## Relationships Summary

```
User ──────── Cart ─────── CartItem ─── Product
  │
  └─────────  Order ─────── OrderItem
```

- User → Cart: 1-to-1 (one cart per user)
- Cart → CartItem: 1-to-many
- CartItem → Product: many-to-1 (live reference)
- User → Order: 1-to-many
- Order → OrderItem: 1-to-many
- OrderItem → Product: many-to-1, nullable (snapshot data does not depend on this join)

---

## Key Constraints & Integrity Rules

| Rule | Enforced Where |
|------|----------------|
| Cart empty check before order | `order.service.ts` before transaction |
| Stock ≥ requested quantity | `cart.service.ts` (add) + `order.service.ts` (place, row-lock) |
| Order placement is atomic (stock decrement + cart clear + order insert) | Prisma `$transaction` in `order.service.ts` |
| Product price/name immutable in order history | `snapshotPrice`/`snapshotName` copied at placement |
| Only ADMIN can create/update/delete products | `product.service.ts` role check + middleware |
| No direct DB access outside `src/services/` | Architecture convention + code review gate |
| FK cascade: User deleted → Cart and CartItems deleted | Prisma `onDelete: Cascade` |
| FK: Order.userId references User | Prisma relation (no cascade delete; orders are preserved) |

---

## Migration Notes

- All monetary values use `Decimal(10,2)` — never `Float` — to avoid floating-point rounding errors.
- The `version` field on `Product` supports optimistic locking for concurrent stock updates.
- `deletedAt` on `Product` enables soft-delete; all catalogue queries MUST filter `deletedAt IS NULL`.
