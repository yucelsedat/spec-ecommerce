# Feature Specification: Design System — Profesyonel Görsel Kimlik

**Feature Branch**: `007-design-system`
**Created**: 2026-04-09
**Status**: Draft
**Input**: 001–006 spec'lerinin tamamlanmasının ardından yapılan UI analizi; uygulamanın "template" görünümünden kurtarılarak tutarlı, profesyonel bir görsel kimliğe kavuşturulması. `tailwind.config.ts` boş, font sistem default, color token sistemi yok.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Tutarlı Tipografi: Font ve Hiyerarşi (Priority: P1)

Siteyi ilk kez ziyaret eden bir kullanıcı sayfaya girdiğinde okunaklı, profesyonel bir font görür. Başlıklar, alt başlıklar ve gövde metni arasında net bir görsel hiyerarşi vardır; kullanıcı hangi bilginin daha önemli olduğunu sezgisel olarak anlar.

**Why this priority**: Tipografi, tasarım sisteminin temelidir. Font yüklenmeden renk değişikliği yüzeysel kalır. Inter gibi bir professional sans-serif, sistem fontuna kıyasla çok daha güvenilir bir algı yaratır.

**Independent Test**: `npm run dev` → `http://localhost:3000` → DevTools Elements → `body` font-family'nin sistem fontu değil Inter olduğunu doğrula. `h1`, `h2`, `p` elementlerinin farklı `font-size` ve `font-weight` değerleri taşıdığını gör.

**Acceptance Scenarios**:

1. **Given** herhangi bir sayfa yüklendiğinde, **When** DOM incelenirse, **Then** `body` elementi `font-family: 'Inter', sans-serif` CSS değerine sahiptir; sistem fontu fallback olarak kalır.
2. **Given** ana sayfa veya ürün listeleme sayfası açıldığında, **When** heading'lere bakıldığında, **Then** `text-3xl font-bold tracking-tight` ölçeğinde belirgin heading görünür.
3. **Given** ürün kartındaki isim ve fiyat birlikte görüntülendiğinde, **When** kullanıcı baktığında, **Then** fiyat `font-bold`, ürün adı `font-medium` ile net hiyerarşi sergiler.
4. **Given** font `next/font/google` üzerinden yüklendiğinde, **When** Lighthouse çalıştırıldığında, **Then** FOUT (flash of unstyled text) yoktur; CLS skoru 0'dır.
5. **Given** `globals.css`'de base typography tanımlandığında, **When** tüm sayfalar render edildiğinde, **Then** `body`, `p`, `a`, `input` elementleri tutarlı `line-height` değerlerine sahiptir.

---

### User Story 2 — Brand Color Token Sistemi (Priority: P1)

Tüm sayfalarda butonlar, linkler, focus ring'ler ve status badge'leri tutarlı bir renk paletiyle görüntülenir. Renk değişikliği gerektiğinde tek bir yerden (`tailwind.config.ts`) tüm uygulama güncellenir.

**Why this priority**: Mevcut kod `blue-600`, `blue-700`, `blue-500`, `red-500`, `green-100` gibi hardcoded Tailwind değerleri kullanıyor. Renk değişikliği tüm dosyalarda search-replace gerektirir. Token sistemi bunu tek noktadan yönetir ve brand consistency sağlar.

**Independent Test**: `tailwind.config.ts` açıldığında `theme.extend.colors` altında `brand`, `success`, `warning`, `error`, `neutral` renk ailelerini gör. `Button.tsx`'te `bg-blue-600` yerine `bg-brand-600` kullanıldığını doğrula.

**Acceptance Scenarios**:

1. **Given** `tailwind.config.ts` incelendiğinde, **When** `theme.extend.colors` bölümüne bakıldığında, **Then** `brand` (50–950 scale), `success`, `warning`, `error`, `neutral` renk aileleri tanımlıdır.
2. **Given** herhangi bir primary button render edildiğinde, **When** CSS incelendiğinde, **Then** `bg-brand-600 hover:bg-brand-700` kullanılmıştır; hardcoded `blue-600` kalmamıştır.
3. **Given** success Badge render edildiğinde, **When** CSS kontrol edildiğinde, **Then** `bg-success-100 text-success-700` token'larını kullanır.
4. **Given** focus state herhangi bir interactive element'te tetiklendiğinde, **When** `Tab` tuşuyla navigate edildiğinde, **Then** `ring-brand-500` focus ring görünür.
5. **Given** `tailwind.config.ts`'teki `brand.600` değeri değiştirildiğinde, **When** `npm run build` çalıştırıldığında, **Then** tüm primary button'lar yeni rengi yansıtır; başka dosya değişikliği gerekmez.

