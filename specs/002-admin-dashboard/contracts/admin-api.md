# API Contracts: Admin Dashboard

**Branch**: `002-admin-dashboard` | **Date**: 2026-04-07  
**Auth**: Tüm endpoint'ler ADMIN role gerektirir. Eksik session → 401, yanlış role → 403.

---

## US6 — Dashboard Stats

### GET /api/admin/stats

**Auth**: ADMIN  
**Body**: yok

**Response 200**:
```json
{
  "productCount": 10,
  "orderCount": 42,
  "totalRevenue": "1284.50",
  "lowStockProducts": [
    { "id": "cuid", "name": "Widget X", "stock": 2 }
  ],
  "recentOrders": [
    {
      "id": "cuid",
      "userEmail": "customer@example.com",
      "totalAmount": "59.99",
      "placedAt": "2026-04-07T10:00:00.000Z",
      "status": "PLACED"
    }
  ]
}
```

**Errors**:
- `401` — oturum yok
- `403` — ADMIN değil

---

## US7 — Sipariş Yönetimi

### GET /api/admin/orders

**Auth**: ADMIN  
**Body**: yok  
**Query**: yok (ilk versiyonda sayfalama yok, max 50)

**Response 200**:
```json
[
  {
    "id": "cuid",
    "userEmail": "customer@example.com",
    "totalAmount": "149.98",
    "itemCount": 3,
    "status": "PLACED",
    "placedAt": "2026-04-07T10:00:00.000Z"
  }
]
```

**Errors**:
- `401` — oturum yok
- `403` — ADMIN değil

---

### PATCH /api/admin/orders/:id

**Auth**: ADMIN  
**Content-Type**: application/json

**Request Body**:
```json
{ "status": "SHIPPED" }
```

Geçerli değerler: `"PLACED"` | `"SHIPPED"` | `"DELIVERED"`

**Response 200**:
```json
{
  "id": "cuid",
  "status": "SHIPPED",
  "userEmail": "customer@example.com",
  "totalAmount": "149.98",
  "placedAt": "2026-04-07T10:00:00.000Z"
}
```

**Errors**:
- `400` — Zod validation hatası (geçersiz status değeri)
- `401` — oturum yok
- `403` — ADMIN değil
- `404` — sipariş bulunamadı

---

## US8 — Kullanıcı Yönetimi

### GET /api/admin/users

**Auth**: ADMIN  
**Body**: yok

**Response 200**:
```json
[
  {
    "id": "cuid",
    "email": "user@example.com",
    "role": "CUSTOMER",
    "createdAt": "2026-04-06T00:00:00.000Z",
    "orderCount": 5
  }
]
```

**Errors**:
- `401` — oturum yok
- `403` — ADMIN değil

---

### PATCH /api/admin/users/:id

**Auth**: ADMIN  
**Content-Type**: application/json

**Request Body**:
```json
{ "role": "ADMIN" }
```

Geçerli değerler: `"CUSTOMER"` | `"ADMIN"`

**Response 200**:
```json
{
  "id": "cuid",
  "email": "user@example.com",
  "role": "ADMIN",
  "createdAt": "2026-04-06T00:00:00.000Z",
  "orderCount": 2
}
```

**Errors**:
- `400` — Zod validation hatası VEYA kendi rolünü değiştirmeye çalışıyor (self-demotion)
- `401` — oturum yok
- `403` — ADMIN değil
- `404` — kullanıcı bulunamadı
