# Tasks: User Profile, Settings & Cart Quantity

**Input**: Design documents from `/specs/005-user-profile/`
**Branch**: `005-user-profile` | **Date**: 2026-04-08
**Prerequisites**: [plan.md](plan.md) · [spec.md](spec.md) · [research.md](research.md) · [data-model.md](data-model.md) · [contracts/profile-api.md](contracts/profile-api.md) · [quickstart.md](quickstart.md)

## Format: `[ID] [P?] [Story?] Description`

- **[P]**: Can run in parallel (different files, no shared state dependencies)
- **[Story]**: User story this task belongs to (US1–US4)
- All file paths are relative to repo root

---

## Phase 1: Setup (Shared Infrastructure)

**Purpose**: Schema değişikliği ve Zod şemaları — tüm user story'lerin bağımlı olduğu temel.

- [ ] T001 Update `prisma/schema.prisma` — `User` modeline `firstName String?` ve `lastName String?` alanları ekle; `prisma migrate dev --name add-user-name-fields` çalıştır; `prisma generate` ile client'ı yenile
- [ ] T002 [P] Create `src/lib/validation/user.schemas.ts` — `UpdateProfileSchema` (`firstName: z.string().max(50).nullable().optional()`, `lastName: z.string().max(50).nullable().optional()`); `ChangePasswordSchema` (`currentPassword` min 1, `newPassword` min 8, `confirmPassword` eşleşme + farklılık refine); her ikisi için `z.infer` ile tip export
- [ ] T003 [P] Update `src/lib/validation/cart.schemas.ts` — `UpdateCartItemSchema` ekle: `z.object({ quantity: z.number().int().min(1) })`; `UpdateCartItemInput` tipini export et

**Checkpoint**: Schema ve Zod şemaları hazır — servis katmanı implementasyonları başlayabilir.

---

## Phase 2: Foundational (Blocking Prerequisites)

**Purpose**: Constitution VI ihlalini düzelt — `categories/[slug]/page.tsx`'teki doğrudan Prisma çağrısı service layer'a taşınmalı.

**⚠️ CRITICAL**: Bu düzeltme hem mevcut bir ihlali kapatır hem de spec'teki user story'lerden bağımsızdır; hemen yapılabilir.

- [ ] T004 Update `src/services/category.service.ts` — `CategoryPageProductDTO` interface ekle (`id`, `name`, `price: string`, `imageUrl`, `stock: number`); `getProductsBySlug(slug: string): Promise<CategoryPageProductDTO[]>` fonksiyonu ekle: `prisma.product.findMany({ where: { deletedAt: null, categories: { some: { slug } } }, select: { id, name, price, imageUrl, stock }, orderBy: { createdAt: "desc" } })`, price `toFixed(2)`
- [ ] T005 Update `src/app/categories/[slug]/page.tsx` — doğrudan `prisma.product.findMany` çağrısını kaldır; `import { getProductsBySlug } from "@/services/category.service"` ile değiştir; `prisma` import'unu sil

**Checkpoint**: Constitution VI ihlali kapatıldı — doğrudan Prisma erişimi sayfa katmanından temizlendi.

---

## Phase 3: User Story 1 — Profil Bilgilerini Görüntüleme & Düzenleme (Priority: P1) 🎯 MVP

**Goal**: Kullanıcı `/profile` sayfasında ad/soyadını görür ve düzenleyebilir.

**Independent Test**: Giriş yap → `/profile`'a git → Ad "Ali", Soyad "Yılmaz" gir → Kaydet → başarı mesajı → sayfayı yenile → değerler kalıcı.

