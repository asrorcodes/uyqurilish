import { createBrowserRouter } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import AuthLayout from "../layouts/AuthLayout";
import { BoardHeaderProvider } from "@/features/tasks/pages/board/context/BoardHeaderContext";

import {
  ContractorsPage,
  ContractorDetailPage,
  EmployeesPage,
  FinancePage,
  LoginPage,
  ObjectsPage,
  BuildingDetailPage,
  BuildingSectionDetailPage,
  PermissionsPage,
  ProtectedRoute,
  ReportsPage,
  ResourcesPage,
  ResourceBoardPage,
  RequestMoneyPage,
  SettingsPage,
  TasksBoardPage,
  WorkPlan,
  WorkTypesPage,
  WorkCategoriesPage,
  WorksPage,
  ChiefsPage,
  ChiefsDetailPage,
  OrganizationsPage,
  AdminsPage,
  TariffsPage,
  StaffsPage,
  InventarTarixiPage,
} from "../../features/index";
import HomeRedirect from "@/components/common/HomeRedirect";

// Vite avtomatik BASE_URL o'zgaruvchisini yaratadi (vite.config.ts dagi base dan)
// Development server'da "/", build jarayonida "/dev/" yoki "/test/" bo'ladi
const basename = import.meta.env.BASE_URL || "/";

export const router = createBrowserRouter(
  [
    {
      path: "/auth",
      element: <AuthLayout />,
      children: [{ index: true, element: <LoginPage /> }],
    },

    {
      path: "/",
      element: <ProtectedRoute />,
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
            { path: "organizations", element: <OrganizationsPage /> },
            { path: "admins", element: <AdminsPage /> },
            { path: "tariffs", element: <TariffsPage /> },
            { path: "objects", element: <ObjectsPage /> },
            { path: "objects/:id", element: <BuildingDetailPage /> },
            {
              path: "objects/:id/sections/:sectionId",
              element: <BuildingSectionDetailPage />,
            },
            { path: "employees", element: <EmployeesPage /> },
            { path: "chiefs", element: <ChiefsPage /> },
            { path: "chiefs/:id", element: <ChiefsDetailPage /> },
            { path: "tasks/board", element: <TasksBoardPage /> },
            { path: "resource-board", element: <ResourceBoardPage /> },
            { path: "request-money", element: <RequestMoneyPage /> },
            { path: "tasks/works", element: <WorksPage /> },
            { path: "tasks/work-plan", element: <WorkPlan /> },
            { path: "tasks/work-types", element: <WorkTypesPage /> },
            { path: "tasks/work-categories", element: <WorkCategoriesPage /> },
            { path: "resources", element: <ResourcesPage /> },
            { path: "finance", element: <FinancePage /> },
            { path: "accountants", element: <StaffsPage /> },
            { path: "permissions", element: <PermissionsPage /> },
            { path: "reports", element: <ReportsPage /> },
            { path: "contractors", element: <ContractorsPage /> },
            { path: "contractors/:id", element: <ContractorDetailPage /> },
            { path: "settings", element: <SettingsPage /> },
            { path: "inventory-history", element: <InventarTarixiPage /> },
          ],
        },
      ],
    },
  ],
  {
    basename: basename,
  },
);