---

### User Story 3 — Button Component: Görsel Hiyerarşi (Priority: P1)

Kullanıcı bir sayfada ana aksiyon (primary), ikincil aksiyon (outline) ve nötr aksiyon (ghost) butonlarını bir arada gördüğünde hangisinin ana aksiyon olduğunu anında kavrar. Butonların boyut varyantları (sm, md, lg) farklı bağlamlarda doğru oranda görünür.

**Why this priority**: Mevcut Button 3 variant'a sahip ama `ghost` ve `outline` yok; `size` prop yok. Checkout sayfasında "Back to Cart" ile "Confirm Order" görsel olarak eşit ağırlıkta — kullanıcı hangisine tıklayacağını net anlamıyor.

**Independent Test**: `/checkout` sayfasını aç → "Back to Cart" (ghost) ile "Confirm Order" (primary lg) butonları arasındaki kontrast belirgin olsun. DevTools'ta `size="sm"` verilen butonun daha küçük padding ve font-size aldığını gör.

**Acceptance Scenarios**:

1. **Given** Button `variant="primary"` ile render edildiğinde, **When** görüntülendiğinde, **Then** `bg-brand-600 hover:bg-brand-700 text-white rounded-lg font-semibold` stilleri uygulanır.
2. **Given** Button `variant="outline"` ile render edildiğinde, **When** görüntülendiğinde, **Then** transparent arkaplan + `border-brand-600` + `text-brand-600`; hover'da `bg-brand-50` uygulanır.
3. **Given** Button `variant="ghost"` ile render edildiğinde, **When** görüntülendiğinde, **Then** border ve arkaplan yoktur; sadece `text-brand-600`, hover'da `bg-brand-50` uygulanır.
4. **Given** Button `size="sm"` | `"md"` | `"lg"` prop'larıyla render edildiğinde, **When** karşılaştırıldığında, **Then** `sm: px-3 py-1.5 text-sm`, `md: px-4 py-2 text-sm` (default), `lg: px-6 py-3 text-base` ölçeği uygulanır.
5. **Given** Button `isLoading={true}` durumunda, **When** render edildiğinde, **Then** spinner + metin görünür; buton `disabled` olur ve tıklanamaz.
6. **Given** Button `disabled={true}` durumunda, **When** hover yapıldığında, **Then** `cursor-not-allowed opacity-50` uygulanır.

---

### User Story 4 — Input & Label Bileşenleri: Form Polish (Priority: P1)

Kullanıcı login formunu doldururken aktif input alanı belirgin bir focus ring ile öne çıkar. Her input alanının üzerinde açık bir label görünür. Hata durumunda kırmızı kenarlık ve hata mesajı net ayrışır.

**Why this priority**: Mevcut Input çalışıyor ama focus rengi hardcoded `blue-500`. Label bileşeni hiç yok — form erişilebilirliği ve görsel netlik için kritik eksik.

**Independent Test**: `/auth/login` → email input tıkla → `ring-brand-500` focus ring görünsün → boş bırakıp submit et → `border-error-500 ring-error-500` hata stili görünsün. Her input'un üzerinde görünür label olduğunu gör.

**Acceptance Scenarios**:

1. **Given** Input default state'te render edildiğinde, **When** görüntülendiğinde, **Then** `border-neutral-300 rounded-lg px-3 py-2 text-sm` stilleri uygulanır.
2. **Given** Input'a focus yapıldığında, **When** tıklanıldığında, **Then** `ring-2 ring-brand-500 border-brand-500` focus ring görünür.
3. **Given** Input `error` prop'u ile render edildiğinde, **When** hata mevcutsa, **Then** `border-error-500 ring-error-500` stilleri aktif olur; `text-error-600` rengiyle hata metni görünür.
4. **Given** Label bileşeni oluşturulduğunda ve input ile kullanıldığında, **When** form render edildiğinde, **Then** `text-sm font-medium text-neutral-700` stiliyle label input'un üzerinde görünür; `htmlFor` ile erişilebilirlik sağlanır.
5. **Given** login ve register sayfaları Label ile güncellendiğinde, **When** form açıldığında, **Then** tüm input alanlarının (email, password, firstName, lastName) görünür label'ları mevcuttur.

---

### User Story 5 — Badge & Status Chip Sistemi (Priority: P2)

Admin panelinde sipariş durumu (PLACED, SHIPPED, DELIVERED, CANCELLED) her biri farklı ama tutarlı bir renk badge'i ile gösterilir. Ürün stok badge'i üç seviyeyi (yeterli, düşük, tükenmiş) görsel olarak net ayırır.

**Why this priority**: Mevcut Badge 3 variant'a sahip ama `warning` yok. PLACED siparişler `neutral` badge ile gösteriliyor — kullanıcı PLACED ile CANCELLED'ı hemen ayırt edemiyor. StockBadge sadece in/out ikili ayrım yapıyor; "Low Stock" durumu yok.

**Independent Test**: Admin → Orders sayfasını aç → dört farklı status badge rengi gör. Ürün listesinde stoku 1–10 arası olan ürünlerin "Low Stock" (warning) badge'i aldığını gör.

**Acceptance Scenarios**:

1. **Given** Badge `variant="success"` render edildiğinde, **When** görüntülendiğinde, **Then** `bg-success-100 text-success-700` token'larını kullanır.
2. **Given** Badge `variant="warning"` render edildiğinde, **When** görüntülendiğinde, **Then** `bg-warning-100 text-warning-700` token'larını kullanır (YENİ variant).
3. **Given** Badge `variant="error"` render edildiğinde, **When** görüntülendiğinde, **Then** `bg-error-100 text-error-700` token'larını kullanır.
4. **Given** `StockBadge` bileşeni render edildiğinde, **When** stok `> 10` ise `success`, `1–10` arası ise `warning`, `0` ise `error` variant kullanılır.
5. **Given** admin order tablosunda sipariş durumları gösterildiğinde, **When** tüm durumlar varsa, **Then** PLACED→`neutral`, SHIPPED→`brand`, DELIVERED→`success`, CANCELLED→`error` badge'leri görünür.

---

### Edge Cases

- Font yüklenme başarısız olduğunda CSS fallback font stack (`system-ui, sans-serif`) devreye girmeli; layout bozulmamalı.
- Color token'lar değiştirildiğinde `npx tsc --noEmit` hâlâ geçmeli — Tailwind class'ları string-based, TypeScript hatası tetiklemez.
- Mevcut bileşenlerdeki hardcoded renklerin tamamı token'a taşınmalı; `blue-XXX`, `green-XXX`, `red-XXX` Tailwind default palette referansları kalmaz.
- `darkMode: 'class'` config'e eklenmez — dark mode implementasyonu bu spec kapsamı dışıdır; sonraki spec'e bırakılır.
- Label bileşeni eklendiğinde login ve register sayfaları güncellenmeli; aksi hâlde label'sız input'lar accessibility ihlali oluşturur.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `tailwind.config.ts` `theme.extend.colors`'a `brand` (50/100/200/300/400/500/600/700/800/900/950), `success`, `warning`, `error`, `neutral` renk aileleri eklenmelidir.
- **FR-002**: Inter font `next/font/google` üzerinden `src/app/layout.tsx`'e entegre edilmeli; `--font-inter` CSS variable ile `body`'ye uygulanmalıdır.
- **FR-003**: `src/app/globals.css` base typography stilleri içermeli: `body` line-height, heading letter-spacing, link rengi color token kullanmalıdır.
- **FR-004**: `src/components/ui/Button.tsx` `ghost` ve `outline` variant'larını, `size` prop'unu (`sm` | `md` | `lg`) desteklemeli; tüm renkler color token kullanmalıdır.
- **FR-005**: `src/components/ui/Input.tsx` focus ring ve error state renkleri color token kullanmalıdır; hardcoded `blue-500`, `red-500` kaldırılmalıdır.
- **FR-006**: `src/components/ui/Label.tsx` YENİ bileşen oluşturulmalıdır; `htmlFor` prop'u ile erişilebilirlik sağlanmalıdır.
- **FR-007**: `src/components/ui/Badge.tsx` `warning` variant eklenmeli; tüm variant renkleri color token kullanmalıdır.
- **FR-008**: `src/components/product/StockBadge.tsx` stok seviyesine göre `success` (>10) / `warning` (1–10) / `error` (0) Badge variant'larını kullanacak şekilde güncellenmeli.
- **FR-009**: Admin order tablosunda sipariş durumu badge'leri PLACED→`neutral`, SHIPPED→`brand`, DELIVERED→`success`, CANCELLED→`error` olacak şekilde güncellenmeli.
- **FR-010**: Login ve register form sayfaları her input için Label bileşenini kullanacak şekilde güncellenmeli.
- **FR-011**: `npx tsc --noEmit` sıfır hata, `npm run lint` sıfır uyarı, `npm run build` başarılı olmalıdır.

