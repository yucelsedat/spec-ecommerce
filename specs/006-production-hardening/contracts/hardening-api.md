# API Contracts: Production Hardening

**Branch**: `006-production-hardening` | **Date**: 2026-04-08

---

## Rate Limiting — Yanıt Başlıkları

Rate limit aşıldığında tüm etkilenen endpoint'ler aynı yapıyı döndürür.

### Response 429 Too Many Requests

```http
HTTP/1.1 429 Too Many Requests
Content-Type: application/json
Retry-After: 60
X-RateLimit-Limit: 10
X-RateLimit-Remaining: 0
X-RateLimit-Reset: 1712578860
```

```json
{ "error": "Too many requests. Please try again later." }
```

**Etkilenen Endpoint'ler**:

| Endpoint | Limit | Window |
|----------|-------|--------|
| `POST /api/auth/login` | 10 req | 60s |
| `POST /api/auth/register` | 5 req | 60s |
| `GET /api/search` | 30 req | 60s |

---

## GET /api/admin/stats

Dashboard istatistiklerini döndürür.

**Auth**: Zorunlu — ADMIN role

### Response 200

```json
{
  "totalUsers": 142,
  "totalOrders": 89,
  "totalRevenue": "4521.50",
  "lowStockProducts": [
    { "id": "clx1abc", "name": "Wireless Headphones", "stock": 2 },
    { "id": "clx2def", "name": "USB-C Cable", "stock": 4 }
  ]
}
```

- `totalRevenue`: `CANCELLED` olmayan siparişlerin `totalAmount` toplamı, `toFixed(2)`
- `lowStockProducts`: `stock ≤ 5` ve `deletedAt = null` olan ürünler; stok artan sırada; max 20

### Response 403

```json
{ "error": "Forbidden" }
```

### Response 401

```json
{ "error": "Unauthorized" }
```

---

## GET /api/admin/users (Updated — Pagination)

Admin kullanıcı listesini sayfalı döndürür.

**Auth**: Zorunlu — ADMIN role

### Query Parameters

| Parametre | Tip | Varsayılan | Kısıt |
|-----------|-----|-----------|-------|
| `page` | integer | `1` | min 1 |
| `limit` | integer | `20` | min 1, max 100 |

### Response 200

```json
{
  "users": [
    {
      "id": "clx1abc",
      "email": "user@example.com",
      "role": "CUSTOMER",
      "createdAt": "2026-01-15T10:30:00.000Z",
      "orderCount": 3
    }
  ],
  "meta": {
    "total": 142,
    "page": 1,
    "limit": 20,
    "totalPages": 8
  }
}
```

**Değişen Davranış**:
- Önceki: Tüm kullanıcıları limit olmadan döndürüyordu
- Yeni: `page`/`limit` ile sayfalı; `meta` nesnesi eklendi
- `limit > 100` → 100'e clamp edilir
- `page` sayfa dışı (örn. page=999 ama toplam 8 sayfa) → `users: []`, `meta` doğru total ile

### Response 403 / 401

```json
{ "error": "Forbidden" }
{ "error": "Unauthorized" }
```

---

## Security Headers — HTTP Yanıt Başlıkları

Tüm sayfalar ve API endpoint'lerinde aşağıdaki başlıklar mevcuttur.

```http
Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-{nonce}' 'strict-dynamic'; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data: https:; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none';
Strict-Transport-Security: max-age=63072000; includeSubDomains
X-Frame-Options: DENY
X-Content-Type-Options: nosniff
Referrer-Policy: strict-origin-when-cross-origin
Permissions-Policy: camera=(), microphone=(), geolocation=()
```

**Not**: `nonce` her request'te unique bir değerdir (`crypto.randomUUID()` base64).

---

## Değişmeyen Endpoint'ler

Bu spec'te aşağıdaki endpoint'lerin contract'ı değişmez; yalnızca rate limiting yanıt davranışı eklenir:

| Endpoint | Değişiklik |
|----------|-----------|
| `POST /api/auth/login` | Rate limit eklendi (429 mümkün) |
| `POST /api/auth/register` | Rate limit eklendi (429 mümkün) |
| `GET /api/search` | Rate limit eklendi (429 mümkün) |
| `PATCH /api/admin/orders/[id]` | `"CANCELLED"` artık geçerli status değeri |
