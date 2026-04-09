# Tasks: Toast / Notification System

**Input**: Design documents from `/specs/008-toast-notifications/`
**Prerequisites**: plan.md ✅, spec.md ✅, research.md ✅, data-model.md ✅, quickstart.md ✅

---

## Phase 1: Foundation — Core Toast Altyapısı

**Purpose**: `ToastContext`, `Toast` ve `ToastContainer` bileşenlerini oluştur. US2-6'nın tümü bu aşamaya bağlı.

**⚠️ CRITICAL**: Bu phase tamamlanmadan hiçbir entegrasyon çalışmaz.

- [ ] T001 [US2] `src/context/ToastContext.tsx` oluştur — `ToastProvider`, `useToast` hook, `useReducer` ile state yönetimi (ADD_TOAST / REMOVE_TOAST), max 5 toast limiti, `crypto.randomUUID()` ile ID üretimi
- [ ] T002 [P] [US1] `src/components/ui/Toast.tsx` oluştur — `variant` → Tailwind token mapping (`bg-success-100 text-success-700` vb.), `useEffect` timer + cleanup, X butonu, `role="alert"`, `motion-reduce:transition-none`
- [ ] T003 [P] [US1] `src/components/ui/ToastContainer.tsx` oluştur — `fixed bottom-4 right-4 z-[9999]`, `role="status"` `aria-live="polite"` `aria-atomic="false"`, toast listesini render et
- [ ] T004 [US2] `src/app/layout.tsx` güncelle — `ToastProvider` wrapper ekle; `ToastContainerWrapper` (Client Component) ile `ToastContainer`'ı Provider içine dahil et

**Checkpoint**: `npm run dev` → Layout hatası yok; `useToast` hook herhangi bir Client Component'ten çağrılabilir

---

## Phase 2: Unit Testler — Toast Logic

**Purpose**: Pure-logic testler; DOM render gerektirmiyor.

- [ ] T005 [P] [US1, US2] `tests/unit/toast/toast-logic.test.ts` oluştur — `toastReducer` ADD_TOAST / REMOVE_TOAST / max-5 senaryoları; variant mapping doğruluğu; duration default 3000ms
- [ ] T006 [P] [US2] `tests/unit/toast/useToast.test.ts` oluştur — `showToast` çağrısı ile toast eklenmesi; `removeToast` ile kaldırılması; ToastProvider dışı kullanımda hata fırlatma (`"useToast must be used within ToastProvider"`)

---

## Phase 3: User Story 3 — AddToCartButton Entegrasyonu (Priority: P1)

**Goal**: Sepete ekleme aksiyonundan sonra success/error toast göster; inline `added` state ve `setError` inline JSX kaldır.

**Independent Test**: `npm run dev` → Ürün kartında "Add to Cart" → Sağ altta yeşil toast → 3s sonra kaybolur

- [ ] T007 [US3] `src/components/product/AddToCartButton.tsx` güncelle:
  - `useToast()` hook'unu ekle
  - Başarıda: `showToast({ message: "Added to cart!", variant: "success" })`
  - Hata durumunda: `showToast({ message: error ?? "Failed to add to cart.", variant: "error" })`
  - `added` state'ini ve `setTimeout(() => setAdded(false), 2000)` satırını kaldır
  - `setAdded(true)` satırını kaldır; buton text'i `"Added to Cart ✓"` koşulunu kaldır
  - Inline `{error && <p ...>}` JSX bloğunu kaldır; `error` state sıfırla ama gösterme

**Checkpoint**: AddToCartButton toast gösteriyor; inline mesaj yok; `error` state temizleniyor ama ekranda görünmüyor

---

## Phase 4: User Story 4 — ProfileForm & PasswordForm (Priority: P1)

**Goal**: `setTimeout` + inline success/error state → toast; memory-safe kapanış

**Independent Test**: `/profile` → "Save Changes" → "Profile updated successfully!" toast; inline yeşil mesaj yok

- [ ] T008 [US4] `src/components/profile/ProfileForm.tsx` güncelle:
  - `useToast()` ekle
  - `success` state ve `setSuccess(true); setTimeout(() => setSuccess(false), 3000)` kaldır
  - Başarıda: `showToast({ message: "Profile updated successfully!", variant: "success" })`
  - Hata: `showToast({ message: data.error ?? "Failed to update profile.", variant: "error" })`
  - `{success && <p ...>}` ve `{error && <p ...>}` JSX bloklarını kaldır
  - `error` ve `success` state'lerini kaldır (ikisi de kullanılmayacak)

