# Board modallari (Tasks board modals)

Барча доска модаллари шу папкада. Компонентлар рутида (`components/`) дубликат модал файллар йўқ — фақат `components/modals/` ичида.

All board-related modals live here. No duplicate modal files in `components/` root — use this folder only.

## Структура (Structure)

| Модал | Изоҳ |
|-------|------|
| **WorkModal** | "Shell" – `mode` га қараб MoveToProgress / Warehouseman / Edit / ViewCreated модалларини кўрсатади |
| **MoveToProgressModal** | CREATED → IN_PROGRESS (ишни жараёнга олиш) |
| **WarehousemanBoardModal** | Омборчи роли учун иш кўриш/таҳрирлаш |
| **EditWorkOrderModal** | IN_PROGRESS / FINISHED ишни таҳрирлаш (ресурслар, тўлов, ҳисобот) |
| **ViewCreatedWorkModal** | CREATED ишни кўриш; жадвалда қатор босилганда ҳам очилади |
| **CreateWorkModal** | Янги иш яратиш |
| **RequestMoneyModal** | Танланган ишлар учун пул сўраш |
| **ReturnResourceDialog** | Ресурс қайтариш диалоги (EditWorkOrderModal, WarehousemanBoardModal ичида) |
| **EditWorkOrderModalHeader** | EditWorkOrderModal сарлавҳаси (статус, пул бериш) |

## Импорт (Imports)

Компонентлардан (масалан `TasksBoardPage`, `WorksTable`):

```ts
// From components (e.g. TasksBoardPage, WorksTable)
import { WorkModal, CreateWorkModal, RequestMoneyModal, ViewCreatedWorkModal } from "./modals";
```

Hookлардан (масалан `useWorkModal`):

```ts
// From board hooks (e.g. useWorkModal) — type only
import type { WorkModalMode } from "../components/modals/WorkModal";
```

## Бошқа компонентлар билан алоқа

- **TasksBoardPage** – WorkModal, CreateWorkModal, RequestMoneyModal очилади.
- **WorksTable** – ViewCreatedWorkModal (қатор босилганда).
- **ResourcesSection, HistorySection, FilesSection, DetailsSidebar, PrePaymentsSection** – `../` (components) да; модаллар уларни `../ResourcesSection` каби чақиради.
