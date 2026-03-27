import { lazy, Suspense, type ReactNode } from "react";

/** Sahifa chunk yuklanguncha — asosiy layout allaqachon ko‘rinadi */
const PageLoader = () => (
  <div className="flex min-h-[50vh] w-full items-center justify-center text-sm text-muted-foreground">
    Юкланмоқда...
  </div>
);

export function RouteSuspense({ children }: { children: ReactNode }) {
  return <Suspense fallback={<PageLoader />}>{children}</Suspense>;
}

export const LazyOrganizationsPage = lazy(
  () => import("@/features/organizations/components/OrganizationsPage"),
);
export const LazyAdminsPage = lazy(
  () => import("@/features/admins/components/AdminsPage"),
);
export const LazyTariffsPage = lazy(
  () => import("@/features/tariffs/components/TariffsPage"),
);
export const LazyObjectsPage = lazy(
  () => import("@/features/objects/components/ObjectsPage"),
);
export const LazyBuildingDetailPage = lazy(
  () => import("@/features/objects/components/BuildingDetailPage"),
);
export const LazyBuildingSectionDetailPage = lazy(
  () => import("@/features/objects/components/BuildingSectionDetailPage"),
);
export const LazyEmployeesPage = lazy(
  () => import("@/features/employees/components/EmployeesPage"),
);
export const LazyChiefsPage = lazy(
  () => import("@/features/chiefs/components/ChiefsPage"),
);
export const LazyChiefsDetailPage = lazy(
  () => import("@/features/chiefs/components/ChiefDetailPage"),
);
export const LazyTasksBoardPage = lazy(
  () => import("@/features/tasks/pages/board/components/TasksBoardPage"),
);
export const LazyResourceBoardPage = lazy(() =>
  import("@/features/resources/pages/resourceBoardPage").then((m) => ({
    default: m.ResourceBoardPage,
  })),
);
export const LazyRequestMoneyPage = lazy(
  () => import("@/features/requestMoney/components/RequestMoney"),
);
export const LazyWorksPage = lazy(
  () => import("@/features/tasks/pages/works/components/WorksPage"),
);
export const LazyWorkPlan = lazy(
  () => import("@/features/tasks/pages/work-plan/components/WorkPlan"),
);
export const LazyWorkTypesPage = lazy(
  () => import("@/features/tasks/pages/work-type/components/WorkTypesPage"),
);
export const LazyWorkCategoriesPage = lazy(
  () =>
    import("@/features/tasks/pages/work-categories/components/WorkCategoriesPage"),
);
export const LazyResourcesPage = lazy(
  () => import("@/features/resources/components/ResourcesPage"),
);
export const LazyFinancePage = lazy(
  () => import("@/features/finance/components/FinancePage"),
);
export const LazyStaffsPage = lazy(
  () => import("@/features/accountants/components/StaffsPage"),
);
export const LazyPermissionsPage = lazy(
  () => import("@/features/permissions/components/PermissionsPage"),
);
export const LazyReportsPage = lazy(
  () => import("@/features/reports/components/ReportsPage"),
);
export const LazyContractorsPage = lazy(
  () => import("@/features/contractors/components/ContractorsPage"),
);
export const LazyContractorDetailPage = lazy(
  () => import("@/features/contractors/components/ContractorDetailPage"),
);
export const LazySettingsPage = lazy(
  () => import("@/features/settings/components/SettingsPage"),
);
export const LazyInventoryHistoryPage = lazy(
  () => import("@/features/inventory-history/components/InventoryHistoryPage"),
);
export const LazyLoginPage = lazy(
  () => import("@/features/auth/components/LoginPage"),
);
