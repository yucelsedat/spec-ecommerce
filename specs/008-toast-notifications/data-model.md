# Data Model: Toast / Notification System

**Feature**: 008-toast-notifications
**Date**: 2026-04-09

---

## Entities

### ToastItem (in-memory, no persistence)

```typescript
interface ToastItem {
  id: string;           // crypto.randomUUID() — benzersiz kimlik
  message: string;      // Gösterilecek mesaj metni
  variant: ToastVariant; // Renk ve ikon tipi
  duration: number;     // Otomatik kapanma süresi (ms), default: 3000
}

type ToastVariant = "success" | "error" | "warning" | "info";
```

**Validation Rules**:
- `message`: boş olamaz; max 200 karakter (UI overflow önlemi)
- `variant`: 4 sabit değerden biri
- `duration`: min 1000ms, max 10000ms; default 3000ms
- Aynı anda maksimum 5 `ToastItem`; 6. gelince ilk eleman kaldırılır

---

### ToastState (useReducer state)

```typescript
interface ToastState {
  toasts: ToastItem[];
}

type ToastAction =
  | { type: "ADD_TOAST"; payload: ToastItem }
  | { type: "REMOVE_TOAST"; payload: { id: string } };
```

**State Transitions**:

```text
Initial: { toasts: [] }

ADD_TOAST:
  If toasts.length >= 5 → drop toasts[0], append new toast
  Else → append new toast

REMOVE_TOAST:
  Filter out toast with matching id
```

---

### ToastContextValue (Context API shape)

```typescript
interface ToastContextValue {
  showToast: (options: ShowToastOptions) => void;
}

interface ShowToastOptions {
  message: string;
  variant: ToastVariant;
  duration?: number; // optional, default 3000ms
}
```

---

## Component Contracts

### Toast.tsx

```typescript
interface ToastProps {
  id: string;
  message: string;
  variant: ToastVariant;
  duration: number;
  onClose: (id: string) => void;
}
```

**Behavior**:
- `useEffect` ile `duration` ms sonra `onClose(id)` çağrılır
- Component unmount'ta `clearTimeout` (cleanup)
- X butonuna tıklandığında anında `onClose(id)` çağrılır

**Variant → Tailwind Mapping**:

| Variant | Background | Text | Border |
|---------|-----------|------|--------|
| `success` | `bg-success-100` | `text-success-700` | `border-success-200` |
| `error` | `bg-error-100` | `text-error-700` | `border-error-200` |
| `warning` | `bg-warning-100` | `text-warning-700` | `border-warning-200` |
| `info` | `bg-brand-100` | `text-brand-700` | `border-brand-200` |

---

### ToastContainer.tsx

```typescript
interface ToastContainerProps {
  toasts: ToastItem[];
  onClose: (id: string) => void;
}
```

**Layout**: `fixed bottom-4 right-4 z-[9999] flex flex-col gap-2`
**Accessibility**: `role="status"` `aria-live="polite"` `aria-atomic="false"`

---

### ToastContext.tsx

```typescript
// Export edilenler:
export function ToastProvider({ children }: { children: ReactNode }): JSX.Element
export function useToast(): ToastContextValue
// useToast ToastProvider dışında çağrılırsa:
// throw new Error("useToast must be used within ToastProvider")
```

---

## Integration Points

| Bileşen | Mevcut Pattern | Yeni Pattern |
|---------|---------------|-------------|
| `AddToCartButton.tsx` | `setAdded(true); setTimeout(() => setAdded(false), 2000)` + `setError(...)` inline | `showToast({ message: "Added to cart!", variant: "success" })` / error |
| `ProfileForm.tsx` | `setSuccess(true); setTimeout(() => setSuccess(false), 3000)` + `setError(...)` | `showToast(...)` |
| `PasswordForm.tsx` | inline `success` / `error` state | `showToast(...)` |
| `CancelOrderButton.tsx` | `setError(...)` inline `text-red-600` | `showToast(...)` |
| `OrderStatusForm.tsx` | inline error state | `showToast(...)` |
| `AdminUserTable.tsx` | inline `"Failed"` text | `showToast(...)` |

---

## No Database Changes

Bu spec veritabanı şemasını değiştirmez. Prisma migration gerekmez.
