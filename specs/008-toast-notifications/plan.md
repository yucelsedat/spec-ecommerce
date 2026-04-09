# Implementation Plan: Toast / Notification System

**Branch**: `008-toast-notifications` | **Date**: 2026-04-09 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `/specs/008-toast-notifications/spec.md`

---

## Summary

Uygulama genelinde dağınık inline hata/başarı mesajları (`text-red-600`, `text-green-600`, `setTimeout` + state) merkezi bir toast altyapısıyla değiştirilir. React Context API üzerinde sıfırdan yazılan `ToastProvider` + `useToast` hook'u, 007-design-system token'larını kullanan `Toast` + `ToastContainer` bileşenleriyle birleşir. 3. parti kütüphane kullanılmaz. Etkilenen bileşenler: `AddToCartButton`, `ProfileForm`, `PasswordForm`, `CancelOrderButton`, `OrderStatusForm`, `AdminUserTable`.

---

## Technical Context

**Language/Version**: TypeScript 5.x (strict mode), Node.js 20.x LTS
**Primary Dependencies**: Next.js 15 App Router, React 18 (Context API, hooks), TailwindCSS 3.x (007 token'ları), iron-session
**Storage**: N/A — saf UI değişiklikleri, veritabanı erişimi yok
**Testing**: Jest + React Testing Library (unit), Playwright (E2E, isteğe bağlı)
**Target Platform**: Browser (SSR + CSR — Next.js App Router hibrit)
**Project Type**: Web application (Next.js e-commerce)
**Performance Goals**: Toast render < 16ms (single RAF); animasyon 60fps; bundle artışı < 5KB gzip
**Constraints**: Sıfır 3. parti bağımlılık; `prefers-reduced-motion` desteği; `aria-live="polite"` erişilebilirlik; maksimum 5 eşzamanlı toast
**Scale/Scope**: 10 bileşen entegrasyon noktası; 3 yeni dosya (Toast, ToastContainer, ToastContext)

---

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Gate | Status | Notlar |
|------|--------|--------|
| **I. Code Quality** — strict TS, no `any`, service layer | ✅ PASS | Toast sistemi UI katmanında; `any` kullanılmayacak; Context API service layer değil, UI state yönetimi |
| **II. Testing Standards** — happy path + error + boundary | ✅ PASS | `useToast` hook, Toast bileşeni ve entegrasyon noktaları test edilecek |
| **III. UX Consistency** — loading + error state, design system | ✅ PASS | 007 token'ları zorunlu; inline hata metleri kaldırılıyor → tutarlılık artar |
| **IV. Performance** — minimize re-renders | ✅ PASS | `useCallback` ile `showToast` memoize; toast state değişimi yalnızca container'ı etkiler |
| **V. Security** — input validation, no sensitive fields | ✅ PASS | Toast mesajları UI-only; API verisinden gelmiyor doğrudan; XSS riski yok (React escaping) |
| **VI. Database Integrity** | ✅ N/A | Veritabanı değişikliği yok |

**Complexity Tracking**: Complexity violation yok. Toast sistemi tek bir Context modülüyle çözülüyor.

---

## Project Structure

### Documentation (this feature)

```text
specs/008-toast-notifications/
├── plan.md              # This file
├── research.md          # Phase 0 output
├── data-model.md        # Phase 1 output
├── quickstart.md        # Phase 1 output
└── tasks.md             # Phase 2 output (/speckit-tasks)
```

### Source Code (repository root)

```text
src/
├── context/
│   ├── CartContext.tsx          (mevcut)
│   └── ToastContext.tsx         (YENİ — Provider + useToast hook)
├── components/
│   ├── ui/
│   │   ├── Toast.tsx            (YENİ — tek toast bileşeni)
│   │   ├── ToastContainer.tsx   (YENİ — stack wrapper, aria-live)
│   │   ├── Badge.tsx            (mevcut)
│   │   └── Button.tsx           (mevcut)
│   ├── product/
│   │   └── AddToCartButton.tsx  (MODIFY — showToast entegrasyonu)
│   ├── profile/
│   │   ├── ProfileForm.tsx      (MODIFY — setTimeout + inline state → toast)
│   │   └── PasswordForm.tsx     (MODIFY — inline state → toast)
│   ├── order/
│   │   └── CancelOrderButton.tsx (MODIFY — inline error → toast)
│   └── admin/
│       ├── OrderStatusForm.tsx  (MODIFY — inline error → toast)
│       └── AdminUserTable.tsx   (MODIFY — inline "Failed" → toast)
└── app/
    └── layout.tsx               (MODIFY — ToastProvider + ToastContainer)

tests/
└── unit/
    └── toast/                   (YENİ — hook ve bileşen testleri)
        ├── useToast.test.ts
        └── toast-logic.test.ts
```

**Structure Decision**: Mevcut `src/context/` dizini pattern'ı takip edilir (`CartContext.tsx` örnek alınır). UI bileşenleri `src/components/ui/`'ya eklenir. Test dosyaları `tests/unit/toast/` altında tutulur.
