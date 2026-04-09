# Quickstart: Toast / Notification System

**Feature**: 008-toast-notifications
**Date**: 2026-04-09

---

## Geliştirme Ortamı

### Önkoşullar

- Node.js 20.x LTS
- 007-design-system tamamlanmış (tailwind.config.ts'te token'lar mevcut)
- `npm install` çalıştırılmış

### Dev Sunucusu

```bash
npm run dev
# http://localhost:3000 üzerinden erişilebilir
```

---

## Uygulama Sırası

### 1. ToastContext (temel)

```bash
# Oluşturulacak dosya:
src/context/ToastContext.tsx
```

```typescript
"use client";

import { createContext, useCallback, useContext, useReducer, ReactNode } from "react";

type ToastVariant = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: string;
  message: string;
  variant: ToastVariant;
  duration: number;
}

interface ShowToastOptions {
  message: string;
  variant: ToastVariant;
  duration?: number;
}

interface ToastContextValue {
  toasts: ToastItem[];
  showToast: (options: ShowToastOptions) => void;
  removeToast: (id: string) => void;
}

type ToastAction =
  | { type: "ADD_TOAST"; payload: ToastItem }
  | { type: "REMOVE_TOAST"; payload: { id: string } };

function toastReducer(state: ToastItem[], action: ToastAction): ToastItem[] {
  switch (action.type) {
    case "ADD_TOAST": {
      const next = [...state, action.payload];
      return next.length > 5 ? next.slice(1) : next;
    }
    case "REMOVE_TOAST":
      return state.filter((t) => t.id !== action.payload.id);
    default:
      return state;
  }
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, dispatch] = useReducer(toastReducer, []);

  const showToast = useCallback(({ message, variant, duration = 3000 }: ShowToastOptions) => {
    const id = crypto.randomUUID();
    dispatch({ type: "ADD_TOAST", payload: { id, message, variant, duration } });
  }, []);

  const removeToast = useCallback((id: string) => {
    dispatch({ type: "REMOVE_TOAST", payload: { id } });
  }, []);

  return (
    <ToastContext.Provider value={{ toasts, showToast, removeToast }}>
      {children}
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within ToastProvider");
  return ctx;
}
```

### 2. Toast Bileşeni

```bash
# Oluşturulacak dosya:
src/components/ui/Toast.tsx
```

```typescript
"use client";

import { useEffect } from "react";

type ToastVariant = "success" | "error" | "warning" | "info";

const variantClasses: Record<ToastVariant, string> = {
  success: "bg-success-100 text-success-700 border-success-200",
  error:   "bg-error-100 text-error-700 border-error-200",
  warning: "bg-warning-100 text-warning-700 border-warning-200",
  info:    "bg-brand-100 text-brand-700 border-brand-200",
};

interface ToastProps {
  id: string;
  message: string;
  variant: ToastVariant;
  duration: number;
  onClose: (id: string) => void;
}

export function Toast({ id, message, variant, duration, onClose }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(() => onClose(id), duration);
    return () => clearTimeout(timer);
  }, [id, duration, onClose]);

  return (
    <div
      role="alert"
      className={`flex items-center justify-between gap-3 rounded-lg border px-4 py-3 shadow-md
        text-sm font-medium min-w-[280px] max-w-sm
        motion-reduce:transition-none transition-all duration-300
        ${variantClasses[variant]}`}
    >
      <span>{message}</span>
      <button
        onClick={() => onClose(id)}
        aria-label="Close notification"
        className="shrink-0 opacity-60 hover:opacity-100 transition-opacity"
      >
        ✕
      </button>
    </div>
  );
}
```

### 3. ToastContainer

```bash
# Oluşturulacak dosya:
src/components/ui/ToastContainer.tsx
```

```typescript
"use client";

import { Toast } from "./Toast";

interface ToastItem {
  id: string;
  message: string;
  variant: "success" | "error" | "warning" | "info";
  duration: number;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onClose: (id: string) => void;
}

export function ToastContainer({ toasts, onClose }: ToastContainerProps) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-[9999] flex flex-col gap-2"
    >
      {toasts.map((toast) => (
        <Toast key={toast.id} {...toast} onClose={onClose} />
      ))}
    </div>
  );
}
```

### 4. Layout Entegrasyonu

`src/app/layout.tsx`'e eklenecekler:

```typescript
import { ToastProvider } from "@/context/ToastContext";
import { ToastContainer } from "@/components/ui/ToastContainer";

// ToastProvider içine wrap, ToastContainer layout içine:
// <ToastProvider>
//   {children}
//   <ToastContainerWrapper />   ← useToast kullanmak için ayrı component
// </ToastProvider>
```

**Not**: `ToastContainer`, `useToast()` hook'una ihtiyaç duyduğundan `ToastProvider` içinde olmalı. Bunun için küçük bir `ToastContainerWrapper` Client Component gerekir.

### 5. Bileşen Entegrasyonları

Her bileşende:

```typescript
const { showToast } = useToast();

// Başarıda:
showToast({ message: "Added to cart!", variant: "success" });

// Hata durumunda:
showToast({ message: "Failed to add to cart.", variant: "error" });
```

Ve o bileşenden `success` / `added` / `error` state'leri ile inline JSX mesajları kaldırılır.

---

## Test Komutu

```bash
npm test                          # Jest unit testleri
npx tsc --noEmit                  # TypeScript kontrol
npm run lint                      # ESLint kontrol
npm run build                     # Build kontrol
```

---

## Yaygın Sorunlar

| Sorun | Çözüm |
|-------|-------|
| `useToast must be used within ToastProvider` | `ToastProvider`'ı `layout.tsx`'e ekle |
| Toast görünmüyor | `z-[9999]` class'ını kontrol et; modal z-index'i üstüne geçiyor olabilir |
| Timer temizlenmiyor | Toast bileşeninde `useEffect` cleanup'ı `clearTimeout(timer)` içermeli |
| `crypto.randomUUID is not defined` | Next.js 15 edge runtime'da çalışıyor olabilir; `@/lib/uuid` fallback ekle |
