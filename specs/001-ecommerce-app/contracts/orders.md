# API Contract: Orders

**Domain**: order
**Base path**: `/api/orders`

All order endpoints require an authenticated session.

---

## POST /api/orders

Place an order using all current cart items.

**Auth required**: Yes

**Request body**: none (order is built from the user's current cart server-side)

**Processing steps** (all within a single database transaction):
1. Load the user's cart items (only items where product is active and in stock).
2. Validate cart is non-empty — reject if empty.
3. For each item, acquire a row-level lock on the product and verify `stock >= quantity`.
4. Decrement `product.stock` for each item.
5. Create the `Order` record with `totalAmount`.
6. Create `OrderItem` records with `snapshotName` and `snapshotPrice` copied from the live product.
7. Delete all `CartItem` records for this user's cart.
8. Commit.

**Responses**:

| Status | Condition | Body |
|--------|-----------|------|
| 201 | Order placed | Order confirmation object (see below) |
| 400 | Cart is empty | `{ "error": "Your cart is empty" }` |
| 400 | One or more items out of stock | `{ "error": "Some items are no longer available", "unavailableItems": ["Product Name", ...] }` |
| 401 | Not authenticated | `{ "error": "Unauthorized" }` |
| 409 | Concurrent stock exhaustion | `{ "error": "Some items are out of stock" }` |

**Response 201 body**:
```json
{
  "order": {
    "id": "clxxx",
    "placedAt": "2026-04-06T10:30:00Z",
    "totalAmount": "179.98",
    "items": [
      {
        "id": "clyyy",
        "snapshotName": "Running Shoes",
        "snapshotPrice": "89.99",
        "quantity": 2,
        "subtotal": "179.98"
      }
    ]
  }
}
```

**Notes**:
- The response uses `snapshotName` and `snapshotPrice` — not live product fields.
- If any item fails the stock check, the entire transaction is rolled back and no order is created.
- Idempotency: Submitting the order twice in rapid succession (double-click) MUST result in
  exactly one order. Front-end should disable the submit button after first click; back-end
  deduplication via transaction ensures the second request fails gracefully if the first succeeded
  (cart will be empty).

---

## GET /api/orders

List all orders for the authenticated user, most recent first.

**Auth required**: Yes

**Response 200**:
```json
{
  "orders": [
    {
      "id": "clxxx",
      "placedAt": "2026-04-06T10:30:00Z",
      "totalAmount": "179.98",
      "itemCount": 2,
      "status": "PLACED"
    }
  ]
}
```

---

## GET /api/orders/:id

Get full detail of a specific order.

**Auth required**: Yes (user can only access their own orders)

**Response 200**:
```json
{
  "order": {
    "id": "clxxx",
    "placedAt": "2026-04-06T10:30:00Z",
    "totalAmount": "179.98",
    "status": "PLACED",
    "items": [
      {
        "id": "clyyy",
        "snapshotName": "Running Shoes",
        "snapshotPrice": "89.99",
        "quantity": 2,
        "subtotal": "179.98"
      }
    ]
  }
}
```

**Response 404**: `{ "error": "Order not found" }` — also returned if the order belongs to a
different user (do not distinguish between not-found and forbidden to avoid information leakage).
