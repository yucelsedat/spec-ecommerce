# API Contract: Cart

**Domain**: cart
**Base path**: `/api/cart`

All cart endpoints require an authenticated session. Guests are redirected to `/auth/login` by
middleware.

---

## GET /api/cart

Retrieve the current user's cart.

**Auth required**: Yes

**Response 200**:
```json
{
  "cart": {
    "id": "clxxx",
    "items": [
      {
        "id": "clyyy",
        "productId": "clzzz",
        "productName": "Running Shoes",
        "productPrice": "89.99",
        "productImageUrl": "https://...",
        "inStock": true,
        "quantity": 2,
        "subtotal": "179.98"
      }
    ],
    "totalAmount": "179.98",
    "itemCount": 2
  }
}
```

**Notes**:
- Items whose product has been soft-deleted are returned with `"inStock": false` and a
  `"unavailable": true` flag so the UI can warn the user.
- `subtotal` and `totalAmount` are computed from live product prices (not snapshots — snapshots
  only occur at order placement).

---

## POST /api/cart/items

Add a product to the cart, or increment quantity if already present (upsert).

**Auth required**: Yes

**Request body**:
```json
{
  "productId": "clzzz",
  "quantity": 1
}
```

**Validation** (`AddCartItemSchema`):
- `productId`: string, non-empty
- `quantity`: integer, ≥ 1

**Responses**:

| Status | Condition | Body |
|--------|-----------|------|
| 200 | Item added / quantity updated | Updated cart object (same shape as GET /api/cart) |
| 400 | Validation failure | `{ "errors": { ... } }` |
| 400 | Out of stock | `{ "error": "Product is out of stock" }` |
| 400 | Quantity exceeds available stock | `{ "error": "Only N units available" }` |
| 401 | Not authenticated | `{ "error": "Unauthorized" }` |
| 404 | Product not found | `{ "error": "Product not found" }` |

**Stock check**: The service MUST check `product.stock > 0` AND `product.stock >= requestedTotal`
at the time of the request. The `product.deletedAt` MUST be null.

---

## DELETE /api/cart/items/:itemId

Remove a specific item from the cart entirely.

**Auth required**: Yes

**Responses**:

| Status | Condition | Body |
|--------|-----------|------|
| 200 | Item removed | Updated cart object |
| 401 | Not authenticated | `{ "error": "Unauthorized" }` |
| 404 | Item not found or does not belong to user | `{ "error": "Cart item not found" }` |

**Note**: The `itemId` is the `CartItem.id`, not the `productId`.