- [ ] T009 [P] [US4] `src/components/profile/PasswordForm.tsx` güncelle:
  - `useToast()` ekle
  - Mevcut inline success/error state → toast pattern (T008 ile aynı yaklaşım)
  - Başarıda: `"Password changed successfully!"`; hata: `"Current password is incorrect."` veya API hatası

**Checkpoint**: Profile sayfasında form kaydetme sonrası toast görünüyor; inline mesajlar yok

---

## Phase 5: User Story 6 — CancelOrderButton (Priority: P2)

**Goal**: Sipariş iptali sonucu toast ile bildir; inline error kaldır

**Independent Test**: `/orders` → "Cancel Order" → confirm → "Order cancelled successfully." toast

- [ ] T010 [US6] `src/components/order/CancelOrderButton.tsx` güncelle:
  - `useToast()` ekle
  - Başarıda: `showToast({ message: "Order cancelled successfully.", variant: "success" })`
  - Hata: `showToast({ message: "Failed to cancel order. Please try again.", variant: "error" })`
  - Inline `setError(...)` + `{error && <p ...>}` kaldır; `error` state kaldır

**Checkpoint**: Sipariş iptal toast çalışıyor; inline kırmızı hata metni yok

---

## Phase 6: User Story 5 — Admin Panel Entegrasyonları (Priority: P2)

**Goal**: Admin aksiyonları toast ile bildir; inline hata state'leri kaldır

**Independent Test**: Admin → Orders → Durum güncelle → "Order status updated!" toast; Users → Rol değiştir → "User role updated!" toast

- [ ] T011 [US5] `src/components/admin/OrderStatusForm.tsx` güncelle:
  - `useToast()` ekle
  - Başarıda: `"Order status updated!"`; hata: `"Failed to update order status."`
  - Inline error state ve JSX kaldır

- [ ] T012 [P] [US5] `src/components/admin/AdminUserTable.tsx` güncelle:
  - `useToast()` ekle
  - Başarıda: `"User role updated!"`; hata: `"Failed to update user role."`
  - Inline `"Failed"` text ve error state kaldır

**Checkpoint**: Admin panel aksiyonları toast gösteriyor; inline hata textleri yok

---

## Phase 7: Polish & Kalite Kontrol

**Purpose**: TypeScript, lint, build doğrulama; edge case'ler

- [ ] T013 [P] `npx tsc --noEmit` — sıfır TypeScript hatası
- [ ] T014 [P] `npm run lint` — sıfır ESLint uyarısı
- [ ] T015 [P] `npm run build` — başarılı production build
- [ ] T016 [P] `npm test` — tüm testler geçmeli (regression yok)
- [ ] T017 Edge case doğrula: 5+ toast aynı anda → 6. gelince ilk kaldırılıyor mu?
- [ ] T018 Edge case doğrula: `prefers-reduced-motion` → animasyon devre dışı; `motion-reduce:transition-none` Tailwind class'ı etkili mi?
- [ ] T019 Edge case doğrula: Toast z-index → Mobile drawer açıkken toast görünüyor mu?

---

## Dependencies & Execution Order

### Phase Bağımlılıkları

- **Phase 1 (Foundation)**: Bağımsız — hemen başlanabilir
- **Phase 2 (Tests)**: Phase 1 sonrası — `ToastContext` ve `toastReducer` mevcut olmalı
- **Phase 3-6 (Entegrasyonlar)**: Phase 1 + 4 tamamlanmalı (ToastProvider layout'ta aktif)
  - T007, T008, T009, T010, T011, T012 birbirinden bağımsız — paralel çalışabilir
- **Phase 7 (Polish)**: Tüm entegrasyonlar tamamlandıktan sonra

### Paralel Fırsatlar

```
Phase 1: T001 → T002 [P] T003 [P] → T004
Phase 2: T005 [P] T006 (Phase 1 sonrası)
Phase 3-6: T007 [P] T008 [P] T009 [P] T010 [P] T011 [P] T012 (hepsi paralel)
Phase 7: T013 [P] T014 [P] T015 [P] T016 [P] T017 T018 T019
```

---

## Notlar

- `[P]` = Farklı dosyalar, bağımlılık yok, paralel çalıştırılabilir
- Her entegrasyon bileşeninde: önce toast ekle → sonra inline state/JSX kaldır
- `useToast()` yalnızca `"use client"` bileşenlerinde kullanılabilir (tüm hedef bileşenler zaten client)
- `ToastProvider` → `ToastContainerWrapper` → `ToastContainer` sırası layout'ta korunmalı
