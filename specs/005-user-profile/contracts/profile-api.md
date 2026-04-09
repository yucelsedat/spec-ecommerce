# API Contracts: User Profile, Settings & Cart Quantity

**Branch**: `005-user-profile` | **Date**: 2026-04-08

---

## Authentication

Tüm endpoint'ler iron-session cookie'si gerektirir. Session yoksa `401 Unauthorized`.

---

## GET /api/users/me

Mevcut giriş yapmış kullanıcının profil bilgilerini döndürür.

**Auth**: Zorunlu (CUSTOMER veya ADMIN)

### Response 200

```json
{
  "id": "clx1abc",
  "email": "ali@example.com",
  "firstName": "Ali",
  "lastName": "Yılmaz",
  "role": "CUSTOMER",
  "createdAt": "2026-01-15T10:30:00.000Z"
}
```

`firstName` / `lastName` dolu değilse `null` döner.

### Response 401

```json
{ "error": "Unauthorized" }
```

---

## PATCH /api/users/me

Kullanıcının `firstName` ve `lastName` alanlarını günceller. Diğer alanlar (`email`, `role`) payload'da gönderilse bile dikkate alınmaz (whitelist).

**Auth**: Zorunlu (CUSTOMER veya ADMIN)

### Request Body

```json
{
  "firstName": "Ali",
  "lastName": "Yılmaz"
}
```

Her iki alan opsiyonel. `null` göndermek alanı temizler.

### Validation

| Alan | Kural |
|------|-------|
| `firstName` | `string \| null`, max 50 karakter, opsiyonel |
| `lastName` | `string \| null`, max 50 karakter, opsiyonel |

### Response 200

Güncellenmiş `UserProfileDTO` (GET ile aynı yapı).

### Response 400

```json
{
  "error": "Validation failed",
  "errors": { "fieldErrors": { "firstName": ["String must contain at most 50 character(s)"] } }
}
```

### Response 401

```json
{ "error": "Unauthorized" }
```

---

## PATCH /api/users/me/password

Kullanıcının şifresini değiştirir. Oturumu sonlandırmaz.

**Auth**: Zorunlu (CUSTOMER veya ADMIN)

### Request Body

```json
{
  "currentPassword": "mevcut-sifre",
  "newPassword": "yeni-sifre-en-az-8",
  "confirmPassword": "yeni-sifre-en-az-8"
}
```

### Validation

| Alan | Kural |
|------|-------|
| `currentPassword` | string, min 1, zorunlu |
| `newPassword` | string, min 8, zorunlu |
| `confirmPassword` | `newPassword` ile eşleşmeli |
| `newPassword` | `currentPassword` ile farklı olmalı |

### Response 200

```json
{ "message": "Password updated successfully" }
```

### Response 400 — Validation Hatası

```json
{
  "error": "Validation failed",
  "errors": { "fieldErrors": { "newPassword": ["String must contain at least 8 character(s)"] } }
}
```

### Response 400 — Mevcut Şifre Hatalı

```json
{ "error": "Current password is incorrect" }
```

### Response 400 — Aynı Şifre

```json
{ "error": "New password must differ from current password" }
```

### Response 401

```json
{ "error": "Unauthorized" }
```

---

## PUT /api/cart/items/[id]

Sepetteki bir ürünün miktarını günceller.

**Auth**: Zorunlu (CUSTOMER)

**Path Param**: `id` — CartItem ID

### Request Body

```json
{ "quantity": 3 }
```

### Validation

| Alan | Kural |
|------|-------|
| `quantity` | integer, min 1, zorunlu |

### Response 200

Güncel `CartDTO` (mevcut GET /api/cart ile aynı yapı):

```json
{
  "id": "cart-123",
  "items": [
    {
      "id": "item-456",
      "productId": "prod-789",
      "productName": "Wireless Headphones",
      "productPrice": "49.99",
      "imageUrl": "https://...",
      "quantity": 3,
      "subtotal": "149.97",
      "inStock": true,
      "unavailable": false
    }
  ],
  "total": "149.97"
}
```

### Response 400

```json
{ "error": "Validation failed", "errors": { ... } }
```

### Response 404

```json
{ "error": "Cart item not found" }
```

### Response 409 — Stok Yetersiz

```json
{ "error": "\"Wireless Headphones\" is out of stock" }
```

### Response 401

```json
{ "error": "Unauthorized" }
```

---

## PATCH /api/orders/[id]

Kullanıcının kendi siparişini iptal eder. Yalnızca `PLACED` durumundaki siparişler iptal edilebilir. Atomic transaction: status → `CANCELLED` + stok iadesi.

**Auth**: Zorunlu — siparişin sahibi olmalı

**Path Param**: `id` — Order ID

### Request Body

```json
{ "status": "CANCELLED" }
```

### Validation

| Alan | Kural |
|------|-------|
| `status` | `"CANCELLED"` literali, zorunlu |

### Response 200

Güncel sipariş:

```json
{
  "id": "order-123",
  "status": "CANCELLED",
  "totalAmount": "199.98",
  "placedAt": "2026-04-08T10:00:00.000Z",
  "items": [ ... ]
}
```

### Response 400 — Validation

```json
{ "error": "Validation failed" }
```

### Response 403 — Yetki Yok (Başka Kullanıcının Siparişi)

```json
{ "error": "Forbidden" }
```

### Response 404

```json
{ "error": "Order not found" }
```

### Response 409 — İptal Edilemez Durum

```json
{ "error": "Order cannot be cancelled in its current status" }
```

### Response 401

```json
{ "error": "Unauthorized" }
```

---

## Değişmeyen Endpoint'ler

Aşağıdaki endpoint'ler bu spec'te değiştirilmez:

| Endpoint | Durum |
|----------|-------|
| `GET /api/cart` | Değişmez |
| `POST /api/cart/items` | Değişmez |
| `DELETE /api/cart/items/[id]` | Değişmez |
| `GET /api/orders` | Değişmez |
| `GET /api/orders/[id]` | Değişmez |
| `POST /api/orders` | Değişmez |
| `GET /api/admin/orders/[id]` | Değişmez |
| `PATCH /api/admin/orders/[id]` | Değişmez (admin-only status update) |
