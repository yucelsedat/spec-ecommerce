# Feature Specification: Toast / Notification System

**Feature Branch**: `008-toast-notifications`
**Created**: 2026-04-09
**Status**: Draft
**Input**: 007-design-system spec'inin tamamlanmasının ardından; "Toast/notification sistemi bu spec kapsamı dışıdır — Seçenek B spec'inde ele alınacaktır." notu doğrultusunda oluşturuldu. Uygulamada şu anda dağınık inline hata/başarı mesajları mevcut (`text-red-600`, `text-green-600`, `setTimeout` + state); bunlar tutarlı bir toast altyapısıyla değiştirilecek.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Toast Component: Görsel Geri Bildirim (Priority: P1)

Bir kullanıcı sepete ürün eklediğinde, profil bilgilerini güncellediğinde ya da bir sipariş iptal ettiğinde ekranın sağ alt köşesinde kısa süreli, renk kodlu bir bildirim beliriyor. Bildirim 3 saniye sonra otomatik kapanıyor; kullanıcı isterse X butonuyla manuel olarak da kapatabilir.

**Why this priority**: Mevcut uygulama `AddToCartButton`'da hiç success feedback vermiyor; `ProfileForm`'da `setTimeout` ile state temizleme var ama component unmount olunca ya da kullanıcı hızla navigasyon yaparsa temiz kapanmıyor. Merkezi toast sistemi bu sorunları bir seferde çözüyor.

**Independent Test**: `npm run dev` → Herhangi bir ürün kartından "Add to Cart" tıkla → Sağ altta yeşil "Added to cart!" toast'u gör. 3 saniye bekle → toast kaybolur. X tıkla → anında kapanır.

**Acceptance Scenarios**:

1. **Given** bir toast `variant="success"` ile tetiklendiğinde, **When** ekranda göründüğünde, **Then** `bg-success-100 text-success-700 border-success-200` stilleriyle sağ alt köşede render edilir; soldan kayarak girer (slide-in animasyonu).
2. **Given** bir toast `variant="error"` ile tetiklendiğinde, **When** ekranda göründüğünde, **Then** `bg-error-100 text-error-700 border-error-200` stilleriyle görünür; hata senaryolarında tetiklenir.
3. **Given** bir toast `variant="warning"` ile tetiklendiğinde, **When** ekranda göründüğünde, **Then** `bg-warning-100 text-warning-700 border-warning-200` stilleriyle görünür.
4. **Given** bir toast `variant="info"` ile tetiklendiğinde, **When** ekranda göründüğünde, **Then** `bg-brand-100 text-brand-700 border-brand-200` stilleriyle görünür.
5. **Given** bir toast göründüğünde, **When** 3 saniye geçtiğinde, **Then** toast otomatik olarak fade-out animasyonuyla kaybolur; DOM'dan kaldırılır.
6. **Given** bir toast göründüğünde, **When** kullanıcı X (kapat) butonuna tıkladığında, **Then** toast anında kapanır; otomatik kapanma timer'ı temizlenir.
7. **Given** birden fazla toast aynı anda tetiklendiğinde, **When** birden fazla aksiyon art arda gerçekleştiğinde, **Then** toast'lar sağ alt köşede dikey stack olarak sıralanır; her biri bağımsız timer'a sahiptir.

---

### User Story 2 — ToastProvider & useToast Hook (Priority: P1)

Uygulamanın herhangi bir bileşeni (sunucu ya da istemci), tek bir `useToast()` hook çağrısıyla toast gösterebilir. Global state yönetimi için Context API kullanılır; üçüncü taraf kütüphane gerekmez.

**Why this priority**: Toast'ların uygulamanın her yerinden (cart actions, profile form, admin panel) tetiklenebilmesi için merkezi bir API gerekli. Bileşen bazlı state bu ihtiyacı karşılamaz.

**Independent Test**: DevTools Console'da `window` scope'una erişilemeyen bir bileşen — ancak `useToast()` hook'u `import { useToast } from "@/hooks/useToast"` ile her Client Component'ten çağrılabilir olmalı. TypeScript type check: `npx tsc --noEmit` hata vermez.

**Acceptance Scenarios**:

1. **Given** `ToastProvider` `src/app/layout.tsx`'te root layout'a eklendiğinde, **When** uygulama çalıştığında, **Then** tüm child bileşenler `useToast()` hook'una erişebilir.
2. **Given** bir Client Component `const { showToast } = useToast()` çağırdığında, **When** `showToast({ message: "...", variant: "success" })` çağrıldığında, **Then** yeni bir toast DOM'a eklenir ve sağ altta görünür.
3. **Given** `ToastProvider` dışında `useToast()` çağrıldığında, **When** bu hata durumu meydana geldiğinde, **Then** anlamlı bir hata mesajı fırlatılır: `"useToast must be used within ToastProvider"`.
4. **Given** `showToast` fonksiyonu çağrıldığında, **When** `duration` parametresi belirtilmediğinde, **Then** default olarak 3000ms kullanılır; `duration` belirtilirse o süre kullanılır.
5. **Given** birden fazla toast gösterildiğinde, **When** biri kapatıldığında, **Then** diğer toast'lar yerini ayarlayarak kayar; layout shift minimum düzeyde kalır.

