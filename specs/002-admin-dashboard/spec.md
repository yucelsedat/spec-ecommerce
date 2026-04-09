# Feature Specification: Admin Dashboard & Analytics

**Feature Branch**: `002-admin-dashboard`  
**Created**: 2026-04-07  
**Status**: Draft  
**Input**: User description: "Admin dashboard and analytics"

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Admin Overview Dashboard (Priority: P1)

Admin kullanıcı `/admin` sayfasına girdiğinde uygulamanın genel durumunu gösteren bir özet
paneli görür: toplam ürün, sipariş, gelir ve düşük stoklu ürün uyarıları. Bu sayfa mevcut
`/admin/products/` sayfasına giriş noktası görevi de görür.

**Why this priority**: `/admin` route'u şu an 404 döndürüyor. Admin'in uygulamaya ilk giriş
noktası olması gereken bu sayfa eksik — en kritik parça.

**Independent Test**: Admin hesabıyla giriş yap → `/admin`'e git → toplam ürün sayısı, sipariş
sayısı ve toplam gelir rakamlarının doğru göründüğünü doğrula. Tek başına value üretir.

**Acceptance Scenarios**:

1. **Given** admin olarak giriş yapılmış, **When** `/admin`'e gidilir, **Then** aktif ürün sayısı, toplam sipariş sayısı, toplam gelir ve son 5 sipariş listesi görüntülenir.
2. **Given** stok < 5 olan ürün var, **When** dashboard yüklenir, **Then** "Düşük Stok" uyarı bölümünde o ürün listelenir.
3. **Given** admin olmayan kullanıcı, **When** `/admin`'e erişmeye çalışır, **Then** 403 ya da login'e yönlendirilir (middleware zaten koruyor).

---

### User Story 2 - Admin Sipariş Yönetimi (Priority: P2)

Admin tüm kullanıcıların siparişlerini görebilir, detayına bakabilir ve sipariş durumunu
güncelleyebilir (PLACED → SHIPPED → DELIVERED).

**Why this priority**: Ürün yönetimi zaten var. Sipariş yönetimi olmadan admin operasyonel
kontrolü tamamlanamaz.

**Independent Test**: Admin olarak giriş → `/admin/orders` → tüm kullanıcıların siparişleri
görünüyor → bir siparişe tıkla → durumu "SHIPPED" yap → değişiklik kaydedildi.

**Acceptance Scenarios**:

1. **Given** birden fazla müşterinin siparişi var, **When** admin `/admin/orders`'a gider, **Then** tüm siparişler (tüm kullanıcılara ait) tarih sırasıyla listelenir.
2. **Given** admin bir siparişin detayına bakar, **When** durumu günceller, **Then** sipariş status'u değişir ve müşterinin `/orders/:id` sayfasında güncel durum görünür.
3. **Given** geçersiz durum değeri gönderilirse, **When** PATCH isteği yapılır, **Then** 400 Bad Request döner.

---

### User Story 3 - Admin Kullanıcı Yönetimi (Priority: P3)

Admin tüm kayıtlı kullanıcıları görebilir ve bir kullanıcıya ADMIN rolü verebilir ya da
geri alabilir.

**Why this priority**: Nice-to-have — mevcut seed ile admin oluşturuluyor, manuel rol değiştirme
acil değil ama yönetimi tamamlar.

**Independent Test**: Admin → `/admin/users` → kullanıcı listesi görünüyor → bir kullanıcıya
ADMIN rolü ver → o kullanıcı artık `/admin`'e erişebiliyor.

**Acceptance Scenarios**:

1. **Given** kayıtlı kullanıcılar mevcut, **When** admin `/admin/users`'a gider, **Then** tüm kullanıcılar email, rol ve kayıt tarihi ile listelenir.
2. **Given** admin bir kullanıcının rolünü ADMIN yapar, **When** o kullanıcı giriş yapar, **Then** admin paneline erişebilir.
3. **Given** admin kendi rolünü değiştirmeye çalışır, **When** PATCH isteği yapılır, **Then** 400 döner (self-demotion yasak).

---

### Edge Cases

- Dashboard isteği yapılırken DB boşsa (ürün/sipariş yok) → sayılar 0, liste boş, hata yok.
- Sipariş durumu zaten DELIVERED iken tekrar güncelleme → 400 ya da idempotent kabul.
- Admin olmayan kullanıcı `/api/admin/*` endpoint'lerine doğrudan istek atarsa → 403.
- Çok fazla sipariş varsa (`/admin/orders`) → sayfalama olmadan performans sorunu; ilk versiyonda en son 50 sipariş yeterli.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: System MUST display aggregate stats (product count, order count, total revenue) on `/admin` dashboard fetched server-side.
- **FR-002**: System MUST list low-stock products (stock < 5) on the dashboard with a visual warning.
- **FR-003**: System MUST expose `GET /api/admin/stats` returning `{ productCount, orderCount, totalRevenue, lowStockProducts[], recentOrders[] }`.
- **FR-004**: Admin MUST be able to view all orders (all users) at `/admin/orders`, sorted by `placedAt` descending, limited to 50.
- **FR-005**: Admin MUST be able to update order status via `PATCH /api/admin/orders/[id]` with `{ status: "PLACED" | "SHIPPED" | "DELIVERED" }`.
- **FR-006**: Admin MUST be able to view all registered users at `/admin/users` with email, role, and `createdAt`.
- **FR-007**: Admin MUST be able to change a user's role via `PATCH /api/admin/users/[id]` — self-role-change MUST be rejected with 400.
- **FR-008**: All `/api/admin/*` routes MUST verify ADMIN role server-side (not just rely on middleware).
- **FR-009**: All new API routes MUST validate request body with Zod before any business logic.

### Key Entities

- **DashboardStats**: Aggregate read model — not persisted, computed on each request from `Product`, `Order`, `OrderItem` tables.
- **OrderStatusUpdate**: `{ status: OrderStatus }` — input DTO for PATCH /api/admin/orders/[id].
- **UserRoleUpdate**: `{ role: "CUSTOMER" | "ADMIN" }` — input DTO for PATCH /api/admin/users/[id].

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `/admin` sayfası 200 döndürür ve doğru aggregate değerleri gösterir (seed verisiyle test edilebilir).
- **SC-002**: `PATCH /api/admin/orders/[id]` geçerli status ile 200, geçersizle 400 döndürür.
- **SC-003**: ADMIN olmayan kullanıcı tüm `/api/admin/*` endpoint'lerinden 403 alır.
- **SC-004**: `npm run build` ve `npm run lint` sıfır hata ile geçer.

---

## Assumptions

- Mevcut iron-session + middleware altyapısı admin route koruması için yeterli; ek auth sistemi gerekmez.
- Sipariş durumu string-based (`"PLACED"`, `"SHIPPED"`, `"DELIVERED"`) — Prisma schema'da zaten String.
- İlk versiyonda sayfalama yok; `/admin/orders` en son 50, `/admin/users` tüm kullanıcılar.
- Admin nav linki `src/app/layout.tsx`'te zaten var (AuthNav üzerinden); ayrı nav değişikliği gerekmez.
- Yeni Prisma migration gerekmez — mevcut schema yeterli (User.role, Order.status zaten mevcut).