- [ ] T006 [US1] Update `src/services/user.service.ts` — `UserProfileDTO` interface ekle (`id`, `email`, `firstName: string | null`, `lastName: string | null`, `role`, `createdAt: string`); `UserNotFoundError` zaten mevcut — reuse et; `getMe(userId: string): Promise<UserProfileDTO>` fonksiyonu ekle: `prisma.user.findUnique({ where: { id: userId }, select: { id, email, firstName, lastName, role, createdAt } })`; `updateProfile(userId: string, data: UpdateProfileInput): Promise<UserProfileDTO>` ekle: firstName/lastName'i trim et (null olabilir), `prisma.user.update` ile kaydet
- [ ] T007 [US1] Create `src/app/api/users/me/route.ts` — `GET` handler: session kontrolü (401), `userService.getMe(session.user.id)` çağır, `UserProfileDTO` döndür; `PATCH` handler: session kontrolü, `UpdateProfileSchema.safeParse(body)` (400 on fail), `userService.updateProfile(session.user.id, data)` çağır, güncel DTO döndür; `passwordHash` hiçbir yanıtta bulunmaz
- [ ] T008 [US1] Create `src/components/profile/ProfileForm.tsx` — `"use client"`; props: `initialData: { firstName: string | null; lastName: string | null; email: string }`; `firstName`/`lastName` controlled input state; submit: `PATCH /api/users/me` fetch; loading state (button disabled + "Kaydediliyor..."); success state ("Profil güncellendi" mesajı 3s sonra kaybolur); inline error mesajı (API 400 → validation errors, diğerleri → genel hata)
- [ ] T009 [US1] Update `src/app/profile/page.tsx` — Server Component; `getIronSession` ile `user` oku (session yoksa middleware redirect eder); `userService.getMe(user.id)` çağır; `<ProfileForm initialData={...} />` ve `<PasswordForm />` (Phase 4) bileşenlerini render et; sayfa layout: başlık "My Profile", iki bölüm (Profil Bilgileri, Şifre Değiştir)

**Checkpoint**: US1 tamamdır — profil görüntüleme ve ad/soyad düzenleme bağımsız test edilebilir.

---

## Phase 4: User Story 2 — Şifre Değiştirme (Priority: P1)

**Goal**: Kullanıcı mevcut şifresini doğrulayarak yeni şifre belirleyebilir; oturum açık kalır.

**Independent Test**: Doğru mevcut şifre + yeni şifre (≥8 char) + tekrar → Kaydet → başarı → çıkış → eski şifre çalışmaz → yeni şifre çalışır.