---

### User Story 3 — AddToCartButton: Başarı Toast'u (Priority: P1)

Kullanıcı bir ürün kartındaki veya ürün detay sayfasındaki "Add to Cart" butonuna tıkladığında, ürün başarıyla sepete eklenirse yeşil bir success toast görünür. Hata oluşursa kırmızı error toast tetiklenir.

**Why this priority**: Mevcut `AddToCartButton` hiç kullanıcı geri bildirimi vermiyor — ürün eklendiğinde sessizce oldu. Bu kritik kullanıcı aksiyonu için geri bildirim eksikliği UX sorunudur.

**Independent Test**: `npm run dev` → Ana sayfada herhangi bir ürün kartında "Add to Cart" tıkla → "Added to cart!" success toast'u sağ altta görünür → 3 saniye sonra kaybolur.

**Acceptance Scenarios**:

1. **Given** kullanıcı kimliği doğrulanmış (logged in) ve ürün mevcut stokta, **When** "Add to Cart" tıklanır, **Then** API başarı döner ve `"Added to cart!"` success toast gösterilir.
2. **Given** API isteği başarısız olursa (network error veya server error), **When** "Add to Cart" tıklanır, **Then** `"Failed to add to cart. Please try again."` error toast gösterilir.
3. **Given** kullanıcı giriş yapmamışsa ve "Add to Cart" tıklanırsa, **When** API 401 döner, **Then** kullanıcı `/auth/login` sayfasına yönlendirilir (mevcut davranış korunur); toast gösterilmez.
4. **Given** buton `isLoading` state'inde, **When** toast gösterildiğinde, **Then** loading state bitmeden toast görünmez; loading tamamlandıktan sonra gösterilir.

---

### User Story 4 — ProfileForm & PasswordForm: Başarı/Hata Toast'ları (Priority: P1)

Kullanıcı profil sayfasında adını/soyadını güncelleyip "Save Changes" tıkladığında veya şifre değişikliği yapıp kaydettiğinde, sonuç toast ile bildirilir. Mevcut inline `text-green-600` ve `text-red-600` mesajlar kaldırılır.

**Why this priority**: `ProfileForm.tsx` şu anda `setTimeout(3000)` ile state temizleme yapıyor — component unmount olduğunda timer leak oluşuyor. Toast sistemi bu sorunu da çözüyor.

**Independent Test**: `npm run dev` → `/profile` → Adı değiştir → "Save Changes" tıkla → Sağ altta "Profile updated successfully!" success toast → Inline yeşil mesaj yok.

**Acceptance Scenarios**:

1. **Given** kullanıcı profil formunu doldurup kaydedince, **When** API başarı döner, **Then** `"Profile updated successfully!"` success toast gösterilir; formda artık inline success mesajı yoktur.
2. **Given** profil kaydetme başarısız olursa, **When** API hata döner, **Then** `"Failed to update profile."` error toast gösterilir; inline `text-error-600` mesajlar kaldırılır.
3. **Given** kullanıcı şifre değişikliği yapıp kaydedince, **When** API başarı döner, **Then** `"Password changed successfully!"` success toast gösterilir.
4. **Given** şifre değişikliği başarısız olursa (yanlış mevcut şifre), **When** API 400 döner, **Then** `"Current password is incorrect."` error toast gösterilir.
5. **Given** component unmount olduğunda (kullanıcı sayfadan ayrıldığında), **When** toast timer aktifse, **Then** timer otomatik temizlenir; memory leak olmaz.

---

### User Story 5 — Admin Panel: Aksiyonlar için Toast (Priority: P2)

