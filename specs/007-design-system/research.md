# Research: Design System — Profesyonel Görsel Kimlik

**Phase 0 Output** | Spec: [spec.md](spec.md) | Plan: [plan.md](plan.md)

---

## R-001: Color Palette — Brand Token Seçimi

**Decision**: Indigo-tabanlı `brand` paleti, `tailwindcss/colors`'dan alınan sabit hex değerleriyle tanımlanır.

| Token Ailesi | Tailwind Karşılığı | Kullanım |
|---|---|---|
| `brand` | Indigo (`#4F46E5` = brand-600) | Primary buttons, links, focus ring |
| `success` | Emerald (`#059669` = success-600) | Stock in, delivered badge |
| `warning` | Amber (`#D97706` = warning-600) | Low stock, pending badge |
| `error` | Rose (`#E11D48` = error-600) | Out of stock, cancelled, form error |
| `neutral` | Slate | Text, borders, backgrounds |

**Rationale**: Indigo, e-ticaret uygulamalarında güven + profesyonellik çağrışımı yapar (Stripe, Linear kullanır). Emerald/Amber/Rose üçlüsü, renk körü kullanıcılar için de yeterli contrast ratio sağlar (WCAG AA). Tailwind'in hazır palette'i kullanıldığı için hex değerleri test edilmiş.

**Alternatives Considered**:
- Violet: çok "startup" hissiyatı, e-ticaret için biraz naif
- Blue: `blue-600` zaten mevcut hardcoded değer — token'a geçiş semantik değişiklik içermeli, aynı renk confusion yaratır
- Custom hex: Tailwind purging ile uyumsuz, JIT mode'da arbitrary değerler `bg-[#4F46E5]` syntax gerektirir — kaçınıldı

---

## R-002: Font Entegrasyonu — next/font/google Pattern

**Decision**: `Inter` fontu `src/app/layout.tsx`'e `next/font/google` ile entegre edilir. CSS variable (`--font-inter`) `tailwind.config.ts`'e eklenir, `body`'ye `font-sans` ile uygulanır.

```typescript
// src/app/layout.tsx
import { Inter } from "next/font/google";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });

// tailwind.config.ts
fontFamily: { sans: ["var(--font-inter)", ...defaultTheme.fontFamily.sans] }
```

**Rationale**: 
- `next/font/google` build-time'da font'u indirir ve self-host eder → Google'a request gitmez → GDPR uyumlu
- CSS variable pattern Tailwind ile clean entegrasyon sağlar
- `subsets: ["latin"]` ile sadece gerekli karakter seti yüklenir → bundle küçük kalır
- `display: "swap"` default'tur → FOUT yerine FOIT yaşanmaz; CLS = 0 garantisi

**Alternatives Considered**:
- `<link>` tag ile Google Fonts CDN: CLS riski, Google'a request, GDPR sorunu
- Local font file: manueel subset & format yönetimi gerekir, `next/font` bunu otomatik yapar

---

## R-003: Tailwind Color Token Yapısı — Scale Derinliği

**Decision**: Her renk ailesi için 50–950 arası 11 adım scale tanımlanır. `tailwindcss/colors` export'undan import edilir.

```typescript
import colors from "tailwindcss/colors";

brand: {
  50: "#eef2ff",   // indigo-50
  100: "#e0e7ff",  // indigo-100
  200: "#c7d2fe",  // indigo-200
  300: "#a5b4fc",  // indigo-300
  400: "#818cf8",  // indigo-400
  500: "#6366f1",  // indigo-500
  600: "#4f46e5",  // indigo-600 ← primary action
  700: "#4338ca",  // indigo-700 ← hover state
  800: "#3730a3",  // indigo-800
  900: "#312e81",  // indigo-900
  950: "#1e1b4b",  // indigo-950
}
```

**Rationale**: 11 adım scale, `hover`, `focus`, `active`, `disabled`, `background` kombinasyonları için yeterli çeşit sağlar. `tailwindcss/colors` import'u yerine hex değerleri hardcode edilir — bu sayede `tailwindcss/colors` paketi production'da tree-shake edilir.

**Alternatives Considered**:
- CSS custom properties (`:root { --brand-600: ... }`): Dark mode için iyi ama bu spec scope dışı; şimdi yapılmaz
- Sadece 5 shade (100/300/500/700/900): Badge için 100/700 pair, button için 600/700 yeterli görünse de future-proof değil

