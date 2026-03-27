# Performance — deploy, o‘lchash, frontend

## 1. Tarmoq va deploy (CDN / cache)

Frontend build (`dist/`) uchun server tomonda:

| Maqsad | Tavsiya |
|--------|---------|
| **Statik asset** (`*.js`, `*.css`, `*.woff2`, rasmlar) | Uzoq `Cache-Control` (masalan `immutable` + hash nomli fayllar uchun yil) — Vite build fayllari hash bilan chiqadi |
| **`index.html`** | Qisqa cache yoki `no-cache` — yangi deploy darhol ko‘rinsin |
| **Siqish** | `gzip` / `brotli` (nginx `gzip_static`, CDN default) |
| **CDN** | Foydalanuvchiga yaqin edge — RTT kamayadi |

Bu loyiha `VITE_API_URL` orqali API ga ulanadi; WebSocket URL ham shu bazadan hisoblanadi (`hooks.ts`).

## 2. Bundle tahlili

```bash
npm run analyze
```

Treemap: `dist/stats.html`. Batafsil: [bundle-analyze.md](./bundle-analyze.md).

## 3. React Profiler (komponent qayeri sekin?)

1. React DevTools o‘rnating.
2. **Profiler** tab → **Record** → sahifada harakat (filtr, scroll, modal).
3. **Flamegraph** / **Ranked** — eng uzoq render vaqtiga ega komponentlar.
4. **Commit** soni ko‘p bo‘lsa — keraksiz `setState` / kontekst yangilanishini qidirish.

## 4. Chrome Performance

1. DevTools → **Performance** → Record.
2. **Main** thread: uzun “Scripting” / “Layout” → forced reflow yoki og‘ir JS.
3. **Network** — API va asset yuklash ketma-ketligi.

## 5. Frontendda qilingan optimizatsiyalar (eslatma)

- **Router**: sahifalar `React.lazy` + `Suspense` (`src/app/router/lazyPages.tsx`).
- **Board ma’lumoti** (`useBoardDataQuery`): `staleTime` / `gcTime`; filtrlar uchun **cache kaliti** — `apiParams` (ID massivlari tartiblangan, `search` trim qilingan). **`keepPreviousData` ishlatilmaydi** — filtr o‘zgarganda eski ro‘yxat ko‘rinib qolmasin; yangi so‘rov `isLoading` / spinner bilan.
- **Kanban yuklanishi**: **Яратилди**, **Жараёнда**, **Якунланди** — uchta alohida **`useInfiniteQuery`** (oldingi bitta “active” o‘rniga); tez javob bergan ustun darhol to‘ldiriladi, sekinlari o‘z `KanbanColumn` loader’ida. **Kategoriyalar** alohida `useQuery` — kanban qatorini bloklamaydi. Sahifada **to‘liq ekran** `BoardLoadingState` yo‘q; **umumiy xato** faqat uchala asosiy so‘rov ham muvaffaqiyatsiz bo‘lsa (`BoardErrorState`). Filtr yangilanishi **BoardFilters** dagi `isFetching` indikatori orqali ko‘rinadi.
- **Kanban**: drag `dragover` ichida layout o‘qishlar `requestAnimationFrame` bilan cheklangan.
- **Rasmlar**: mos joylarda `loading="lazy"`.

## 6. Kanban virtualizatsiya

Ko‘p kartochka + HTML5 drag bir vaqtda murakkab: scroll oralig‘idagi DOM yo‘q bo‘lsa, drag holati buzilishi mumkin. Keyingi bosqich sifatida **@dnd-kit** yoki shunga o‘xshash yechim bilan virtual ro‘yxatni ko‘rib chiqish mumkin.

## 7. Ish reja (`WorkPlan` / `useWorksRequired`)

- **Filtr kaliti**: `worksRequiredFiltersStableKey` — ID massivlari tartiblangan, `search` trim qilingan (`useWorkPlan.ts`).
- **Asosiy ro‘yxat**: **`useInfiniteQuery`** (`infiniteScroll: true`) + **`useQuery`** (`infiniteScroll: false`) — `workPlanQueryKeys`, `staleTime` / `gcTime`, CRUD dan keyin **`invalidateQueries(workPlanQueryKeys.all)`** (board `boardDataKeys` bilan bir xil yondashuv).
- **Resurs turlari** va **ish birliklari**: `useQuery` (`resourceTypes`, `workTypeUnits`) — sahifadan chiqib kirganda qayta yuklash kamayadi.
- **`getResources` / `fetchWorkById`**: `useCallback` — `useWorkPlanData` dagi `loadChildren` ortiqcha qayta yaratilmaydi.
- **Qidiruv**: `@/hooks/useDebounce` — API ga **400ms** kechikish bilan (`search` lokal input o‘zgaradi, so‘rov kamayadi).
- **Infinite scroll observer**: `IntersectionObserver` — holat **`ref`** orqali, `works.length` dependency yo‘q; footer **`infiniteFooterVisible`** bilan ulanadi.
- **`useWorkPlanData`**: serverdan kelgan `works` bilan **id bo‘yicha merge** — ochilgan bolalar (lazy `loadChildren`) va `isModified` / `isFavorite` saqlanadi.
- **`loadChildren`**: `useCallback(..., [getResources, start, end])` — sana filtri o‘zgarganda to‘g‘ri parametrlar.
- **UI**: `WorkPlanFilters` — **`React.memo`**; `DataTree` — **`optimizeOffscreenRows`** (`content-visibility: auto`); dialoglar — **`React.lazy` + `Suspense`**; `modifiedRows` — **`useMemo` → massiv**; `handleExport` / `handleSubmit` / `handleEditWork` — **`useCallback`**.