### Key Entities / Components

| Dosya | Değişiklik Türü | Açıklama |
|-------|----------------|----------|
| `tailwind.config.ts` | MODIFY | brand/success/warning/error/neutral color tokens |
| `src/app/layout.tsx` | MODIFY | Inter font via next/font/google |
| `src/app/globals.css` | MODIFY | base typography styles |
| `src/components/ui/Button.tsx` | MODIFY | ghost, outline variant; size prop; color tokens |
| `src/components/ui/Input.tsx` | MODIFY | color tokens, focus/error states |
| `src/components/ui/Label.tsx` | CREATE | yeni form label bileşeni |
| `src/components/ui/Badge.tsx` | MODIFY | warning variant + color tokens |
| `src/components/product/StockBadge.tsx` | MODIFY | 3-tier stock threshold |
| `src/app/auth/login/page.tsx` | MODIFY | Label bileşeni entegrasyonu |
| `src/app/auth/register/page.tsx` | MODIFY | Label bileşeni entegrasyonu |

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: DevTools'ta `body` `font-family` değeri Inter içerir; sistem fontu değil.
- **SC-002**: `tailwind.config.ts` `brand`, `success`, `warning`, `error`, `neutral` color ailelerini içerir.
- **SC-003**: `Button.tsx` kaynak kodu `blue-XXX` içermez; yalnızca `brand-XXX` token'ları kullanılır.
- **SC-004**: `Input.tsx` kaynak kodu `blue-500` veya `red-500` içermez; color token'lar kullanılır.
- **SC-005**: Badge bileşeni `warning` variant'ı destekler; admin order tablosunda 4 farklı status rengi görünür.
- **SC-006**: Login ve register sayfalarındaki tüm input alanlarının görünür Label'ı mevcuttur.
- **SC-007**: StockBadge, stoku 1–10 olan ürünler için `warning` renk badge'i gösterir.
- **SC-008**: `npx tsc --noEmit` sıfır hata, `npm run lint` sıfır uyarı, `npm run build` başarılı.
- **SC-009**: `npm test` 45/45 test geçer; regression yoktur.

---

## Assumptions

- Inter font `next/font/google` üzerinden CDN'den yüklenir; build-time optimizasyon Next.js tarafından sağlanır.
- `brand` renk paleti için Indigo temelli bir palet (örn. Indigo-600: `#4F46E5`) baz alınır; araştırma aşamasında kesin hex değerleri belirlenir.
- Dark mode bu spec kapsamı dışıdır; `darkMode` config'e eklenmez.
- Toast/notification sistemi bu spec kapsamı dışıdır — Seçenek B spec'inde ele alınacaktır.
- Mevcut 45 unit test service layer'ı test ettiğinden UI değişikliklerinden etkilenmez; regression riski minimumdur.
- Label bileşeni yalnızca login ve register sayfalarına bu spec kapsamında eklenir; admin formları ikinci aşamada ele alınır.
