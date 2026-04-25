import { createBrowserRouter } from "react-router-dom";
import RouteErrorBoundary from "./RouteErrorBoundary";
import MainLayout from "../layouts/MainLayout";
import AuthLayout from "../layouts/AuthLayout";
import { BoardHeaderProvider } from "@/features/tasks/pages/board/context/BoardHeaderContext";

import ProtectedRoute from "@/components/common/protected-route";
import HomeRedirect from "@/components/common/home-redirect";
import {
  RouteSuspense,
  LazyOrganizationsPage,
  LazyAdminsPage,
  LazyTariffsPage,
  LazyObjectsPage,
  LazyBuildingDetailPage,
  LazyBuildingSectionDetailPage,
  LazyEmployeesPage,
  LazyChiefsPage,
  LazyChiefsDetailPage,
  LazyTasksBoardPage,
  LazyResourceBoardPage,
  LazyRequestMoneyPage,
  LazyWorksPage,
  LazyWorkPlan,
  LazyWorkTypesPage,
  LazyWorkCategoriesPage,
  LazyResourcesPage,
  LazyFinancePage,
  LazyStaffsPage,
  LazyPermissionsPage,
  LazyReportsPage,
  LazyContractorsPage,
  LazyContractorDetailPage,
  LazySettingsPage,
  LazyInventoryHistoryPage,
  LazyLoginPage,
} from "./lazyPages";

// Vite avtomatik BASE_URL o'zgaruvchisini yaratadi (vite.config.ts dagi base dan)
// Development server'da "/", build jarayonida "/dev/" yoki "/test/" bo'ladi
const basename = import.meta.env.BASE_URL || "/";

export const router = createBrowserRouter(
  [
    {
      path: "/auth",
      element: <AuthLayout />,
      errorElement: <RouteErrorBoundary />,
      children: [
        {
          index: true,
          element: (
            <RouteSuspense>
              <LazyLoginPage />
            </RouteSuspense>
          ),
        },
      ],
    },

    {
      path: "/",
      element: <ProtectedRoute />,
      errorElement: <RouteErrorBoundary />,
      children: [
        {
          element: (
            <BoardHeaderProvider>
              <MainLayout />
            </BoardHeaderProvider>
          ),
          children: [
            {
              index: true,
              element: <HomeRedirect />,
            },
            {
              path: "organizations",
              element: (
                <RouteSuspense>
                  <LazyOrganizationsPage />
                </RouteSuspense>
              ),
            },
            {
              path: "admins",
              element: (
                <RouteSuspense>
                  <LazyAdminsPage />
                </RouteSuspense>
              ),
            },
            {
              path: "tariffs",
              element: (
                <RouteSuspense>
                  <LazyTariffsPage />
                </RouteSuspense>
              ),
            },
            {
              path: "objects",
              element: (
                <RouteSuspense>
                  <LazyObjectsPage />
                </RouteSuspense>
              ),
            },
            {
              path: "objects/:id",
              element: (
                <RouteSuspense>
                  <LazyBuildingDetailPage />
                </RouteSuspense>
              ),
            },
            {
              path: "objects/:id/sections/:sectionId",
              element: (
                <RouteSuspense>
                  <LazyBuildingSectionDetailPage />
                </RouteSuspense>
              ),
            },
            {
              path: "employees",
              element: (
                <RouteSuspense>
                  <LazyEmployeesPage />
                </RouteSuspense>
              ),
            },
            {
              path: "chiefs",
              element: (
                <RouteSuspense>
                  <LazyChiefsPage />
                </RouteSuspense>
              ),
            },
            {
              path: "chiefs/:id",
              element: (
                <RouteSuspense>
                  <LazyChiefsDetailPage />
                </RouteSuspense>
              ),
            },
            {
              path: "tasks/board",
              element: (
                <RouteSuspense>
                  <LazyTasksBoardPage />
                </RouteSuspense>
              ),
            },
            {
              path: "resource-board",
              element: (
                <RouteSuspense>
                  <LazyResourceBoardPage />
                </RouteSuspense>
              ),
            },
            {
              path: "request-money",
              element: (
                <RouteSuspense>
                  <LazyRequestMoneyPage />
                </RouteSuspense>
              ),
            },
            {
              path: "tasks/works",
              element: (
                <RouteSuspense>
                  <LazyWorksPage />
                </RouteSuspense>
              ),
            },
            {
              path: "tasks/work-plan",
              element: (
                <RouteSuspense>
                  <LazyWorkPlan />
                </RouteSuspense>
              ),
            },
            {
              path: "tasks/work-types",
              element: (
                <RouteSuspense>
                  <LazyWorkTypesPage />
                </RouteSuspense>
              ),
            },
            {
              path: "tasks/work-categories",
              element: (
                <RouteSuspense>
                  <LazyWorkCategoriesPage />
                </RouteSuspense>
              ),
            },
            {
              path: "resources",
              element: (
                <RouteSuspense>
                  <LazyResourcesPage />
                </RouteSuspense>
              ),
            },
            {
              path: "finance",
              element: (
                <RouteSuspense>
                  <LazyFinancePage />
                </RouteSuspense>
              ),
            },
            {
              path: "accountants",
              element: (
                <RouteSuspense>
                  <LazyStaffsPage />
                </RouteSuspense>
              ),
            },
            {
              path: "permissions",
              element: (
                <RouteSuspense>
                  <LazyPermissionsPage />
                </RouteSuspense>
              ),
            },
            {
              path: "reports",
              element: (
                <RouteSuspense>
                  <LazyReportsPage />
                </RouteSuspense>
              ),
            },
            {
              path: "contractors",
              element: (
                <RouteSuspense>
                  <LazyContractorsPage />
                </RouteSuspense>
              ),
            },
            {
              path: "contractors/:id",
              element: (
                <RouteSuspense>
                  <LazyContractorDetailPage />
                </RouteSuspense>
              ),
            },
            {
              path: "settings",
              element: (
                <RouteSuspense>
                  <LazySettingsPage />
                </RouteSuspense>
              ),
            },
            {
              path: "inventory-history",
              element: (
                <RouteSuspense>
                  <LazyInventoryHistoryPage />
                </RouteSuspense>
              ),
            },
          ],
        },
      ],
    },
  ],
  {
    basename: basename,
  },
);