Admin sipariş durumu güncellediğinde, kullanıcı rolü değiştirdiğinde veya diğer admin aksiyonlarını gerçekleştirdiğinde, sonuç toast ile bildirilir. Mevcut inline hata mesajları (örn. `AdminUserTable`'daki `"Failed"` kırmızı text) kaldırılır.

**Why this priority**: Admin paneli aksiyonlardan sonra hiç ya da yetersiz geri bildirim veriyor. `OrderStatusForm` ve `AdminUserTable` inline error state kullanıyor; tutarsız UX.

**Independent Test**: Admin → Orders → Bir siparişin durumunu "SHIPPED" yap → "Order status updated!" success toast → Admin → Users → Bir kullanıcının rolünü değiştir → Başarı toast.

**Acceptance Scenarios**:

1. **Given** admin bir siparişin durumunu güncellediğinde, **When** API başarı döner, **Then** `"Order status updated!"` success toast gösterilir; `OrderStatusForm`'dan inline error state kaldırılır.
2. **Given** sipariş durum güncellemesi başarısız olursa, **When** API hata döner, **Then** `"Failed to update order status."` error toast gösterilir.
3. **Given** admin bir kullanıcının rolünü değiştirdiğinde, **When** API başarı döner, **Then** `"User role updated!"` success toast gösterilir; `AdminUserTable`'daki inline `"Failed"` text kaldırılır.
4. **Given** kullanıcı rol güncellemesi başarısız olursa, **When** API hata döner, **Then** `"Failed to update user role."` error toast gösterilir.

---

### User Story 6 — CancelOrderButton: Onay + Toast (Priority: P2)

Kullanıcı siparişini iptal ettiğinde, önce bir onay mekanizması çalışır (mevcut `confirm()` diyalogu korunur), ardından işlem sonucu toast ile bildirilir. Mevcut inline `text-red-600` error mesajı kaldırılır.

**Why this priority**: `CancelOrderButton` mevcut `window.confirm()` kullanıyor — bu davranış korunmalı ama sonuç bildirimini toast'a taşımak tutarlılık için gerekli.

**Independent Test**: `/orders` → Aktif siparişi iptal et → confirm dialog → Onayla → `"Order cancelled successfully."` success toast.

**Acceptance Scenarios**:

1. **Given** kullanıcı "Cancel Order" tıkladığında, **When** `window.confirm()` onaylanırsa, **Then** API çağrısı yapılır ve başarıda `"Order cancelled successfully."` success toast gösterilir.
2. **Given** kullanıcı "Cancel Order" tıkladığında, **When** `window.confirm()` reddedilirse, **Then** API çağrısı yapılmaz; toast gösterilmez.
3. **Given** iptal API isteği başarısız olursa, **When** API hata döner, **Then** `"Failed to cancel order. Please try again."` error toast gösterilir; inline error text kaldırılır.

---

### Edge Cases

- Toast container, sayfanın `z-index` hiyerarşisinde en üstte olmalıdır (`z-[9999]`); modal, drawer ve overlay elemanlarının üstünde render edilmelidir.
- SSR uyumluluğu: `ToastProvider` Client Component olmalı (`"use client"`); server component'lerde `useToast()` kullanılamaz — bu bileşenler `showToast`'u prop drilling veya Server Action callback aracılığıyla tetikler.
- Birden fazla toast gösterildiğinde toplam maksimum sayı 5 ile sınırlandırılmalıdır; 6. toast geldiğinde en eski toast otomatik kaldırılır.
- Keyboard erişilebilirliği: Toast açıkken `Escape` tuşu toast'u kapatmamalıdır (navigasyon odağını bozar); yalnızca X butonu kapat işlevi yapar.
- `prefers-reduced-motion`: Bu CSS media query aktifse slide-in animasyonu devre dışı kalır; toast anında görünür/kaybolur.
- Erişilebilirlik: Toast container `role="status"` veya `aria-live="polite"` attribute'u taşımalıdır; screen reader kullanıcıları bildirimleri duyabilmeli.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `src/components/ui/Toast.tsx` — Toast bileşeni oluşturulacak. `variant`: `"success" | "error" | "warning" | "info"`, `message: string`, `onClose: () => void` prop'larını alır. 007-design-system token'larını (`brand`, `success`, `warning`, `error`) kullanır.
- **FR-002**: `src/components/ui/ToastContainer.tsx` — Toast'ları sağ alt köşede stack halinde gösteren wrapper bileşeni. `role="status"` ve `aria-live="polite"` attribute'larını içerir.
- **FR-003**: `src/context/ToastContext.tsx` — `ToastProvider` ve `useToast` hook'unu barındıran Context module. `showToast({ message, variant, duration? })` API'sini export eder.
- **FR-004**: `src/app/layout.tsx` — `ToastProvider` root layout'a eklenir; `ToastContainer` layout içinde render edilir.
- **FR-005**: `src/components/product/AddToCartButton.tsx` — API sonucuna göre `showToast` çağrılır. Başarıda `"Added to cart!"` (success), hata durumunda `"Failed to add to cart."` (error) toast gösterilir.
- **FR-006**: `src/app/profile/components/ProfileForm.tsx` — Mevcut `setTimeout` + inline state kaldırılır; başarıda `"Profile updated successfully!"` (success), hata durumunda error toast gösterilir.
- **FR-007**: `src/app/profile/components/PasswordForm.tsx` — Mevcut inline success/error state kaldırılır; toast ile değiştirilir.
- **FR-008**: `src/app/orders/components/CancelOrderButton.tsx` — Mevcut inline error state kaldırılır; işlem sonucu toast ile bildirilir.
- **FR-009**: `src/components/admin/OrderStatusForm.tsx` — Mevcut inline error state kaldırılır; işlem sonucu toast ile bildirilir.
- **FR-010**: `src/components/admin/AdminUserTable.tsx` — Mevcut inline `"Failed"` text kaldırılır; işlem sonucu toast ile bildirilir.
- **FR-011**: Toast maksimum sayısı 5 ile sınırlandırılır; 6. toast geldiğinde en eskisi kaldırılır.
- **FR-012**: `prefers-reduced-motion` aktifken animasyon devre dışı kalır.
- **FR-013**: `npx tsc --noEmit` sıfır hata, `npm run lint` sıfır uyarı, `npm run build` başarılı.

### Key Entities / Components

| Dosya | Değişiklik Türü | Açıklama |
|-------|----------------|----------|
| `src/components/ui/Toast.tsx` | CREATE | Tek toast bileşeni; variant renkleri 007 token'larıyla |
| `src/components/ui/ToastContainer.tsx` | CREATE | Stack container; `role="status"` `aria-live="polite"` |
| `src/context/ToastContext.tsx` | CREATE | Context, Provider, useToast hook |
| `src/app/layout.tsx` | MODIFY | ToastProvider + ToastContainer entegrasyonu |
| `src/components/product/AddToCartButton.tsx` | MODIFY | showToast çağrısı ekle |
| `src/app/profile/components/ProfileForm.tsx` | MODIFY | setTimeout + inline state → toast |
| `src/app/profile/components/PasswordForm.tsx` | MODIFY | inline state → toast |
| `src/app/orders/components/CancelOrderButton.tsx` | MODIFY | inline error → toast |
| `src/components/admin/OrderStatusForm.tsx` | MODIFY | inline error → toast |
| `src/components/admin/AdminUserTable.tsx` | MODIFY | inline "Failed" → toast |

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Sağ alt köşede toast stack'i görünür; z-index tüm modal/drawer'ların üstündedir.
- **SC-002**: `useToast()` hook'u herhangi bir Client Component'ten erişilebilir; `showToast` çağrısı toast'u render eder.
- **SC-003**: `AddToCartButton` başarıda `"Added to cart!"` success toast, hata durumunda error toast gösterir; hiçbir inline mesaj kalmaz.
- **SC-004**: `ProfileForm` ve `PasswordForm` kaynak kodunda `setTimeout` ve inline success/error state kalmaz; toast kullanılır.
- **SC-005**: `CancelOrderButton`, `OrderStatusForm`, `AdminUserTable` kaynak kodlarında inline `text-error-*` ya da `text-green-*` mesaj state kalmaz.
- **SC-006**: Toast'lar 007-design-system token'larını (`bg-success-100`, `text-error-700` vb.) kullanır; hardcoded Tailwind renkleri yoktur.
- **SC-007**: `aria-live="polite"` container'ı mevcuttur; screen reader erişilebilirliği sağlanmıştır.
- **SC-008**: `npx tsc --noEmit` sıfır hata, `npm run lint` sıfır uyarı, `npm run build` başarılı.
- **SC-009**: `npm test` tüm mevcut testler geçer; regression yoktur.
- **SC-010**: E2E: "Add to Cart" → toast görünür → 3s sonra kaybolur (Playwright ile doğrulanabilir).

---

## Assumptions

- Üçüncü taraf toast kütüphanesi (react-hot-toast, sonner, react-toastify) kullanılmaz; React Context + Tailwind ile sıfırdan yazılır. Bundle size minimal tutulur.
- Toast animasyonu için Tailwind CSS `transition` ve `opacity` class'ları kullanılır; framer-motion veya başka animasyon kütüphanesi eklenmez.
- Toast'lar sayfa yenilendiğinde persist edilmez; sadece aktif session için geçerlidir.
- Server Component'ler toast'u doğrudan tetikleyemez — sadece Client Component'ler `useToast()` kullanabilir. Bu mevcut mimari kısıtlamasıyla uyumludur (tüm form bileşenleri zaten `"use client"`).
- `CategoryForm.tsx` admin ürün/kategori yönetimi için ayrı bir spec'te ele alınacak; bu spec kapsamı dışında bırakılır.
- `window.confirm()` diyalogu `CancelOrderButton`'da korunur; native browser dialog'u yerini almaz.
- 007-design-system spec'inin tüm renk token'ları mevcut olduğu varsayılır (`tailwind.config.ts`'te tanımlı).