---

## R-004: Button Variant Sınıfları — Tailwind CVA Alternatifi

**Decision**: `cva` (class-variance-authority) paketi eklenmez. Mevcut nesne-map pattern (`const variants = {...}`) genişletilir; `size` için ikinci bir map eklenir.

```typescript
const variants = {
  primary: "bg-brand-600 text-white hover:bg-brand-700 focus:ring-brand-500",
  secondary: "bg-white text-neutral-700 border border-neutral-300 hover:bg-neutral-50 focus:ring-brand-500",
  danger: "bg-error-600 text-white hover:bg-error-700 focus:ring-error-500",
  outline: "bg-transparent border border-brand-600 text-brand-600 hover:bg-brand-50 focus:ring-brand-500",
  ghost: "bg-transparent text-brand-600 hover:bg-brand-50 focus:ring-brand-500",
};

const sizes = {
  sm: "px-3 py-1.5 text-xs",
  md: "px-4 py-2 text-sm",
  lg: "px-6 py-3 text-base",
};
```

**Rationale**: `cva` yeni dependency ekler — tek dosya değişikliği için overkill. Mevcut pattern TypeScript ile zaten type-safe. Basit map, yeni variant eklemeyi kolaylaştırır.

**Alternatives Considered**:
- `clsx` + `cva`: İyi pattern ama bu spec'in scope'unu aşar; 2+ yeni paket
- Template literal union: `variant === "ghost" ? "..." : "..."` zincirleme okunaksız olur

---

## R-005: StockBadge 3-Tier Eşik Değerleri

**Decision**: `stock > 10` → success, `stock >= 1 && stock <= 10` → warning (`"Low Stock"` label), `stock === 0` → error (`"Out of Stock"` label).

**Rationale**: Spec'te belirtilen eşik değerler (`>10 / 1–10 / 0`) e-ticaret standartlarıyla uyumlu. "Low Stock" metni kullanıcıyı satın almaya teşvik eder (urgency). Badge label da bileşen içinde tanımlanır — parent'a logic bırakılmaz.

**Alternatives Considered**:
- `stock < 5` eşiği (mevcut LowStockAlert'te kullanılan): Spec açıkça `1-10` dediği için spec'e uyulur
- Eşik değerlerini prop olarak almak: Over-engineering; tek kullanım yeri StockBadge

---

## R-006: AdminOrderTable Sipariş Durum Mapping

**Decision**: PLACED → `neutral`, SHIPPED → `brand`, DELIVERED → `success`, CANCELLED → `error`.

**Rationale**: 
- PLACED: henüz işlem yok → nötr gri
- SHIPPED: aktif → brand indigo (dikkat çekici ama alarm vermeyen)
- DELIVERED: tamamlandı → success yeşil (olumlu sonuç)
- CANCELLED → error kırmızı (olumsuz durum)

`brand` variant Badge'e eklenmeyecek — AdminOrderTable inline class kullanacak: `bg-brand-100 text-brand-700`. Bu, Badge interface'ini sade tutar; `brand` bir "status" rengi değil primary action rengi olduğundan Badge variant olarak sunulmaz.

**Alternatives Considered**:
- SHIPPED için `warning`: Sarı "uyarı" çağrışımı var, SHIPPED pozitif bir durum
- Badge'e `brand` variant eklemek: Badge 4. renk ailesi olur; spec "warning variant ekle" diyor, brand değil

---

## R-007: Label Bileşeni — Accessibility Gereksinimleri

**Decision**: `Label` bileşeni `htmlFor` prop'u alır, `<label>` elementi render eder. `required` prop opsiyonel, kırmızı yıldız gösterir. Interface basit tutulur.

```typescript
interface LabelProps {
  htmlFor: string;
  children: React.ReactNode;
  required?: boolean;
  className?: string;
}
```

**Rationale**: `htmlFor` ile input'a bağlanan label, screen reader kullanıcıları için zorunlu. `required` göstergesi görsel olarak asterisk (`*`) ile belirtilir — bu UX standardıdır. `className` pass-through esneklik sağlar.

**Alternatives Considered**:
- Radix UI Label: Dependency ekler; tek ihtiyaç `<label>` elementi + styling
- `label` elementini doğrudan form'da kullanmak: Reusability olmaz, stil tutarsızlığı riski artar
