# Feature Specification: Professional Navbar

**Feature Branch**: `004-navbar`
**Created**: 2026-04-07
**Status**: Draft
**Input**: User description: "Profesyonel bir e-ticaret navbar'ı: ürün ve kategori arama barı, kategoriler dropdown menüsü, sepet ikonu (ürün sayısı badge), profil ikonu dropdown (profil, siparişlerim, ayarlar, admin paneli, çıkış). Mobil uyumlu."

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Global Search Bar (Priority: P1)

Ziyaretçi veya giriş yapmış kullanıcı, navbar'daki arama çubuğuna yazmaya başladığında
anında ürün ve kategori önerileri açılır. Her ürün önerisi küçük görsel, ürün adı ve fiyat
bilgisi içerir; kategori önerileri kategori adı ve ürün sayısını gösterir. Klavyeyle sonuçlar
arasında gezinmek, Enter'la seçilen sayfaya gitmek ve Escape ile dropdown'ı kapatmak mümkündür.
Yazılan metin için tüm sonuçları gösteren bir arama sayfasına yönlendiren link bulunur.

**Why this priority**: Arama, e-ticarette satın alma yolculuğunun en kritik giriş noktalarından
biridir. Kullanıcı istediği ürünü hızla bulamazsa dönüşüm oranı düşer.

**Independent Test**: Arama kutusuna "shoes" yaz → öneriler listesinde ilgili ürünler ve
kategoriler görün → bir ürüne tıkla → ürün detay sayfasına git → Escape ile dropdown kapat →
arama kutusu temizlensin ya da odaktan çıksın. Tüm bunlar giriş yapmadan test edilebilir.

**Acceptance Scenarios**:

1. **Given** kullanıcı arama çubuğuna en az 2 karakter yazdığında, **When** 300ms debounce süresi
   dolarsa, **Then** `GET /api/search?q=...` çağrılır; en fazla 5 ürün ve 3 kategori önerisi
   açılır.
2. **Given** öneriler açıkken, **When** kullanıcı klavye ok tuşlarıyla gezinirse,
   **Then** aktif öğe görsel olarak vurgulanır; Enter ile o öğenin sayfasına gidilir.
3. **Given** öneriler açıkken, **When** kullanıcı Escape'e basarsa ya da kutunun dışını
   tıklarsa, **Then** dropdown kapanır, input odaktan çıkar.
4. **Given** arama kutusu doluyken, **When** kullanıcı formu Enter'la gönderirse,
   **Then** `/search?q=...` arama sonuçları sayfasına yönlendirilir.
5. **Given** hiçbir sonuç bulunamazsa, **When** öneriler açılırsa,
   **Then** "No results for '...'" mesajı gösterilir; dropdown açık kalır.
6. **Given** kullanıcı arama kutusunu temizlerse, **When** input boş hale gelirse,
   **Then** öneri dropdown'ı kapanır.

---

### User Story 2 — Categories Dropdown Menüsü (Priority: P1)

Navbar'da "Categories" bağlantısına fare getirildiğinde veya tıklandığında tüm kategoriler
dropdown listesinde görüntülenir. Her kategori öğesi, kategorinin adını ve o kategorideki
aktif ürün sayısını içerir. Bir kategoriye tıklamak kullanıcıyı o kategorinin ürün listesine
(`/categories/[slug]`) götürür. Dropdown, fareyi menüden çıkardığında ya da başka bir yere
tıklandığında kapanır.

**Why this priority**: Kategoriler, arama yapmadan göz atmak isteyen kullanıcıların ana
navigasyon aracıdır; carousel'ın keşfedilebilirliğini artırır.

**Independent Test**: Navbar'da "Categories"e hover yap → dropdown açılır, tüm kategoriler
ve ürün sayıları listelenir → "Electronics"e tıkla → `/categories/electronics` sayfasına git
(veya mevcut ana sayfa kategoriye scroll) → Escape veya dışarı tıkla → dropdown kapanır.

**Acceptance Scenarios**:

1. **Given** kullanıcı "Categories" linkine hover yaparsa, **When** fare girişi algılanırsa,
   **Then** 150ms gecikme ile dropdown açılır ve tüm aktif kategoriler listelenir.
2. **Given** dropdown açıkken, **When** kullanıcı bir kategoriye tıklarsa,
   **Then** `/categories/[slug]` adresine yönlendirilir ve dropdown kapanır.
3. **Given** hiç kategori oluşturulmamışsa, **When** dropdown açılırsa,
   **Then** "No categories yet" mesajı gösterilir.
4. **Given** dropdown açıkken, **When** kullanıcı Escape'e basarsa veya menü dışını
   tıklarsa, **Then** dropdown kapanır.
5. **Given** dropdown açıkken, **When** kullanıcı başka bir navbar öğesine geçerse,
   **Then** kategoriler dropdown'ı kapanır.