- [ ] T010 [US2] Update `src/services/user.service.ts` — `WrongCurrentPasswordError` ve `SamePasswordError` error sınıfları ekle; `changePassword(userId: string, data: ChangePasswordInput): Promise<void>` fonksiyonu ekle: `prisma.user.findUniqueOrThrow({ where: { id: userId } })`, `bcrypt.compare(currentPassword, passwordHash)` → false ise `WrongCurrentPasswordError`; `currentPassword === newPassword` ise `SamePasswordError`; `bcrypt.hash(newPassword, 12)` → `prisma.user.update({ passwordHash })`; `import bcrypt from "bcryptjs"` — zaten package.json'da mevcut
- [ ] T011 [US2] Create `src/app/api/users/me/password/route.ts` — `PATCH` handler: session kontrolü (401); `ChangePasswordSchema.safeParse(body)` (400 on fail); `userService.changePassword(session.user.id, data)` çağır; `WrongCurrentPasswordError` → 400 `{ error: "Current password is incorrect" }`; `SamePasswordError` → 400 `{ error: "New password must differ from current password" }`; başarı → 200 `{ message: "Password updated successfully" }`
- [ ] T012 [US2] Create `src/components/profile/PasswordForm.tsx` — `"use client"`; `currentPassword`, `newPassword`, `confirmPassword` controlled inputs (type="password"); client-side: `newPassword !== confirmPassword` → inline hata, istek gitme; `newPassword.length < 8` → inline hata; submit: `PATCH /api/users/me/password` fetch; loading state; success: "Şifre güncellendi" mesajı + form temizle; error: API 400 mesajını inline göster
- [ ] T013 [US2] Update `src/app/profile/page.tsx` — `<PasswordForm />` import et ve "Şifre Değiştir" bölümüne ekle (T009'da placeholder bırakıldıysa)

**Checkpoint**: US2 tamamdır — şifre değiştirme bağımsız test edilebilir.

---

## Phase 5: User Story 3 — Sepet Ürün Miktarı Güncelleme (Priority: P1)

**Goal**: Sepet sayfasında + / − butonları ile ürün miktarı güncellenir; subtotal, toplam ve navbar badge anlık yenilenir.

**Independent Test**: Sepete ürün ekle → `/cart` → + bas → miktar artar, subtotal güncellenir, badge değişir → stok sınırına ulaş → + disabled → − ile 1'e in → − disabled.

- [ ] T014 [US3] Update `src/services/cart.service.ts` — `updateItemQuantity(userId: string, cartItemId: string, quantity: number): Promise<CartDTO>` fonksiyonu ekle: `prisma.cart.findUnique({ where: { userId } })` → yoksa `CartItemNotFoundError`; `prisma.cartItem.findFirst({ where: { id: cartItemId, cartId: cart.id } })` → yoksa `CartItemNotFoundError`; `prisma.product.findFirst` ile stok kontrolü → `product.stock < quantity` ise `OutOfStockError`; `prisma.cartItem.update({ where: { id: cartItemId }, data: { quantity } })`; güncel `CartDTO` döndür (mevcut `buildCartDTO` + `cartItemSelect` reuse)
- [ ] T015 [US3] Update `src/app/api/cart/items/[id]/route.ts` — mevcut `DELETE` handler'ın yanına `PUT` handler ekle: session kontrolü (401); `UpdateCartItemSchema.safeParse(body)` (400 on fail); `cartService.updateItemQuantity(session.user.id, id, quantity)` çağır; `CartItemNotFoundError` → 404; `OutOfStockError` → 409; başarı → 200 + güncel `CartDTO`
- [ ] T016 [US3] Update `src/components/cart/CartItem.tsx` — mevcut `onRemove` prop'una ek olarak `onQuantityChange?: (id: string, quantity: number) => void` ve `stock: number` prop ekle; − butonu: `quantity === 1` ise disabled; + butonu: `quantity >= stock` ise disabled; her iki buton tıklandığında loading state (disabled + opacity); `PUT /api/cart/items/[id]` fetch → başarıda `onQuantityChange` callback çağır; `OutOfStockError` (409) → inline "Stok yetersiz" mesajı
- [ ] T017 [US3] Update `src/app/cart/page.tsx` — `CartItem` bileşenine `stock` prop geçir (cart API yanıtında `inStock` var; tam stok sayısını almak için `CartItemDTO`'ya `stock` alanı eklenmeli → `cart.service.ts`'deki `CartItemDTO` ve `buildCartDTO`'ya `stock: number` ekle); `onQuantityChange` handler'ı tanımla: state'i güncelle + `CartContext.setCount(newTotal)` çağır

**Checkpoint**: US3 tamamdır — sepet miktarı güncelleme bağımsız test edilebilir.

---

## Phase 6: User Story 4 — Sipariş İptali (Priority: P2)

**Goal**: `PLACED` durumundaki siparişi kullanıcı iptal edebilir; stoklar iade edilir.

**Independent Test**: Sipariş ver → `/orders/[id]` → "Siparişi İptal Et" → onay dialog → onayla → durum "Cancelled" → admin'de stok artışını doğrula.

- [ ] T018 [US4] Update `src/services/order.service.ts` — `OrderNotCancellableError` error sınıfı ekle; `cancelOrder(userId: string, orderId: string): Promise<OrderDTO>` fonksiyonu ekle: `prisma.order.findFirst({ where: { id: orderId }, include: { items: true } })` → yoksa `OrderNotFoundError`; `order.userId !== userId` → `OrderNotFoundError` (403 gibi davranır, bilgi sızdırmaz); `order.status !== "PLACED"` → `OrderNotCancellableError`; `prisma.$transaction([prisma.order.update({ status: "CANCELLED" }), ...items.map(item => prisma.product.update({ where: { id: item.productId ?? undefined }, data: { stock: { increment: item.quantity } } }))])` — `productId` null olabilir (soft-deleted ürün), null ise stok iadesi atla; güncel `OrderDTO` döndür (mevcut `getOrderById` DTO yapısını reuse et)
- [ ] T019 [US4] Update `src/app/api/orders/[id]/route.ts` — mevcut `GET` handler'ın yanına `PATCH` handler ekle: session kontrolü (401); `z.object({ status: z.literal("CANCELLED") }).safeParse(body)` (400 on fail); `orderService.cancelOrder(session.user.id, id)` çağır; `OrderNotFoundError` → 404; `OrderNotCancellableError` → 409 `{ error: "Order cannot be cancelled in its current status" }`; başarı → 200 + güncel `OrderDTO`
- [ ] T020 [US4] Create `src/components/order/CancelOrderButton.tsx` — `"use client"`; props: `orderId: string`; `isOpen` state (onay dialog); `isLoading` state; dialog: "Bu siparişi iptal etmek istediğinize emin misiniz?" + "Evet, İptal Et" / "Vazgeç" butonları; "Evet, İptal Et": `PATCH /api/orders/[id]` fetch `{ status: "CANCELLED" }`; loading state; başarı: `router.refresh()` (Server Component sayfayı yeniler); hata: inline mesaj göster; dialog dışı tıklama (overlay) kapatır
- [ ] T021 [US4] Update `src/app/orders/[id]/page.tsx` — `order.status === "PLACED"` ise `<CancelOrderButton orderId={order.id} />` render et; `import { CancelOrderButton } from "@/components/order/CancelOrderButton"`

**Checkpoint**: US4 tamamdır — sipariş iptali ve stok iadesi bağımsız test edilebilir.

---

## Phase 7: Settings Sayfası

**Goal**: `/settings` stub'ını gerçek UI ile değiştir (bildirim tercihleri, localStorage persist).

**Independent Test**: `/settings`'e git → toggle'ları gör → değiştir → sayfayı yenile → değerler localStorage'dan geri gelir.

- [ ] T022 Update `src/app/settings/page.tsx` — Server Component → Client Component (`"use client"`); bildirim tercihleri: "E-posta bildirimleri", "Sipariş güncellemeleri", "Promosyon e-postaları" toggle'ları; `useState` ile toggle state; `useEffect` ile `localStorage.getItem` ile mount'ta yükle; her toggle değişiminde `localStorage.setItem` ile kaydet; Tailwind toggle UI (checkbox yerine styled switch)

**Checkpoint**: Settings sayfası "Coming soon" olmaktan çıktı.

---

## Phase 8: Unit Test — user.service.ts

**Purpose**: Constitution II gereği yeni servis fonksiyonları için unit test.

- [ ] T023 Create `tests/unit/services/user.service.test.ts` — mevcut `auth.service.test.ts` pattern'ini izle (`jest.mock('@/lib/prisma')`, `jest.mock('bcryptjs')`); `getMe`: user bulundu → DTO döner, user bulunamadı → hata; `updateProfile`: başarılı → güncel DTO, firstName trim; `changePassword`: yanlış mevcut şifre → `WrongCurrentPasswordError`, aynı şifre → `SamePasswordError`, başarılı → void; boundary: newPassword 7 char (Zod'da yakalanır, service test etmez)

---

## Phase 9: Polish & Cross-Cutting Concerns

- [ ] T024 [P] Run `npx tsc --noEmit` — TypeScript strict mode sıfır hata; tüm yeni DTO ve tip tanımlarını doğrula
- [ ] T025 [P] Run `npm run lint` — ESLint sıfır uyarı; `any` kullanımı yok
- [ ] T026 Run `npm run build` — production build başarılı; `/profile`, `/settings`, `/api/users/me`, `/api/users/me/password` route'ları listede görünür

---

## Dependencies & Execution Order

### Phase Dependencies

- **Phase 1 (Setup)**: Bağımsız — hemen başlanabilir
- **Phase 2 (Foundational)**: Phase 1'den bağımsız (farklı dosyalar) — paralel çalışabilir
- **Phase 3 (US1)**: T001 (schema + generate) tamamlandıktan sonra — `firstName`/`lastName` alanlarına bağımlı
- **Phase 4 (US2)**: T001 tamamlandıktan sonra; Phase 3 ile paralel çalışabilir (farklı dosyalar)
- **Phase 5 (US3)**: T001 + T003 tamamlandıktan sonra; Phase 3/4 ile paralel çalışabilir
- **Phase 6 (US4)**: Phase 1'den bağımsız (farklı dosyalar); Phase 3/4/5 ile paralel çalışabilir
- **Phase 7 (Settings)**: Bağımsız — herhangi bir aşamada yapılabilir
- **Phase 8 (Tests)**: Phase 3 tamamlandıktan sonra (test edilen fonksiyonlar hazır olmalı)
- **Phase 9 (Polish)**: Tüm implementasyonlar tamamlandıktan sonra

### Within Each Phase

- T001 → T006, T007, T008, T009 (schema olmadan `firstName` alanı sorgulanamaz)
- T006 → T007 (service olmadan route handler yazılamaz)
- T007 → T008 (API olmadan form component test edilemez)
- T008, T009 → bağımsız (farklı dosyalar, paralel yazılabilir; T009'da T008 import edilir)
- T010 → T011 → T012 (şifre servisi → route → UI)
- T013 → T009 tamamlandıktan sonra (profile page güncellenir)
- T014 → T015 → T016 → T017 (cart service → route → UI → page)
- T018 → T019 → T020 → T021 (order service → route → button → page)

### Parallel Opportunities

- T002 + T003 (farklı dosyalar, bağımsız Zod şemaları)
- T004 + T005 (category service + page — dikkat: T005, T004'e bağımlı)
- T006 + T010 + T014 + T018 (farklı service dosyaları — schema hazırsa paralel)
- T007 + T011 + T015 + T019 (farklı route dosyaları)
- T008 + T012 + T020 (farklı component dosyaları)
- T024 + T025 (lint + tsc — birbirinden bağımsız)

---

## Parallel Example: Phase 3 + 4 + 5 + 6

```
# T001 tamamlandıktan sonra tam paralel — farklı dosyalar:
T006 — src/services/user.service.ts (getMe + updateProfile)
T010 — src/services/user.service.ts (changePassword) ← dikkat: aynı dosya, sıralı
T014 — src/services/cart.service.ts (updateItemQuantity)
T018 — src/services/order.service.ts (cancelOrder)

# Route'lar — paralel:
T007 — src/app/api/users/me/route.ts
T011 — src/app/api/users/me/password/route.ts
T015 — src/app/api/cart/items/[id]/route.ts (PUT eklenir)
T019 — src/app/api/orders/[id]/route.ts (PATCH eklenir)

# Component'ler — paralel:
T008 — src/components/profile/ProfileForm.tsx
T012 — src/components/profile/PasswordForm.tsx
T016 — src/components/cart/CartItem.tsx
T020 — src/components/order/CancelOrderButton.tsx
```

---

## Implementation Strategy

### MVP First (US1 + US3 — P1 Stories, Hızlı Değer)

1. Phase 1: T001, T002, T003 (schema + validation)
2. Phase 2: T004, T005 (constitution fix)
3. Phase 3: T006 → T007 → T008 → T009 (profil sayfası tam)
4. Phase 5: T014 → T015 → T016 → T017 (sepet miktarı)
5. **VALIDATE**: Profil düzenleme + sepet miktarı çalışıyor

### Incremental Delivery

1. Phase 1+2 → altyapı hazır
2. Phase 3 (US1) → profil sayfası çalışıyor
3. Phase 4 (US2) → şifre değiştirme çalışıyor
4. Phase 5 (US3) → sepet miktarı çalışıyor
5. Phase 6 (US4) → sipariş iptali çalışıyor
6. Phase 7 → settings sayfası çalışıyor
7. Phase 8+9 → testler + polish + build

---

## Notes

- T001'den sonra `prisma generate` çalıştırmayı unutma — TypeScript tipleri güncellenmeli
- `user.service.ts`'teki T006 ve T010 **aynı dosyada** ama farklı fonksiyonlar; sıralı yazılabilir veya dikkatli paralel
- `CartItemDTO`'ya `stock` alanı eklenmesi (T017) `buildCartDTO` ve `cartItemSelect`'i etkiler — bu değişiklik mevcut cart endpoint davranışını kırmaz (additive)
- `cancelOrder` içinde `productId` null kontrolü zorunlu — soft-deleted ürün siparişlerde `productId` nullable
- Constitution VI ihlali (T004+T005) pipeline'ı bloklamaz ama sprint başında düzeltmek temiz başlangıç sağlar
- [P] = farklı dosyalar, paralel atanabilir
