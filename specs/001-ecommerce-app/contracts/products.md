# API Contract: Products

**Domain**: product
**Base path**: `/api/products`

Public read endpoints (GET) are accessible to guests. Write endpoints (POST, PUT, DELETE) require
an authenticated session with `role = ADMIN`.

---

## GET /api/products

Return all active (non-deleted) products.

**Auth required**: No

**Query parameters** (all optional):
- `page` (integer, default 1)
- `limit` (integer, default 20, max 100)

**Response 200**:
```json
{
  "products": [
    {
      "id": "clxxx",
      "name": "Running Shoes",
      "price": "89.99",
      "imageUrl": "https://...",
      "stock": 12,
      "inStock": true
    }
  ],
  "pagination": {
    "page": 1,
    "limit": 20,
    "total": 45
  }
}
```

**Notes**:
- Products with `deletedAt != null` are excluded.
- `inStock` is a derived boolean: `stock > 0`.
- `description` is omitted from list view to keep responses minimal (Performance Principle IV).

---

## GET /api/products/:id

Return full detail for a single active product.

**Auth required**: No

**Response 200**:
```json
{
  "id": "clxxx",
  "name": "Running Shoes",
  "description": "Lightweight running shoes for all terrains.",
  "price": "89.99",
  "imageUrl": "https://...",
  "stock": 12,
  "inStock": true
}
```

**Response 404**: `{ "error": "Product not found" }` — also returned for soft-deleted products.

---

## POST /api/products

Create a new product.

**Auth required**: Yes (ADMIN)

**Request body**:
```json
{
  "name": "Running Shoes",
  "description": "Lightweight running shoes for all terrains.",
  "price": "89.99",
  "imageUrl": "https://example.com/shoe.jpg",
  "stock": 50
}
```

**Validation** (`CreateProductSchema`):
- `name`: string, non-empty, max 200 chars
- `description`: string, non-empty, max 2000 chars
- `price`: string or number representing decimal, > 0, max 2 decimal places
- `imageUrl`: string, valid URL
- `stock`: integer, ≥ 0

**Responses**:

| Status | Condition | Body |
|--------|-----------|------|
| 201 | Created | Full product object |
| 400 | Validation failure | `{ "errors": { ... } }` |
| 401 | Not authenticated | `{ "error": "Unauthorized" }` |
| 403 | Not admin | `{ "error": "Forbidden" }` |

**Side effects**: `revalidatePath('/')` and `revalidatePath('/products')` called on success.

---

## PUT /api/products/:id

Update an existing product. All fields are optional (partial update).

**Auth required**: Yes (ADMIN)

**Request body** (any subset):
```json
{
  "name": "Updated Name",
  "price": "99.99",
  "stock": 25
}
```

**Validation** (`UpdateProductSchema` — all fields optional, same rules as create):

**Responses**:

| Status | Condition | Body |
|--------|-----------|------|
| 200 | Updated | Full updated product object |
| 400 | Validation failure | `{ "errors": { ... } }` |
| 401 | Not authenticated | `{ "error": "Unauthorized" }` |
| 403 | Not admin | `{ "error": "Forbidden" }` |
| 404 | Product not found / deleted | `{ "error": "Product not found" }` |

**Side effects**: Cache revalidation on success.

---

## DELETE /api/products/:id

Soft-delete a product (sets `deletedAt`). Existing orders are unaffected.

**Auth required**: Yes (ADMIN)

**Responses**:

| Status | Condition | Body |
|--------|-----------|------|
| 200 | Deleted | `{ "message": "Product deleted" }` |
| 401 | Not authenticated | `{ "error": "Unauthorized" }` |
| 403 | Not admin | `{ "error": "Forbidden" }` |
| 404 | Product not found | `{ "error": "Product not found" }` |

**Side effects**: Cache revalidation on success.
**Note**: Any CartItems referencing the deleted product are left intact but will be flagged as
unavailable when the cart is rendered. The order service will exclude them from order placement.
