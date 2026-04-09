# Feature Specification: Product Categories & Home Carousel

**Feature Branch**: `003-product-categories`
**Created**: 2026-04-07
**Status**: Draft
**Input**: User description: "Ana sayfada carousel yapısı ile farklı kategorilerdeki ürünler görüntülenecek; admin panelinde kategori CRUD yönetimi; bir ürün birden çok kategoride bulunabilir."

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Admin Kategori Yönetimi (Priority: P1)

Admin kullanıcı `/admin/categories` sayfasına girerek tüm kategorileri listeleyebilir, yeni
kategori oluşturabilir, var olanları düzenleyebilir ve silebilir. Her kategorinin bir adı,
benzersiz bir slug'ı ve opsiyonel açıklaması bulunur. Slug belirtilmezse sistem otomatik
olarak addan üretir. Bir kategori silindiğinde ona bağlı ürünler silinmez; yalnızca
ürün-kategori ilişkileri kaldırılır.

**Why this priority**: Carousel ve ürün atama özelliklerinin çalışabilmesi için önce
kategori verilerinin DB'de bulunması gerekir. Admin'in bu verileri yönetebilmesi her şeyin
önkoşuludur.

**Independent Test**: Admin olarak giriş → `/admin/categories` → "Electronics" adında yeni
kategori oluştur → listede göründüğünü doğrula → adını "Electronics & Gadgets" olarak güncelle
→ sil → listeden kalktığını doğrula. Tüm bu işlemler ürünlere dokunmadan bağımsız test edilebilir.

**Acceptance Scenarios**:

1. **Given** admin `/admin/categories`'e gider, **When** sayfa yüklenir,
   **Then** tüm kategoriler name, slug ve ürün sayısıyla listelenir.
2. **Given** admin yeni kategori formunu doldurur (name: "Sports"), **When** kaydet,
   **Then** slug otomatik "sports" olur, kategori listede görünür.
3. **Given** aynı slug'a sahip başka bir kategori varken yeni kategori kaydedilmeye çalışılırsa,
   **When** form gönderilir, **Then** 409 Conflict hatası ve açıklayıcı mesaj döner.
4. **Given** admin bir kategoriyi siler, **When** silme onaylanır,
   **Then** kategori listeden kalkar; o kategorideki ürünler katalogda görünmeye devam eder.

---

### User Story 2 — Ürüne Kategori Atama (Priority: P2)

Admin ürün oluşturma veya düzenleme formunda kategori seçimi yapabilir. Bir ürün sıfır ya da
daha fazla kategoriye atanabilir. Kategori ataması mevcut `ProductForm` bileşeni üzerinden
multi-select kontrol ile gerçekleşir.

**Why this priority**: Kategori yönetimi (P1) tamamlandıktan sonra ürünlere kategori
atanabilmesi gerekir; aksi hâlde carousel boş kalır.

**Independent Test**: Admin → ürün düzenleme sayfası → "Electronics" ve "Featured" kategorilerini
seç → kaydet → `/api/products/:id` endpoint'i ürünün kategorilerini döndürüyor mu doğrula.
Ayrıca kategoriyi kaldırıp tekrar kaydet — ilişki güncelleniyor.

**Acceptance Scenarios**:

1. **Given** admin ürün oluşturma formunu açar, **When** form yüklenir,
   **Then** tüm aktif kategoriler multi-select listesinde görünür.
2. **Given** admin iki kategori seçip ürünü kaydeder, **When** ürün detay API'si sorgulanır,
   **Then** yanıt ürünün her iki kategorisini de içerir.
3. **Given** admin bir ürünün tüm kategorilerini kaldırır, **When** kaydeder,
   **Then** ürün kategorisiz olur ama katalogda görünmeye devam eder.

---

### User Story 3 — Ana Sayfa Kategori Carousel (Priority: P3)

Ziyaretçi (misafir veya giriş yapmış) ana sayfada ürünleri düz grid yerine kategori bazlı
carousel bölümlerinde görür. Her kategori için bir başlık ve yatay kaydırılabilir ürün listesi
sunulur. Ürünü olmayan kategoriler carousel'de gösterilmez.

**Why this priority**: Görsel iyileştirme; P1 ve P2 tamamlandıktan sonra anlam kazanır.
Kategorilere atanmış ürün olmadan carousel boş görünür.

**Independent Test**: Admin'de kategori oluştur, birkaç ürüne ata → ana sayfayı yenile →
o kategoriye ait carousel bölümü görünüyor. Tüm ürünler kaldırılırsa bölüm kayboluyor.

