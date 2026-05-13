import { lazy, Suspense, type ComponentType, type ReactNode } from "react";

/** Сahifa chunk yuklanguncha — asosiy layout allaqachon ko‘rinadi */
const PageLoader = () => (
  <div className="flex min-h-[50vh] w-full items-center justify-center text-sm text-muted-foreground">
  </div>
);

export function RouteSuspense({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

/**
 * Vite deploy'идан кейин эски `index.html` энди мавжуд бўлмаган chunk файлни сўрайди
 * ва "Failed to fetch dynamically imported module" хатоси чиқади. Шу ҳолатда
 * фойдаланувчига хато ўрнига жим reload кўрсатамиз. Чексиз циклга тушмаслик учун
 * `sessionStorage`да маркер сақлаймиз — қайта урунишда ҳам fail бўлса, хато
 * `RouteErrorBoundary`'га ўтади.
 */
const RELOAD_FLAG = "uyqurilish:chunk-reload";

const isChunkLoadError = (error: unknown): boolean => {
  if (!(error instanceof Error)) return false;
  const message = error.message || "";
  return (
    message.includes("Failed to fetch dynamically imported module") ||
    message.includes("Importing a module script failed") ||
    message.includes("error loading dynamically imported module") ||
    message.includes("Unable to preload CSS")
  );
};

/**
 * Дев'да chunk fail сценарийсини текшириш учун қўлда симуляция.
 *
 * DevTools console'да:
 *   localStorage.setItem("__simulate_chunk_fail", "1")
 * сўнг исталган lazy саҳифа очилса, биринчи `import()` атайлаб fail бўлади
 * ва `lazyWithRetry` reload орқали қутқариб қолиши керак. Reload'дан сўнг флаг
 * автомат тозаланади ва саҳифа нормал юкланади.
 *
 * Барча мумкин кетма-кетликлар учун: `localStorage.setItem("__simulate_chunk_fail", "always")`
 * — бу ҳолда reload'дан кейин ҳам fail қилади, шунда `RouteErrorBoundary`'нинг
 * fallback "Янгиланмоқда…" экрани кўринади. Тестдан сўнг қўлда тозаланг:
 *   localStorage.removeItem("__simulate_chunk_fail")
 */
const consumeSimulationFlag = (): boolean => {
  if (!import.meta.env.DEV) return false;
  if (typeof window === "undefined") return false;
  const flag = window.localStorage.getItem("__simulate_chunk_fail");
  if (!flag) return false;
  if (flag !== "always") {
    window.localStorage.removeItem("__simulate_chunk_fail");
  }
  return true;
};

export function lazyWithRetry<T extends ComponentType<unknown>>(
  importer: () => Promise<{ default: T }>,
) {
  return lazy(async () => {
    try {
      if (consumeSimulationFlag()) {
        throw new Error(
          "Failed to fetch dynamically imported module: simulated chunk failure",
        );
      }
      const mod = await importer();
      if (typeof window !== "undefined") {
        window.sessionStorage.removeItem(RELOAD_FLAG);
      }
      return mod;
    } catch (error) {
      if (
        typeof window !== "undefined" &&
        isChunkLoadError(error) &&
        !window.sessionStorage.getItem(RELOAD_FLAG)
      ) {
        window.sessionStorage.setItem(RELOAD_FLAG, "1");
        window.location.reload();
        // React Suspense'га "ҳали юкланмоқда"ни кўрсатиб туриш учун никога
        // resolve қилмайдиган promise — reload bу promise тугагунча тугатади.
        return await new Promise<{ default: T }>(() => {});
      }
      throw error;
    }
  });
}

export const LazyOrganizationsPage = lazyWithRetry(
  () => import("@/features/organizations/components/OrganizationsPage"),
);
export const LazyAdminsPage = lazyWithRetry(
  () => import("@/features/admins/components/AdminsPage"),
);
export const LazyTariffsPage = lazyWithRetry(
  () => import("@/features/tariffs/components/TariffsPage"),
);
export const LazyObjectsPage = lazyWithRetry(
  () => import("@/features/objects/components/ObjectsPage"),
);
export const LazyBuildingDetailPage = lazyWithRetry(
  () => import("@/features/objects/components/BuildingDetailPage"),
);
export const LazyBuildingSectionDetailPage = lazyWithRetry(
  () => import("@/features/objects/components/BuildingSectionDetailPage"),
);
export const LazyEmployeesPage = lazyWithRetry(
  () => import("@/features/employees/components/EmployeesPage"),
);
export const LazyChiefsPage = lazyWithRetry(
  () => import("@/features/chiefs/components/ChiefsPage"),
);
export const LazyChiefsDetailPage = lazyWithRetry(
  () => import("@/features/chiefs/components/ChiefDetailPage"),
);
export const LazyTasksBoardPage = lazyWithRetry(
  () => import("@/features/tasks/pages/board/components/TasksBoardPage"),
);
export const LazyResourceBoardPage = lazyWithRetry(() =>
  import("@/features/resources/pages/resourceBoardPage").then((m) => ({
    default: m.ResourceBoardPage,
  })),
);
export const LazyRequestMoneyPage = lazyWithRetry(
  () => import("@/features/requestMoney/components/RequestMoney"),
);
export const LazyWorksPage = lazyWithRetry(
  () => import("@/features/tasks/pages/works/components/WorksPage"),
);
export const LazyWorkPlan = lazyWithRetry(
  () => import("@/features/tasks/pages/work-plan/components/WorkPlan"),
);
export const LazyWorkTypesPage = lazyWithRetry(
  () => import("@/features/tasks/pages/work-type/components/WorkTypesPage"),
);
export const LazyWorkCategoriesPage = lazyWithRetry(
  () =>
    import("@/features/tasks/pages/work-categories/components/WorkCategoriesPage"),
);
export const LazyResourcesPage = lazyWithRetry(
  () => import("@/features/resources/components/ResourcesPage"),
);
export const LazyFinancePage = lazyWithRetry(
  () => import("@/features/finance/components/FinancePage"),
);
export const LazyStaffsPage = lazyWithRetry(
  () => import("@/features/accountants/components/StaffsPage"),
);
export const LazyPermissionsPage = lazyWithRetry(
  () => import("@/features/permissions/components/PermissionsPage"),
);
export const LazyReportsPage = lazyWithRetry(
  () => import("@/features/reports/components/ReportsPage"),
);
export const LazyContractorsPage = lazyWithRetry(
  () => import("@/features/contractors/components/ContractorsPage"),
);
export const LazyContractorDetailPage = lazyWithRetry(
  () => import("@/features/contractors/components/ContractorDetailPage"),
);
export const LazySettingsPage = lazyWithRetry(
  () => import("@/features/settings/components/SettingsPage"),
);
export const LazyInventoryHistoryPage = lazyWithRetry(
  () => import("@/features/inventory-history/components/InventoryHistoryPage"),
);
export const LazyLoginPage = lazyWithRetry(
  () => import("@/features/auth/components/LoginPage"),
);
