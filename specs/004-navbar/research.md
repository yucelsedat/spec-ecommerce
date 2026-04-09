# Research: Professional Navbar

**Phase**: 0 | **Branch**: `004-navbar` | **Date**: 2026-04-07

## Resolved Decisions

### 1. Navbar Mimarisi — Server + Client Boundary

**Decision**: `Navbar.tsx` bir Server Component olur; `getIronSession` ile session'ı okur ve
`user` prop'unu `NavbarClient.tsx`'e iletir. Tüm interactive state (`useState`, event handler)
`NavbarClient.tsx` ve alt bileşenlerinde yaşar.

```tsx
// Navbar.tsx (Server)
export async function Navbar() {
  const session = await getIronSession<AppSession>(await cookies(), sessionOptions);
  return <NavbarClient user={session.user ?? null} />;
}

// layout.tsx
<CartProvider>
  <Navbar />
  <main>{children}</main>
</CartProvider>
```

**Rationale**: Server Component session okuyarak SSR'da doğru kullanıcı durumunu render eder —
CLS (Cumulative Layout Shift) önlenir. Client boundary yalnızca gerekli kısımda tutulur.

**Alternatives considered**: Tüm Navbar client-side → `useEffect` ile session fetch →
hydration flash; `layout.tsx`'e session prop drilling → route grup karmaşıklığı.

---

### 2. Cart Count — CartContext + Optimistic Update

**Decision**: `CartProvider` (`src/context/CartContext.tsx`) mount'ta `GET /api/cart` ile
cart count'u yükler. `useCart()` hook'u `{ count, incrementCount, decrementCount, setCount }`
döndürür. `AddToCartButton` başarılı API çağrısından sonra `incrementCount(quantity)` çağırır.
`CartIcon` `useCart().count` değerini gösterir.

```tsx
interface CartContextValue {
  count: number;
  incrementCount: (by?: number) => void;
  setCount: (n: number) => void;
}
```

**Rationale**: Global state olmadan badge güncelleme için her component'in `GET /api/cart`
çağırması gerekir — gereksiz istek. Context tek fetch + optimistic update sağlar.

**Alternatives considered**: SWR/React Query → harici bağımlılık, spec bunu dışladı.
`localStorage` → SSR ile senkronize edilmesi zor.

---

### 3. CartProvider — Guest Handling

**Decision**: `CartProvider` `user` prop'u almaz; mount'ta `GET /api/cart` çağırır.
401 döndüğünde (guest) `count = 0` kalır, hata yutulur. Giriş yapıldığında `router.refresh()`
ile Navbar re-render olur ve Provider yeniden mount edilir (count güncellenir).

**Rationale**: `CartProvider` user prop bağımlılığı olmadan basit tutulur. 401 beklenen bir
durum — hata state'i gereksizdir.

---

### 4. Search Debounce — setTimeout ile useDebounce Hook

**Decision**: `src/hooks/useDebounce.ts` generic hook oluşturulur. `SearchBar` içinde
`useDebounce(query, 300)` ile debounced değer üretilir; bu değer değiştiğinde `useEffect`
ile `GET /api/search?q=...` çağrılır.

```ts
export function useDebounce<T>(value: T, delay: number): T {
  const [debouncedValue, setDebouncedValue] = useState<T>(value);
  useEffect(() => {
    const handler = setTimeout(() => setDebouncedValue(value), delay);
    return () => clearTimeout(handler);
  }, [value, delay]);
  return debouncedValue;
}
```

**Rationale**: Bağımsız, test edilebilir hook. İlerideki bileşenler de kullanabilir.

---

### 5. Search API — Prisma `contains` ile Case-Insensitive

**Decision**: SQLite `mode: "insensitive"` desteklemez; `contains` SQLite'da zaten
case-insensitive çalışır. `search.service.ts`:

```ts
export async function search(q: string, limit = 5): Promise<SearchResultDTO> {
  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where: { deletedAt: null, name: { contains: q } },
      select: { id: true, name: true, price: true, imageUrl: true },
      take: limit,
    }),
    prisma.category.findMany({
      where: { name: { contains: q } },
      select: { id: true, name: true, slug: true, _count: { select: { products: true } } },
      take: 3,
    }),
  ]);
  return { products: ..., categories: ... };
}
```

