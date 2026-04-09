# Research: User Profile, Settings & Cart Quantity

**Branch**: `005-user-profile` | **Date**: 2026-04-08

---

## 1. Schema Değişikliği: `User.firstName` / `User.lastName`

**Decision**: `prisma/schema.prisma`'ya `firstName String?` ve `lastName String?` eklenir; SQLite-uyumlu nullable migration.

**Rationale**: Mevcut `User` modelinde ad/soyad alanı yok. `optional` (nullable) yapılması zorunlu çünkü kayıtlı tüm kullanıcıların bu alanı doldurmamış olacağı kesin.

**Alternatives considered**:
- Ayrı `UserProfile` tablosu → overkill, bu spec'te sadece 2 alan gerekiyor.
- `displayName` tek alan → ad ve soyad ayrı olmalı (isim/soy-isim formatlama esnekliği).

**Migration**: `prisma migrate dev --name add-user-name-fields` — additive, mevcut kayıtları etkilemez.

---

## 2. Şifre Değiştirme: bcryptjs Pattern

**Decision**: `bcryptjs.compare(currentPassword, user.passwordHash)` ile doğrulama, ardından `bcryptjs.hash(newPassword, 12)` ile güncelleme. `user.service.ts`'e `changePassword()` fonksiyonu eklenir.

**Rationale**: `bcryptjs` zaten `auth.service.ts`'de kullanılıyor; aynı saltRounds (12) tutarlılık sağlar. Yeni bir bağımlılık gerekmez.

**Alternatives considered**:
- Session invalidation sonrası → iron-session token'ı şifre değişiminde otomatik geçersiz kılmaz; spec bunu açıkça dışarıda bırakmış (oturum açık kalır).

**Security note**: `currentPassword === newPassword` kontrolü servis katmanında yapılır; 400 döner.

---

## 3. Sepet Quantity Güncelleme: PUT `/api/cart/items/[id]`

**Decision**: Mevcut `src/app/api/cart/items/[id]/route.ts`'e `PUT` handler eklenir. `cart.service.ts`'e `updateItemQuantity(userId, cartItemId, quantity)` fonksiyonu eklenir.

**Rationale**: Route dosyası zaten var (sadece `DELETE` içeriyor). Stok kontrolü `addItem`'daki pattern'den türetilir: `product.stock < quantity` ise `OutOfStockError`.

**Validation**: Zod ile `z.object({ quantity: z.number().int().min(1) })`.

**Alternatives considered**:
- PATCH yerine PUT → Zaten `DELETE`'in yanında `PUT` semantik olarak doğru (quantity'nin tamamı replace edilir).
- Optimistic update → Sepet sayfasında `CartContext.setCount` ile badge güncellenebilir; API yanıtı gelince subtotal/total da güncellenir.

---

## 4. Sipariş İptali: PATCH `/api/orders/[id]`

**Decision**: Mevcut `src/app/api/orders/[id]/route.ts`'e `PATCH` handler eklenir. `order.service.ts`'e `cancelOrder(userId, orderId)` fonksiyonu eklenir; `prisma.$transaction` içinde status → `CANCELLED` + stok iadesi atomically yapılır.

**Rationale**: Admin endpoint (`/api/admin/orders/[id]`) ile karıştırılmaması için customer endpoint ayrı kalır. Transaction zorunlu: status update + her OrderItem için `prisma.product.update({ stock: { increment: qty } })`.

**Alternatives considered**:
- Soft delete yerine status update → `CANCELLED` status mevcut `Order` modelinde geçerli string; yeni alan gerekmez.
- Frontend `window.confirm` vs modal → `window.confirm` spec tarafından açıkça kabul görmüş (inline React state ile modal da geçerli); bu spec'te `CancelOrderButton` client component modal içerecek.

**Authorization**: `order.userId === session.user.id` kontrolü zorunlu; aksi 403.

---

## 5. `categories/[slug]/page.tsx` — Constitution VI İhlali Düzeltmesi

**Decision**: Mevcut direkt `prisma.product.findMany` çağrısı `category.service.ts`'e `getProductsBySlug(slug)` fonksiyonu olarak taşınır; sayfa servisi kullanır.

**Rationale**: Constitution VI — "Direct database access MUST NOT appear outside of the service layer." Mevcut implementasyonda doğrudan Prisma çağrısı var. Bu spec kapsamında düzeltilir.

**New function**: `category.service.ts`'e eklenir:
```ts
export interface CategoryPageProductDTO { id, name, price, imageUrl, stock }
export async function getProductsBySlug(slug: string): Promise<CategoryPageProductDTO[]>
```

---

## 6. `/settings` Sayfası: UI-Only

**Decision**: Bildirim tercihleri için toggle'lar UI olarak gösterilir ancak DB'ye kaydedilmez (`localStorage` kullanılabilir); spec bu kısıtlamayı açıkça onaylamış.

**Rationale**: Schema değişikliği ve User model güncellemesi olmadan tercih saklama sonraki spec'e bırakılmış. Bu spec'in amacı "Coming soon" kaldırmak.

**Implementation**: Client Component; `useState` ile toggle durumu yönetilir; `localStorage.setItem` ile persist edilir (sayfa yenilemede kaybolmaz).

---

## 7. Test Pattern: Mevcut Unit Test Style

**Decision**: Mevcut `tests/unit/services/auth.service.test.ts` pattern'i izlenir — `jest.mock('@/lib/prisma')` ile Prisma mock'lanır.

**New test files**:
- `tests/unit/services/user.service.test.ts` — `getMe`, `updateProfile`, `changePassword` fonksiyonları
- `tests/integration/api/` altına profile ve order cancellation route testleri (mevcut integration test yapısına uygun)

---

## 8. `CartContext` Badge Güncelleme Pattern

**Decision**: Quantity güncelleme sonrasında `CartContext.setCount(newTotal)` çağrılır. `newTotal` API'nin döndürdüğü `CartDTO.items` üzerinden hesaplanır (sum of quantities).

**Rationale**: `incrementCount`/`decrementCount` burada yetersiz — + bir ürün, − başka bir ürün kombinasyonu ile count tutarsız hale gelebilir. `setCount` ile kesin değer set edilmesi daha güvenli.
