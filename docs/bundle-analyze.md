# Bundle tahlili (qaysi chunk katta?)

Lighthouse’dagi **“Reduce unused JavaScript”** (~593 KB va hokazo) — bu odatda **butun SPA** yuklangani uchun boshqa sahifalar/modullar kodi ham brauzerga keladi. Qayerdan kelayotganini ko‘rish uchun:

## 1. Treemap yaratish

```bash
npm run analyze
```

Build tugagach brauzerda **`dist/stats.html`** ochiladi (yoki `dist-dev` / `dist-test` — `vite.config` dagi `mode` ga qarab).

- **Treemap** — eng katta kvadratlar eng og‘ir modullar (`react-vendor`, `index-*.js`, …).
- **Gzip / Brotli** hajmi — real tarmoqqa yaqinroq.

## 2. Qo‘lda ochish

Agar brauzer avtomatik ochilmasa:

```bash
open dist/stats.html
# yoki
npx vite preview --port 4173
```

`stats.html` faylini `dist/` ichidan to‘g‘ridan-to‘g‘ri oching.

## 3. Tushuntirish

| Ko‘rinadigan | Ma’nosi |
|--------------|---------|
| `react-vendor` | `manualChunks` bo‘yicha React, Radix, lucide, … |
| `index-*.js` / `WorkModal-*.js` | Asosiy ilova va lazy chunk’lar |
| `node_modules/...` ichida chuqur | Aniq paket (masalan `recharts`) |

**Unused JS** Lighthouse hisobida: sahifada **ishlatilmayotgan** export’lar ham bundle’da bo‘lishi mumkin — treemapda qaysi kutubxona katta ekanini ko‘rasiz, keyin **lazy import** yoki **route split** qilish osonlashadi.

## Texnik

- Plugin: [`rollup-plugin-visualizer`](https://github.com/btd/rollup-plugin-visualizer)
- Faqat `ANALYZE=true` bo‘lganda yoqiladi (oddiy `npm run build` ga ta’sir qilmaydi).
