# Data Model: Design System — Profesyonel Görsel Kimlik

**Phase 1 Output** | Spec: [spec.md](spec.md) | Research: [research.md](research.md)

*Not: Bu spec saf UI değişikliği. "Data model" burada bileşen prop interface'leri ve Tailwind config yapısını tanımlar; Prisma/DB değişikliği yoktur.*

---

## 1. Tailwind Config — Color Token Yapısı

**Dosya**: `tailwind.config.ts`

```typescript
theme: {
  extend: {
    colors: {
      brand: {
        50:  "#eef2ff",
        100: "#e0e7ff",
        200: "#c7d2fe",
        300: "#a5b4fc",
        400: "#818cf8",
        500: "#6366f1",
        600: "#4f46e5",   // ← primary action (eski: blue-600)
        700: "#4338ca",   // ← hover state (eski: blue-700)
        800: "#3730a3",
        900: "#312e81",
        950: "#1e1b4b",
      },
      success: {
        50:  "#ecfdf5",
        100: "#d1fae5",
        200: "#a7f3d0",
        500: "#10b981",
        600: "#059669",
        700: "#047857",
      },
      warning: {
        50:  "#fffbeb",
        100: "#fef3c7",
        200: "#fde68a",
        500: "#f59e0b",
        600: "#d97706",
        700: "#b45309",
      },
      error: {
        50:  "#fff1f2",
        100: "#ffe4e6",
        200: "#fecdd3",
        500: "#f43f5e",
        600: "#e11d48",   // ← error action (eski: red-600)
        700: "#be123c",
      },
      neutral: {
        50:  "#f8fafc",
        100: "#f1f5f9",
        200: "#e2e8f0",
        300: "#cbd5e1",   // ← border default (eski: gray-300)
        400: "#94a3b8",
        500: "#64748b",
        600: "#475569",
        700: "#334155",   // ← text muted (eski: gray-700)
        800: "#1e293b",
        900: "#0f172a",
      },
    },
    fontFamily: {
      sans: ["var(--font-inter)", "system-ui", "sans-serif"],
    },
  },
},
```

---

## 2. Bileşen Interface'leri

### 2.1 Button — Güncellenmiş Interface

```typescript
// src/components/ui/Button.tsx
interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "secondary" | "danger" | "outline" | "ghost"; // ghost/outline YENİ
  size?: "sm" | "md" | "lg";                                           // YENİ prop
  isLoading?: boolean;
}
```

**Variant → CSS Sınıfı Mapping**:

| Variant | Background | Text | Border | Hover | Focus Ring |
|---|---|---|---|---|---|
| `primary` | `bg-brand-600` | `text-white` | — | `hover:bg-brand-700` | `focus:ring-brand-500` |
| `secondary` | `bg-white` | `text-neutral-700` | `border-neutral-300` | `hover:bg-neutral-50` | `focus:ring-brand-500` |
| `danger` | `bg-error-600` | `text-white` | — | `hover:bg-error-700` | `focus:ring-error-500` |
| `outline` | `bg-transparent` | `text-brand-600` | `border-brand-600` | `hover:bg-brand-50` | `focus:ring-brand-500` |
| `ghost` | `bg-transparent` | `text-brand-600` | — | `hover:bg-brand-50` | `focus:ring-brand-500` |

**Size → CSS Sınıfı Mapping**:

| Size | Padding | Font Size |
|---|---|---|
| `sm` | `px-3 py-1.5` | `text-xs` |
| `md` (default) | `px-4 py-2` | `text-sm` |
| `lg` | `px-6 py-3` | `text-base` |

---

### 2.2 Input — Güncellenmiş Interface

Interface değişmez (additive), sadece Tailwind class'ları güncellenir:

```typescript
// Mevcut interface korunur
interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: string;
}
```

**State → CSS Sınıfı Mapping**:

| State | Border | Focus Ring |
|---|---|---|
| Default | `border-neutral-300` | `focus:ring-brand-500` |
| Error | `border-error-500` | `focus:ring-error-500` |

---

### 2.3 Label — YENİ Bileşen

```typescript
// src/components/ui/Label.tsx
interface LabelProps {
  htmlFor: string;
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}
```

**Render Çıktısı**:
```html
<label for="email" class="block text-sm font-medium text-neutral-700">
  Email Address
  <!-- required=true ise: -->
  <span class="text-error-500 ml-0.5" aria-hidden="true">*</span>
</label>
```

---

### 2.4 Badge — Güncellenmiş Interface

```typescript
// src/components/ui/Badge.tsx
interface BadgeProps {
  label: string;
  variant: "success" | "error" | "neutral" | "warning"; // warning YENİ
}
```

**Variant → CSS Sınıfı Mapping**:

| Variant | Background | Text | Açıklama |
|---|---|---|---|
| `success` | `bg-success-100` | `text-success-700` | In stock, delivered |
| `error` | `bg-error-100` | `text-error-700` | Out of stock, cancelled |
| `neutral` | `bg-neutral-100` | `text-neutral-700` | Default, placed |
| `warning` | `bg-warning-100` | `text-warning-700` | Low stock, shipped |

---

### 2.5 StockBadge — 3-Tier Logic

```typescript
// src/components/product/StockBadge.tsx
interface StockBadgeProps {
  stock: number; // interface değişmez
}
```

**Stock Eşiği → Badge Variant Mapping**:

```typescript
function getStockVariant(stock: number): { variant: BadgeProps["variant"]; label: string } {
  if (stock === 0)  return { variant: "error",   label: "Out of Stock" };
  if (stock <= 10)  return { variant: "warning",  label: "Low Stock" };
  return              { variant: "success",  label: "In Stock" };
}
```

---

### 2.6 AdminOrderTable — Order Status Badge Mapping

Order status → Badge inline class mapping (Badge'e `brand` variant eklenmez):

| Status | Badge Variant | Görsel |
|---|---|---|
| `PLACED` | `neutral` | Gri |
| `SHIPPED` | Inline: `bg-brand-100 text-brand-700` | Mor/Indigo |
| `DELIVERED` | `success` | Yeşil |
| `CANCELLED` | `error` | Kırmızı |

*Not: SHIPPED için inline class kullanılır çünkü `brand` bir durum rengi değil, primary action rengidir. Badge interface'i genişletilmez.*

---

## 3. Typography Scale — globals.css

```css
/* src/app/globals.css eklentileri */
@layer base {
  body {
    @apply font-sans text-neutral-900 leading-relaxed antialiased;
  }
  h1 { @apply text-3xl font-bold tracking-tight; }
  h2 { @apply text-2xl font-semibold tracking-tight; }
  h3 { @apply text-xl font-semibold; }
  h4 { @apply text-lg font-medium; }
  p  { @apply text-neutral-700 leading-relaxed; }
  a  { @apply text-brand-600 hover:text-brand-700; }
}
```

---

## 4. Değişmeyen Şeyler

| Katman | Durum |
|---|---|
| Prisma schema | Değişmez |
| DB migration | Yok |
| API routes | Değişmez |
| Service layer | Değişmez |
| TypeScript interfaces (non-UI) | Değişmez |
| iron-session | Değişmez |
| Mevcut 45 unit test | Etkilenmez |
