# Data Model: Professional Navbar

**Phase**: 1 | **Branch**: `004-navbar` | **Date**: 2026-04-07

## Schema Changes

**Hiçbir Prisma migration gerekmez.** Mevcut tablo ve kolonlar yeterlidir:
- `Product`: `id`, `name`, `price`, `imageUrl`, `deletedAt` — arama için kullanılır
- `Category`: `id`, `name`, `slug` + `_count.products` — arama + dropdown için kullanılır
- `Cart` + `CartItem`: `quantity` toplamı → badge count için kullanılır
- `User`: `email`, `role` — navbar profil display için kullanılır

---

## Read DTOs (Response Types)

### SearchProductDTO

```typescript
// src/services/search.service.ts
interface SearchProductDTO {
  id: string;
  name: string;
  price: string;    // toFixed(2)
  imageUrl: string;
}
```

### SearchCategoryDTO

```typescript
interface SearchCategoryDTO {
  id: string;
  name: string;
  slug: string;
  productCount: number;
}
```

### SearchResultDTO

```typescript
export interface SearchResultDTO {
  products: SearchProductDTO[];
  categories: SearchCategoryDTO[];
}
```

*Kullanım*: `GET /api/search?q=...` yanıtı

---

## Context / State Types

### CartContextValue

```typescript
// src/context/CartContext.tsx
export interface CartContextValue {
  count: number;
  incrementCount: (by?: number) => void;
  decrementCount: (by?: number) => void;
  setCount: (n: number) => void;
}
```

*Kullanım*: `CartIcon` badge sayısını okur; `AddToCartButton` başarılı ekleme sonrası
`incrementCount(quantity)` çağırır.

---

## Component Prop Types

### NavbarClientProps

```typescript
interface NavbarClientProps {
  user: { id: string; email: string; role: "CUSTOMER" | "ADMIN" } | null;
}
```

### ProfileMenuProps

```typescript
interface ProfileMenuProps {
  user: { email: string; role: "CUSTOMER" | "ADMIN" };
}
```

### SearchSuggestion (internal)

```typescript
type SuggestionItem =
  | { kind: "product"; id: string; name: string; price: string; imageUrl: string }
  | { kind: "category"; id: string; name: string; slug: string; productCount: number };
```

*Kullanım*: `SearchBar` içinde flat list olarak render edilir; `kind` discriminator ile
ürün / kategori farklı şablonlarla gösterilir.

---

## Hooks

### useDebounce

```typescript
// src/hooks/useDebounce.ts
export function useDebounce<T>(value: T, delay: number): T
```

### useOutsideClick

```typescript
// src/hooks/useOutsideClick.ts
export function useOutsideClick<T extends HTMLElement>(
  ref: RefObject<T | null>,
  handler: () => void
): void
```

---

## Middleware Güncellemesi

`/profile` ve `/settings` route'ları auth-required olarak middleware'e eklenir:

```typescript
// src/middleware.ts — mevcut pattern'e uygun
const PROTECTED_PATHS = ["/cart", "/orders", "/checkout", "/profile", "/settings"];
```

---

## Veri Akışı Özeti

```
layout.tsx (Server)
  └── CartProvider (Client, count state)
        └── Navbar.tsx (Server, session → user)
              └── NavbarClient.tsx (Client)
                    ├── SearchBar.tsx   → GET /api/search?q=...
                    ├── CategoriesMenu  → GET /api/admin/categories
                    ├── CartIcon        → useCart().count
                    ├── ProfileMenu     → user prop
                    └── MobileDrawer    → tüm yukarıdakilerin mobil versiyonu

AddToCartButton (herhangi bir sayfada)
  └── useCart().incrementCount(qty)  ← başarılı POST /api/cart/items sonrası
```