---

### User Story 3 — Sepet İkonu & Ürün Sayısı Badge (Priority: P2)

Navbar'ın sağ tarafında bir alışveriş sepeti ikonu bulunur. Sepette ürün varsa üzerinde kırmızı
bir badge ile toplam ürün adedi (adet bazında, ürün çeşidi değil) gösterilir. Sepet boşsa
badge gösterilmez. İkona tıklamak `/cart` sayfasına götürür. Kullanıcı sepete ürün eklediğinde
badge animasyonlu olarak güncellenir. Giriş yapmamış kullanıcılar da sepet ikonunu görür;
tıklayınca `/auth/login?redirect=/cart` adresine yönlendirilir.

**Why this priority**: Sepet badge'i, kullanıcının kaç ürün eklediğini anlık olarak görmesini
sağlar; bu e-ticaretin temel UX kalıplarından biridir ve güven oluşturur.

**Independent Test**: Giriş yap → ürün detay sayfasından "Add to Cart" → navbar badge'inin
anında 1 gösterdiğini doğrula → ikinci ürün ekle → badge 2 olsun → `/cart`'a git →
bir ürünü kaldır → badge 1'e düşsün → son ürünü de kaldır → badge kaybolsun.

**Acceptance Scenarios**:

1. **Given** sepet en az 1 ürün içeriyorsa, **When** herhangi bir sayfa yüklenirse,
   **Then** badge üzerinde toplam ürün adedi (tüm CartItem.quantity toplamı) gösterilir.
2. **Given** sepet boşsa, **When** herhangi bir sayfa yüklenirse,
   **Then** badge görüntülenmez; yalnızca sepet ikonu görünür.
3. **Given** kullanıcı sepete ürün eklediğinde, **When** "Add to Cart" başarılı olursa,
   **Then** badge sayısı Optimistic UI veya re-fetch ile anında güncellenir.
4. **Given** giriş yapmamış kullanıcı sepet ikonuna tıkladığında,
   **Then** `/auth/login?redirect=/cart` adresine yönlendirilir.
5. **Given** giriş yapmış kullanıcı sepet ikonuna tıkladığında,
   **Then** `/cart` sayfasına gidilir.

---

### User Story 4 — Profil İkonu & Dropdown Menüsü (Priority: P2)

Giriş yapmış kullanıcılar navbar sağında profil ikonunu (kullanıcı adının baş harfleri veya
avatar placeholder) görür. İkona tıklamak şu seçenekleri içeren dropdown menüsünü açar:

- **My Profile** → `/profile` (ad-soyad, e-posta, şifre değiştirme)
- **My Orders** → `/orders` (sipariş geçmişi)
- **Settings** → `/settings` (bildirim tercihleri, adres yönetimi)
- **Admin Panel** → `/admin` (yalnızca ADMIN rolü için gösterilir)
- **Sign Out** → oturumu sonlandırır, ana sayfaya yönlendirir

Giriş yapmamış ziyaretçiler profil ikonu yerine "Sign In" ve "Register" düğmelerini görür.
Dropdown, dışarı tıklandığında veya Escape'e basıldığında kapanır. Dropdown açıkken seçili
menü öğesi hover ile vurgulanır.

**Why this priority**: Profil dropdown, kullanıcının hesabını yönetebileceği tek merkezi giriş
noktasıdır; mevcut dağınık AuthNav'ın yerine geçer ve profesyonel bir kimlik sağlar.

**Independent Test**: Giriş yap → profil ikonuna tıkla → dropdown açılır → "My Orders"a tıkla
→ `/orders`'a git → geri gel → profil ikonuna tıkla → "Sign Out"a tıkla → çıkış yapılır ve
"Sign In"/"Register" butonları görünür hale gelir.

**Acceptance Scenarios**:

1. **Given** giriş yapmış kullanıcı profil ikonuna tıklarsa, **When** dropdown açılırsa,
   **Then** My Profile, My Orders, Settings, Sign Out menü öğeleri görünür;
   ADMIN rolü için ek olarak Admin Panel öğesi görünür.
2. **Given** dropdown açıkken bir menü öğesine tıklanırsa, **When** navigasyon başlarsa,
   **Then** dropdown kapanır ve ilgili sayfaya gidilir.
3. **Given** dropdown açıkken dışarı tıklanırsa veya Escape'e basılırsa,
   **When** ilgili event tetiklenirse, **Then** dropdown kapanır.
4. **Given** giriş yapmamış ziyaretçi navbar'a bakarsa, **When** profil alanı render edilirse,
   **Then** profil ikonu yerine "Sign In" ve "Register" düğmeleri görünür.
5. **Given** giriş yapmış kullanıcı "Sign Out"a tıklarsa, **When** çıkış işlemi tamamlanırsa,
   **Then** session sonlanır, kullanıcı ana sayfaya yönlendirilir, navbar misafir moduna döner.