**Acceptance Scenarios**:

1. **Given** en az bir aktif ürün içeren kategori var, **When** ana sayfa yüklenir,
   **Then** o kategori için carousel bölümü başlık + ürün listesiyle görünür.
2. **Given** hiç ürünü olmayan bir kategori var, **When** ana sayfa yüklenir,
   **Then** o kategori carousel'de gösterilmez.
3. **Given** herhangi bir kategorisi olmayan ürünler var, **When** ana sayfa yüklenir,
   **Then** bu ürünler hiçbir carousel bölümünde gösterilmez.

---

### Edge Cases

- Slug alanı boşsa name'den türetilir: boşluklar tire olur, büyük harf küçülür,
  özel karakterler kaldırılır (örn. "Sports & Outdoors" → "sports-outdoors").
- Kategori silinirken DB'deki implicit join satırları (`_CategoryToProduct`) otomatik CASCADE
  ile silinir — Prisma implicit many-to-many bunu garantiler.
- Carousel her yüklemede en fazla 10 ürün gösterir; daha fazlası için kategori sayfası linki.
- Aynı anda birden fazla admin aynı kategoriyi silmeye çalışırsa ikinci istek 404 alır.
- Slug güncelleme sırasında başka bir kategorinin slug'ıyla çakışma → 409.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Admin MUST be able to list, create, update, and delete categories at
  `/admin/categories` with fields: `name` (required, unique), `slug` (unique, auto-generated
  from name if omitted), `description` (optional).
- **FR-002**: System MUST auto-generate slug from `name` when not provided, converting to
  lowercase-hyphenated form and stripping non-alphanumeric characters.
- **FR-003**: System MUST reject duplicate slug with 409 Conflict and a clear error message.
- **FR-004**: Admin MUST be able to assign zero or more categories to a product via the product
  create/edit form using a multi-select control.
- **FR-005**: Product create/update API routes MUST accept an optional `categoryIds: string[]`
  field and sync the product's category relations accordingly (set — not append).
- **FR-006**: Home page MUST render one carousel section per category that contains at least one
  active (non-deleted) product, ordered by category name ascending.
- **FR-007**: Each carousel item MUST display product name, price, thumbnail image, stock status,
  and link to the product detail page.
- **FR-008**: Categories with no active products MUST be omitted from the carousel silently.
- **FR-009**: All `/api/admin/categories/*` routes MUST verify `session.user.role === "ADMIN"`
  server-side before processing the request.
- **FR-010**: The Prisma migration MUST be additive — no existing columns or tables are dropped
  or altered.

### Key Entities

- **Category**: Represents a grouping of products. Fields: `id` (cuid), `name` (unique string),
  `slug` (unique string, URL-safe), `description` (nullable string), `createdAt`, `updatedAt`.
  Has many Products via implicit many-to-many.
- **_CategoryToProduct**: Implicit Prisma join table linking `Category.id` ↔ `Product.id`.
  Created automatically by Prisma; no explicit model needed. CASCADE on category delete.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Admin can create, edit, and delete a category in under 1 minute without page reload
  errors.
- **SC-002**: Product edit form loads with all existing categories pre-selected within 2 seconds.
- **SC-003**: After assigning a category to a product, the home page carousel reflects the change
  within 60 seconds (ISR revalidation).
- **SC-004**: `npm run build` and `npm run lint` pass with zero errors after implementation.
- **SC-005**: Home page carousel renders correctly with seed data (≥1 category with products).

---

## Assumptions

- Prisma implicit many-to-many (`@@relation`) is used — no explicit `CategoryProduct` join model.
  Prisma handles the join table (`_CategoryToProduct`) automatically.
- SQLite is used for local development; the migration must be SQLite-compatible (no `ENUM` types,
  no `ARRAY` columns).
- Carousel does not require client-side JS for scrolling in v1 — CSS `overflow-x: auto` with
  `flex` is sufficient; a JS-based carousel library is out of scope.
- Maximum 10 products shown per category in the carousel; no "load more" in v1.
- Category deletion is hard delete (not soft delete) — categories are admin-managed metadata,
  not customer-facing records requiring audit trail.
- A product with no categories assigned is valid and remains in the catalogue; it simply does
  not appear in any carousel section.
- The existing `listActive()` pagination on the home page will be replaced by the carousel view;
  a separate `/products` catalogue page (if needed) is out of scope for this feature.
