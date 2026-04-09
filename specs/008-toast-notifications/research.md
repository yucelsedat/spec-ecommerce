# Research: Toast / Notification System

**Feature**: 008-toast-notifications
**Date**: 2026-04-09

---

## Decision 1: 3. Parti Kütüphane vs Sıfırdan Yazım

**Decision**: Sıfırdan React Context + Tailwind ile yazılır. `react-hot-toast`, `sonner`, `react-toastify` kullanılmaz.

**Rationale**:
- Projenin mevcut bundle'ı minimal tutulmalı; spec bunu açıkça belirtmiş
- `react-hot-toast` ~8KB gzip, `react-toastify` ~15KB gzip — ihtiyaç sınırlı olduğu için orantısız
- Proje zaten TailwindCSS + React Context pattern'ına sahip (`CartContext.tsx`); yeni bir kütüphane bu pattern'ı bozmaz ama gereksiz bağımlılık ekler
- Özel animasyon ve `prefers-reduced-motion` desteği kütüphane yapılandırması gerektirmeden Tailwind ile yapılabilir

**Alternatives Considered**:
- `sonner` (Vercel'in toast kütüphanesi): Next.js App Router uyumlu, ~3KB — ama yine de harici bağımlılık; spec sıfırdan yazımı tercih ediyor
- `react-hot-toast`: Popüler, küçük — ama customization Tailwind class'larıyla çelişiyor
- Rejected: Tüm alternatiflerin eklediği bundle maliyeti ve konfigürasyon karmaşıklığı, custom implementasyonun maliyetinden fazla

---

## Decision 2: State Yönetimi — Context API vs Zustand / Jotai

**Decision**: React Context API + `useReducer` kullanılır.

**Rationale**:
- Proje zaten `CartContext.tsx`'te Context API pattern'ı kullanıyor; tutarlılık için aynı yaklaşım
- Toast state'i global ama basit: `ToastItem[]` dizisi + add/remove operasyonları
- `useReducer` `useState` yerine tercih edilir: birden fazla toast'ın eklenmesi/kaldırılması için `prev => [...prev, item]` race condition riski minimize edilir
- Zustand/Jotai yeni bağımlılık ve öğrenme maliyeti; 3 operasyon için orantısız

**Alternatives Considered**:
- `useState` ile basit dizi: Race condition riski var (birden fazla hızlı toast → stale closure)
- Zustand: Context boilerplate'i azaltır ama harici bağımlılık
- Rejected: Context API + useReducer bu kullanım için yeterli ve proje pattern'ıyla uyumlu

---

## Decision 3: Animasyon — CSS Transition vs Framer Motion

**Decision**: Tailwind CSS `transition`, `opacity`, `translate` class'ları kullanılır. Framer Motion eklenmez.

**Rationale**:
- Proje Framer Motion kullanmıyor; bundle artışı ~45KB gzip — kabul edilemez
- Tailwind `transition-all duration-300 ease-in-out` + `opacity-0 translate-y-2` → `opacity-100 translate-y-0` ile yeterli slide-in animasyonu yapılabilir
- `prefers-reduced-motion: reduce` → Tailwind `motion-reduce:transition-none` class'ı ile kolayca kapanır

**Alternatives Considered**:
- CSS `@keyframes`: Tailwind class'larına göre daha verbose; tema değişikliğinde güncellenmesi zor
- Framer Motion `AnimatePresence`: En temiz ama ~45KB gzip maliyet
- Rejected: Tailwind transition yeterli UX sağlıyor, sıfır ek bağımlılık

---

## Decision 4: Toast Kimliği — UUID vs Incrementing ID

**Decision**: `crypto.randomUUID()` ile benzersiz ID üretilir.

**Rationale**:
- Browser API'si; ek bağımlılık gerektirmez
- Next.js 15 App Router ortamında `crypto` global olarak mevcut
- Sıralı integer'lar concurrent toast'larda çakışabilir (closure üzerinden eski değer okunabilir)

**Alternatives Considered**:
- `Date.now()`: Aynı milisaniyede iki toast gelebilir → çakışma riski
- `nanoid`: ~130B ama harici paket; `crypto.randomUUID()` standart ve yeterli
- Rejected: Yerel API en temiz seçenek

---

## Decision 5: Toast Kapanma — `useEffect` Timer vs `setTimeout` in Handler

**Decision**: Her `ToastItem`'a `duration` field'ı eklenir; `Toast` bileşeni `useEffect` ile timer yönetir; `onClose` callback'i `useReducer` dispatch'ini tetikler.

**Rationale**:
- Timer bileşen içinde `useEffect` cleanup'ıyla yönetildiğinde component unmount'ta otomatik temizlenir
- Context içinde global timer tutmak `setInterval`/`clearTimeout` referanslarının yönetimini zorlaştırır
- `useEffect` return değeri (cleanup) React'ın yerleşik memory-leak önleyicisi

**Alternatives Considered**:
- Context içinde `setTimeout` ID'lerini map'te tutmak: Çalışır ama state yönetimi karmaşıklaşır
- Global `setTimeout` without cleanup: Memory leak riski
- Rejected: `useEffect` + cleanup en temiz ve React idiomatic çözüm

---

## Decision 6: Erişilebilirlik — `aria-live` Bölgesi

**Decision**: `ToastContainer` `role="status"` ve `aria-live="polite"` attribute'larıyla render edilir.

**Rationale**:
- `aria-live="polite"`: Ekran okuyucu kullanıcısının mevcut akışını kesmeden bildirimi okur
- `aria-live="assertive"` yalnızca kritik hatalar için uygundur; tüm toast'lar için aşırı agresif
- `role="status"` `aria-live="polite"` ile implicit; ikisi birlikte spec uyumu artırır
- WCAG 2.1 AA uyumu: `aria-live` bölgesi sayfa yüklenmeden önce DOM'da mevcut olmalı (layout'ta render edildiği için ✅)

---

## Resolved NEEDS CLARIFICATION

| Soru | Cevap |
|------|-------|
| Toast max sayısı | 5 (spec tanımlı) |
| Default duration | 3000ms |
| Animasyon tipi | Slide-in bottom-right (translate-y + opacity) |
| Server Component entegrasyonu | Yok — yalnızca Client Component'ler; tüm entegrasyon noktaları zaten `"use client"` |
| Escape tuşu | Toast kapatmaz (navigasyon odağı bozulur); yalnızca X butonu |
| CSS z-index | `z-[9999]` (tüm overlay'ların üstünde) |
| Test stratejisi | Pure-logic unit tests (Jest) — DOM render'ı gerektirmeyen mantık testleri; React Testing Library gerekirse E2E ile desteklenir |