---

### User Story 5 — Mobil Uyumlu Hamburger Menüsü (Priority: P3)

768px altındaki ekranlarda navbar tam genişlikte kompakt bir çubuğa dönüşür: sol tarafta logo,
sağda sepet ikonu ve hamburger menü düğmesi görünür. Hamburger'a tıklamak tüm navigasyon
öğelerini (arama, kategoriler, profil menüsü, linkler) içeren tam ekran veya slide-in bir
drawer/menüyü açar. Arama çubuğu mobil drawer içinde de tam işlevseldir. Drawer açıkken
sayfa scrollu kilitlenir. Dışarı tıklamak veya X düğmesi drawer'ı kapatır.

**Why this priority**: Mobil trafik e-ticarette masaüstünden fazladır; profesyonel deneyim
için mobil uyumluluk zorunludur.

**Independent Test**: Tarayıcı genişliğini 375px'e indir → hamburger ikonu görün → tıkla →
drawer/menü açılır, arama ve kategori linkleri görünür → arama kutusuna yaz → öneriler çalışır
→ "Categories"e tıkla → liste açılır → bir kategoriye tıkla → drawer kapanır ve sayfaya gidilir.

**Acceptance Scenarios**:

1. **Given** görünüm alanı 768px'den küçükse, **When** sayfa yüklenirse,
   **Then** yatay nav linkleri gizlenir ve hamburger ikonu görünür.
2. **Given** hamburger ikonuna tıklanırsa, **When** drawer açılırsa,
   **Then** arama çubuğu, kategoriler linki, profile menüsü ve tüm nav linkleri listelenir.
3. **Given** drawer açıkken, **When** sayfa scroll girişimi algılanırsa,
   **Then** arka plan sayfa scrollu engellenir (`body overflow: hidden`).
4. **Given** drawer açıkken herhangi bir linke tıklanırsa,
   **Then** drawer kapanır ve navigasyon gerçekleşir.
5. **Given** drawer açıkken X düğmesine veya overlay'e tıklanırsa,
   **Then** drawer kapanır.

---

### Edge Cases

- Arama sorgusu XSS içerebilir; tüm kullanıcı girdisi HTML encode edilerek render edilir.
- Sepet badge'i 99'un üzerinde bir değer için "99+" şeklinde gösterilir.
- Kategori dropdown'ı, kategori sayısı 10'dan fazlaysa dikey scroll destekler (max-height).
- Profil dropdown'ı ekranın sağ kenarında taşmaz; sağa hizalı açılır.
- Arama debounce süresinde ağ hatası oluşursa öneri dropdown'ı kapanır, hata sessizce
  yutulur (kullanıcıya arama sayfası linki gösterilir).
- Navbar SSR ile render edilir (session verisi sunucu tarafında okunur), sonra client
  hydrate olur; CLS (Cumulative Layout Shift) minimize edilir.
- Birden fazla dropdown aynı anda açık olamaz; biri açıldığında diğeri kapanır.
- Dropdown'lar `useOutsideClick` veya eşdeğer mekanizmayla kapatılır; `document`'e
  doğrudan event listener eklenmesi yerine React portal veya composable hook kullanılır.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Navbar MUST render tüm sayfalarda (`layout.tsx`) sticky (scroll ile sayfanın
  üstünde sabit) olarak.
- **FR-002**: Arama çubuğu MUST `GET /api/search?q={query}&limit=5` endpoint'ini çağırarak
  ürün (ad, fiyat, resim) ve kategori (ad, slug, ürün sayısı) önerileri döndürmeli.
- **FR-003**: Arama önerileri keyboard-navigable OLMALIDIR: ArrowDown, ArrowUp, Enter, Escape.
- **FR-004**: Arama formu Enter'la gönderildiğinde kullanıcı `/search?q=...` sayfasına
  yönlendirilmeli; bu sayfa mevcut olmak zorunda değildir (404 kabul edilebilir) — v1 kapsamı
  sadece yönlendirmedir.
- **FR-005**: Categories dropdown MUST `GET /api/admin/categories` (mevcut endpoint) kullanılarak
  tüm kategorileri dinamik olarak yükler; SSR veya client-side fetch her ikisi de kabul edilir.
- **FR-006**: Sepet badge'i MUST giriş yapmış kullanıcılar için `GET /api/cart` yanıtındaki
  `items` array'inden toplam miktarı (sum of `quantity`) hesaplar ve gösterir.
- **FR-007**: Sepet badge'i MUST "Add to Cart" işlemi başarılı olduğunda — `addToCart` custom
  event veya global state aracılığıyla — yeniden hesaplanır (sayfa yenilenmez).