**Rationale**: İki paralel sorgu, tek round-trip (Promise.all). Limit parametresi spec
gereksinimi FR-002'yi karşılar.

---

### 6. Keyboard Navigation — SearchBar

**Decision**: `activeSuggestionIndex` state ile yönetilir. `ArrowDown` → index+1,
`ArrowUp` → index-1 (0'ın altına inmez), `Enter` → aktif öğeye navigate, `Escape` → dropdown
kapat + input blur.

Sonuç sayısı: `products.length + categories.length`. Flat index hesabı:
- 0..products.length-1 → ürünler
- products.length..total-1 → kategoriler

**Rationale**: Harici kütüphane gerekmez. Linear index mapping yeterli; nested gruplandırma
gereksiz karmaşıklık yaratır.

---

### 7. `useOutsideClick` Hook

**Decision**: `src/hooks/useOutsideClick.ts` — `ref` ve `handler` alır, `mousedown` event
listener ile dışarı tıklamayı algılar. `CategoriesMenu`, `ProfileMenu`, `SearchBar` bu hook'u
kullanır.

```ts
export function useOutsideClick<T extends HTMLElement>(
  ref: RefObject<T>,
  handler: () => void
): void {
  useEffect(() => {
    const listener = (e: MouseEvent) => {
      if (!ref.current || ref.current.contains(e.target as Node)) return;
      handler();
    };
    document.addEventListener("mousedown", listener);
    return () => document.removeEventListener("mousedown", listener);
  }, [ref, handler]);
}
```

**Rationale**: Tek reusable hook, 3 bileşen tekrar kullanır. `mousedown` (click yerine)
kullanımı, input blur race condition'ını önler.

---

### 8. CategoriesMenu Data Fetching

**Decision**: `CategoriesMenu` ilk render'da `GET /api/admin/categories` fetch eder
(`useEffect` + `useState`). Sonuç state'te cache'lenir (component unmount olana kadar).
Hover her seferinde re-fetch yapmaz.

**Rationale**: Kategoriler sık değişmez; session-start'ta bir kez fetch yeterlidir.
`/api/admin/categories` GET endpoint'i session kontrolü yapmıyor — public olarak kullanılabilir.

**Alternatives considered**: SSR ile `Navbar.tsx`'te fetch edip prop olarak iletmek →
kategoriler değiştiğinde layout re-render gerekir; müşteri için gereksiz.

---

### 9. MobileDrawer — Body Scroll Lock

**Decision**: Drawer açıkken `document.body.style.overflow = "hidden"` set edilir,
kapanınca `""` (default) reset edilir. `useEffect` cleanup ile güvence altına alınır.

```ts
useEffect(() => {
  if (isOpen) {
    document.body.style.overflow = "hidden";
    return () => { document.body.style.overflow = ""; };
  }
}, [isOpen]);
```

**Rationale**: CSS-only çözüm (harici lib yok). iOS Safari'de `position: fixed` gereken
durumlar v1 scope dışında.

---

### 10. `AuthNav.tsx` Kaldırma Stratejisi

**Decision**: `AuthNav.tsx` silinir; `layout.tsx`'deki import `Navbar` ile replace edilir.
`Navbar` tüm AuthNav işlevselliğini karşılar (sign in/register butonları → ProfileMenu guest view,
sign out → ProfileMenu'de).

**Rationale**: Spec FR-012 açıkça belirtmiş: "AuthNav replaced/deprecated". Dead code bırakmak
constitution'a aykırı.

---

### 11. `/profile`, `/settings` Stub Sayfalar

**Decision**: Her iki sayfa minimal Server Component olarak oluşturulur — başlık ve "Coming soon"
placeholder içerir. Middleware'e eklenir (auth required). Tam implementasyon sonraki spec.

**Rationale**: Navbar link'lerin 404 vermemesi için şart. Kapsam minimal tutulur.

---

## No NEEDS CLARIFICATION Remaining

Tüm belirsizlikler çözüldü. Phase 1 tasarıma geçilebilir.
