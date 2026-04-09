# Feature Specification: User Profile, Settings & Cart Quantity

**Feature Branch**: `005-user-profile`
**Created**: 2026-04-08
**Status**: Draft
**Input**: Eksik analiz sonucu belirlenen kritik boşluklar — profil/settings stub sayfaları, sepet adet güncelleme eksikliği, kullanıcı taraflı sipariş iptali yokluğu.

---

## User Scenarios & Testing *(mandatory)*

### User Story 1 — Profil Bilgilerini Görüntüleme & Düzenleme (Priority: P1)

Giriş yapmış kullanıcı `/profile` sayfasında adını, soyadını ve e-posta adresini görür.
Ad ve soyadını düzenleyebilir; form kaydettiğinde değişiklikler anında yansır. E-posta
adresi gösterim amaçlı görünür, bu spec kapsamında değiştirilemez (güvenlik gereksinimlerinden
dolayı sonraki spec'e bırakılmıştır). Profil sayfasına giriş yapmadan erişim `/auth/login`'e
yönlendirme yapar (middleware ile zaten korumalı).

**Why this priority**: Kullanıcıya ait kişisel alan "Coming soon" stub'dan kurtarılmalı.
Profil bilgisi olmadan şifre değiştirme ve adres yönetimi de anlamsız kalır.

**Independent Test**: Giriş yap → `/profile`'a git → adı "Ali", soyadı "Yılmaz" olarak gir →
Kaydet → sayfa yenilenmeden "Ali Yılmaz" güncellendi mesajı çıksın → sayfayı yenile → değişiklik
kalıcı olsun. Başka bir oturum açıp aynı sayfayı ziyaret et — aynı değerler görünsün.

**Acceptance Scenarios**:

1. **Given** giriş yapmış kullanıcı `/profile`'a gittiğinde, **When** sayfa yüklenirse,
   **Then** mevcut `firstName`, `lastName` (boş olabilir) ve `email` alanları form'da dolu gelir.
2. **Given** kullanıcı `firstName` ve/veya `lastName` güncelleyip "Kaydet"e tıklarsa,
   **When** `PATCH /api/users/me` başarılıysa, **Then** başarı mesajı gösterilir, form
   güncel değerleri yansıtır; sayfa yenilenmez.
3. **Given** `firstName` veya `lastName` 50 karakterden uzun girilirse, **When** form
   submit edilirse, **Then** client-side validation hatası gösterilir, istek gönderilmez.
4. **Given** giriş yapmamış kullanıcı `/profile`'a erişmeye çalışırsa,
   **Then** `/auth/login?redirect=/profile` adresine yönlendirilir.
5. **Given** kullanıcı formu değiştirmeden "Kaydet"e basarsa, **When** istek giderse,
   **Then** API mevcut değerleri döndürür; hata olmaz, sayfa sessizce başarılı gösterir.

---

### User Story 2 — Şifre Değiştirme (Priority: P1)

Profil sayfasının alt bölümünde ayrı bir "Şifre Değiştir" formu bulunur. Kullanıcı mevcut
şifresini, yeni şifresini ve yeni şifre tekrarını girer. Sistem önce mevcut şifrenin doğru
olduğunu doğrular, ardından yeni şifreyi hash'leyerek günceller. Başarılı değişiklik sonrası
form temizlenir ve başarı mesajı gösterilir; oturum sonlanmaz.

**Why this priority**: Şifre değiştirme temel hesap güvenliği için zorunludur. Mevcut
`/api/auth/*` route'larında bu işlevsellik hiç yoktur; `user.service.ts`'de de bulunmaz.

**Independent Test**: Giriş yap → `/profile` → "Şifre Değiştir" bölümünde mevcut şifreyi
yanlış gir → hata mesajı çıksın → doğru mevcut şifre, geçerli yeni şifre, yeni şifre tekrarı
gir → Kaydet → başarı mesajı → çıkış yap → eski şifreyle giriş dene → başarısız → yeni şifreyle
giriş → başarılı.

**Acceptance Scenarios**:

1. **Given** kullanıcı mevcut şifresini yanlış girip "Şifre Değiştir"e tıklarsa,
   **When** `PATCH /api/users/me/password` çağrılırsa, **Then** 400 hatası ve
   "Mevcut şifre hatalı" mesajı döner; şifre değişmez.
2. **Given** yeni şifre ile yeni şifre tekrarı eşleşmiyorsa, **When** form submit edilirse,
   **Then** client-side validation hatası gösterilir, istek gönderilmez.
3. **Given** yeni şifre 8 karakterden kısaysa, **When** form submit edilirse,
   **Then** client-side validation hatası gösterilir.
4. **Given** tüm alanlar geçerli girilirse, **When** `PATCH /api/users/me/password` başarılıysa,
   **Then** şifre değişir, form temizlenir, başarı mesajı gösterilir, oturum açık kalır.
5. **Given** yeni şifre mevcut şifreyle aynıysa, **When** istek giderse,
   **Then** API 400 hatası ve "Yeni şifre mevcut şifreyle aynı olamaz" mesajı döner.

---

### User Story 3 — Sepet Ürün Miktarı Güncelleme (Priority: P1)

Sepet sayfasında her ürünün yanında − ve + butonları bulunur. − butonu miktarı 1 azaltır;
miktar 1'e düştüğünde − butonu devre dışı kalır (silmek için ayrı çöp kutusu ikonu kullanılır).
+ butonu miktarı 1 artırır; ürünün mevcut stok miktarına ulaşıldığında + butonu devre dışı
kalır. Güncelleme anında `PUT /api/cart/items/[id]` çağrılır; subtotal ve toplam anlık yenilenir.
Sepet badge'i (`CartContext`) da güncellenir.

**Why this priority**: Sepetten sadece silme mümkün; miktar güncelleme yoktur. Bu, temel
e-commerce UX beklentisini karşılamamaktadır. `CartItem` tablosunda `quantity` alanı mevcut
ama UI'da kullanılmıyor.

**Independent Test**: Sepete 2 farklı ürün ekle → `/cart`'a git → ilk ürünün + butonuna bas →
miktar 2 olsun, subtotal değişsin, toplam güncellensin → navbar badge 1 artsın → stok sınırına
ulaş → + butonu disabled olsun → − butonuna 1 kez bas → miktar tekrar 1 olsun → − butonu disabled.

**Acceptance Scenarios**:

1. **Given** sepette bir ürün varsa (miktar: 1), **When** − butonuna basılırsa,
   **Then** − butonu disabled'dır; tıklama işlevi yoktur.
2. **Given** sepette bir ürün varsa (miktar: 1), **When** + butonuna basılırsa,
   **Then** `PUT /api/cart/items/[id]` ile quantity 2 yapılır; subtotal ve toplam güncellenir.
3. **Given** ürünün stok miktarı 3 ve sepette quantity 3 ise, **When** + butonuna basılırsa,
   **Then** + butonu disabled'dır; tıklama işlevi yoktur.
4. **Given** + veya − tıklandığında, **When** API yanıt verene kadar,
   **Then** butonlar loading state'ine girer (disabled + spinner/opacity); double-click önlenir.
5. **Given** güncelleme başarılıysa, **When** API 200 dönerse,
   **Then** `CartContext.setCount()` ile badge yeni toplam quantity'yi yansıtır.
6. **Given** güncelleme sırasında stok yetersizlik hatası dönerse (409), **When** API yanıt verirse,
   **Then** kullanıcıya "Stok yetersiz" mesajı gösterilir; miktar değişmez.

---

### User Story 4 — Sipariş İptali (Priority: P2)

Kullanıcı sipariş detay sayfasında (`/orders/[id]`) siparişi `PLACED` durumundaysa "Siparişi
İptal Et" butonunu görür. Butona tıklayınca bir onay iletişim kutusu açılır. Onaylanınca
`PATCH /api/orders/[id]` ile sipariş durumu `CANCELLED` yapılır ve ürünlerin stokları iade
edilir (DB transaction içinde). `SHIPPED` veya `DELIVERED` durumundaki siparişler iptal edilemez;
bu durumda buton görünmez.

**Why this priority**: Kullanıcı yanlışlıkla verdiği siparişi iptal edemiyor. Sadece admin
status güncelleyebiliyor (`/api/admin/orders/[id]`). Kullanıcı taraflı iptal endpoint'i hiç yok.

**Independent Test**: Giriş yap → bir sipariş ver → `/orders/[id]`'e git → "Siparişi İptal Et"
butonu görün → tıkla → onay dialog'ı açılsın → onayla → sipariş durumu "Cancelled" olsun,
sayfada güncelleme yansısın → admin panelinde de durumun değiştiğini doğrula → iptal edilen
ürünün stok sayısının arttığını kontrol et.

**Acceptance Scenarios**:

1. **Given** sipariş durumu `PLACED` ise, **When** `/orders/[id]` yüklenirse,
   **Then** "Siparişi İptal Et" butonu görünür.
2. **Given** sipariş durumu `SHIPPED` veya `DELIVERED` ise, **When** `/orders/[id]` yüklenirse,
   **Then** "Siparişi İptal Et" butonu görünmez.
3. **Given** kullanıcı "Siparişi İptal Et"e tıklarsa, **When** onay dialog'ı açılırsa,
   **Then** "Vazgeç" veya dialog dışını tıklayarak işlem iptal edilebilir; sipariş değişmez.
4. **Given** kullanıcı onay dialog'ında onaylarsa, **When** `PATCH /api/orders/[id]` başarılıysa,
   **Then** sipariş durumu `CANCELLED` olur; her `OrderItem`'ın `quantity`'si ürün stokuna iade
   edilir (atomic transaction); sayfa durumu güncellenir.
5. **Given** başka bir kullanıcının siparişi iptal edilmeye çalışılırsa,
   **Then** API 403 Forbidden döner.
6. **Given** zaten `CANCELLED` olan bir sipariş tekrar iptal edilmeye çalışılırsa,
   **Then** API 409 Conflict döner; UI buton zaten gizlidir.

---

### Edge Cases

- `firstName` / `lastName` sadece boşluk karakterlerinden oluşuyorsa trim sonrası boş kabul edilir;
  API `null` olarak kaydeder.
- Şifre değiştirme başarılı olsa bile iron-session token'ı değişmez; mevcut oturum geçerli kalır.
- Sepet miktar güncellenirken ürün aynı anda soft-delete edilirse API 404 döner; UI ürünü
  "Artık mevcut değil" olarak işaretler (mevcut `unavailable` flag).
- Sipariş iptali sırasında stok iade transaction fail ederse siparişin durumu değişmez; tüm
  işlem geri alınır.
- `PATCH /api/users/me` sadece `firstName` ve `lastName` alanlarını günceller; `email` ve `role`
  payload'da gönderilse bile dikkate alınmaz (whitelist pattern).
- Quantity güncelleme için minimum değer 1'dir; 0 veya negatif değer gönderilirse API 400 döner.

---

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `User` modeline `firstName` (nullable String) ve `lastName` (nullable String)
  alanları eklenmelidir; mevcut kullanıcı kayıtları etkilenmemeli (additive migration).
- **FR-002**: `GET /api/users/me` MUST giriş yapmış kullanıcının `id`, `email`, `firstName`,
  `lastName`, `role`, `createdAt` bilgilerini döndürür. Yetkisizse 401.
- **FR-003**: `PATCH /api/users/me` MUST yalnızca `firstName` ve `lastName` alanlarını
  günceller; diğer alanlar payload'dan filtrelenir. Zod validation ile `max(50)`.
- **FR-004**: `PATCH /api/users/me/password` MUST mevcut şifreyi `bcryptjs.compare` ile
  doğrular, ardından yeni şifreyi hash'ler ve günceller. Validation: `currentPassword` (zorunlu),
  `newPassword` (min 8 karakter, zorunlu), `confirmPassword` (newPassword ile eşleşmeli).
- **FR-005**: `PUT /api/cart/items/[id]` MUST giriş yapmış kullanıcının sepet öğesini günceller;
  `quantity` (min: 1, integer) Zod ile validate edilir; ürün stoku yetmiyorsa 409 döner.
- **FR-006**: Sepet sayfasındaki `CartItem` bileşeni MUST her öğe için − ve + butonları
  içermeli; miktar stok sınırına ulaştığında + disabled, miktar 1'deyken − disabled olmalıdır.
- **FR-007**: `PATCH /api/orders/[id]` (customer endpoint) MUST sadece siparişin sahibi
  tarafından çağrılabilir; `status` alanı `CANCELLED` yapılabilir yalnızca sipariş `PLACED`
  durumundaysa; atomic transaction içinde her `OrderItem`'ın quantity'si ürün stokuna iade
  edilir.
- **FR-008**: `/orders/[id]` sayfası MUST sipariş `PLACED` durumundaysa "Siparişi İptal Et"
  butonunu gösterir; tıklanınca onay dialog'ı açılır.
- **FR-009**: Şifre değiştirme başarısında oturum (iron-session) MUST sonlandırılmaz;
  mevcut oturum geçerliliğini korur.
- **FR-010**: Tüm yeni API endpoint'leri MUST middleware veya route içi session kontrolü
  ile korunmalıdır; `session.user` yoksa 401.

### Key Entities / Components

- **`/profile` sayfası** (`src/app/profile/page.tsx`): Server Component — session'dan user okur,
  client form bileşenine iletir.
- **`ProfileForm`** (`src/components/profile/ProfileForm.tsx`): Client Component — `firstName`,
  `lastName` düzenleme formu; `PATCH /api/users/me` çağırır.
- **`PasswordForm`** (`src/components/profile/PasswordForm.tsx`): Client Component — mevcut +
  yeni + tekrar şifre formu; `PATCH /api/users/me/password` çağırır.
- **`GET /api/users/me`**: Mevcut kullanıcı bilgilerini döndürür.
- **`PATCH /api/users/me`**: `firstName`, `lastName` günceller.
- **`PATCH /api/users/me/password`**: Şifre değiştirir.
- **`PUT /api/cart/items/[id]`**: Sepet öğesi quantity günceller (mevcut route'a eklenir).
- **`CartItem`** (`src/components/cart/CartItem.tsx`): − / + butonları eklenir.
- **`PATCH /api/orders/[id]`**: Customer sipariş iptali (mevcut route'a eklenir).
- **`CancelOrderButton`** (`src/components/order/CancelOrderButton.tsx`): Client Component —
  onay dialog'ı + fetch; `/orders/[id]` sayfasına eklenir.

---

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Kullanıcı ad/soyadını güncelleyip sayfayı yenilediğinde değişiklik kalıcıdır.
- **SC-002**: Şifre değiştirme sonrası eski şifreyle giriş başarısız, yeni şifreyle başarılıdır.
- **SC-003**: Sepette quantity +/− ile değiştirince subtotal ve toplam anlık güncellenir;
  navbar badge yeni toplamı yansıtır.
- **SC-004**: Sipariş iptali sonrası `/orders/[id]` sayfasında durum "Cancelled" gösterilir;
  admin panelinde de değişiklik görünür; iptal edilen ürünlerin stok sayısı artmıştır.
- **SC-005**: `npx tsc --noEmit` sıfır hata, `npm run lint` sıfır uyarı.
- **SC-006**: `npm run build` production build başarıyla tamamlanır; tüm yeni route'lar listede görünür.
- **SC-007**: `prisma migrate dev` migration additive'dir — mevcut veri kaybolmaz.

---

## Assumptions

- `bcryptjs` paketi zaten `package.json`'da mevcut (auth servisi kullanıyor); ekstra bağımlılık yok.
- SQLite ile uyumlu migration — `nullable String` alanları SQLite'ta sorunsuz çalışır.
- Sipariş iptali yalnızca `PLACED` durumu için geçerlidir; `PROCESSING`, `SHIPPED`, `DELIVERED`
  durumları iptal edilemez — bu spec kapsamında sadece `PLACED` kontrol edilir.
- Stok iadesi `prisma.$transaction` içinde yapılır; partial update riski yoktur.
- `/settings` sayfası bu spec'te gerçek bir UI'a kavuşur (bildirim tercihleri toggle'ları)
  ancak tercihler DB'ye kaydedilmez (UI-only, sonraki spec); kapsam sadece "Coming soon"'u kaldırmak.
- `email` değiştirme bu spec dışındadır — email uniqueness ve doğrulama akışı ayrı bir spec gerektirir.
- Onay dialog'u için harici UI kütüphanesi kullanılmaz; basit `window.confirm()` veya
  inline React state ile modal yeterlidir.
- `CartContext.setCount()` sepet sayfasında quantity değişiminde çağrılarak badge güncel tutulur;
  ayrı bir `GET /api/cart` çağrısı yapılmaz (optimistic update).