- **FR-008**: Profil dropdown MUST kullanıcı giriş durumuna ve rolüne göre farklı menü öğeleri
  render eder (Kural: ADMIN rolü Admin Panel linkini görür, CUSTOMER görmez).
- **FR-009**: "Sign Out" menü öğesi MUST `POST /api/auth/logout` çağırır, ardından `router.push("/")`
  ve `router.refresh()` çalıştırır.
- **FR-010**: Mobil görünümde (< 768px) tüm navigasyon içeriği hamburger drawer'ında
  erişilebilir OLMALIDIR; sepet ikonu ve logo her zaman görünür kalır.
- **FR-011**: Tüm dropdown'lar MUST `Escape` tuşuyla kapatılabilir.
- **FR-012**: Navbar MUST mevcut `AuthNav` bileşenini tamamen replace eder;
  `AuthNav` bileşeni kaldırılır veya deprecated olarak işaretlenir.
- **FR-013**: Yeni `GET /api/search` route'u MUST hem ürün adı hem kategori adı üzerinde
  case-insensitive `contains` sorgusu yapar; `deletedAt: null` filtresi ürünlerde uygulanır.

### Key Entities / Components

- **`Navbar`** (`src/components/navbar/Navbar.tsx`): Ana Server Component — session okur,
  user bilgisini child'lara iletir. Layout'a entegre edilir.
- **`SearchBar`** (`src/components/navbar/SearchBar.tsx`): Client Component — debounced input,
  suggestion dropdown, keyboard nav.
- **`CategoriesMenu`** (`src/components/navbar/CategoriesMenu.tsx`): Client Component —
  hover/click dropdown, kategori listesi.
- **`CartIcon`** (`src/components/navbar/CartIcon.tsx`): Client Component — sepet badge,
  cart count context veya SWR ile senkronize.
- **`ProfileMenu`** (`src/components/navbar/ProfileMenu.tsx`): Client Component — avatar/
  initials, rol bazlı dropdown menü.
- **`MobileDrawer`** (`src/components/navbar/MobileDrawer.tsx`): Client Component — hamburger
  toggle, slide-in panel, tüm nav içeriğini barındırır.
- **`GET /api/search`** (`src/app/api/search/route.ts`): Public endpoint — ürün + kategori
  fuzzy search, max 5+3 sonuç.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Navbar tüm mevcut sayfalar üzerinde hatasız render olur (`npm run build` sıfır
  hata).
- **SC-002**: Arama önerileri, kullanıcı yazmayı bıraktıktan sonra ≤ 400ms içinde görünür
  (localhost dev ortamı).
- **SC-003**: Sepet badge'i, "Add to Cart" tıklamasından sonra sayfa yenilenmeksizin ≤ 1s
  içinde güncellenir.
- **SC-004**: Tüm dropdown'lar Escape ve dışarı tıklamayla düzgün kapanır — manuel test
  ile doğrulanır.
- **SC-005**: Mobil (375px viewport) drawer tüm navigasyon öğelerine erişim sağlar — manuel
  test ile doğrulanır.
- **SC-006**: `npm run lint` ve `npx tsc --noEmit` sıfır hatayla çıkar.
- **SC-007**: Lighthouse Accessibility skoru navbar değişikliklerinden sonra ≥ 80 kalır
  (aria-label, role, focus management).

---

## Assumptions

- Mevcut `GET /api/admin/categories` endpoint'i tüm kategorileri döndürür; navbar için
  ayrı bir public endpoint oluşturmak gerekmez (dropdown public görünür, endpoint zaten
  session kontrolü olmadan GET'e izin veriyor).
- Arama sonuçları sayfası (`/search`) bu spec kapsamında tam implement edilmez; yalnızca
  yönlendirme (FR-004) ve öneriler (FR-002) v1'e dahildir.
- `CartIcon` için cart count, `GET /api/cart` yanıtından okunur; ayrı bir `/api/cart/count`
  endpoint'i oluşturulmaz.
- Avatar için harici bir resim servisi (Gravatar, Cloudinary) kullanılmaz; kullanıcı adının
  ilk harfi placeholder olarak gösterilir.
- `/profile` ve `/settings` sayfaları bu spec kapsamında stub olarak oluşturulabilir
  (tam içerik sonraki spec'lere bırakılır); asıl amaç navbar linklerinin çalışmasıdır.
- Navbar SSR + client hydration yaklaşımını kullanır; tam CSR (useEffect ile session fetch)
  tercih edilmez — CLS önlenir.
- Tailwind CSS 3.x dışında harici UI kütüphanesi (shadcn, Radix) bu özellik için kullanılmaz;
  sıfırdan yazılan bileşenler mevcut tasarım sistemiyle tutarlıdır.
- `CartProvider` veya global cart state (Zustand, Context API) bu özelliğin bir parçası olarak
  oluşturulur; ilerideki spec'lerin kullanabileceği bir altyapı bırakır.
