import { createBrowserRouter, Navigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout";
import AuthLayout from "../layouts/AuthLayout";

import {
  ContractorsPage,
  EmployeesPage,
  FinancePage,
  LoginPage,
  ObjectsPage,
  PermissionsPage,
  ProtectedRoute,
  ReportsPage,
  RequestsPage,
  ResourceEstimatesPage,
  ResourcesPage,
  SettingsPage,
  TasksPage,
  WorkPlan,
  WorkTypesPage,
} from "../../features/index";

export const router = createBrowserRouter([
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
        element: <MainLayout />,
        children: [
          { 
            index: true, 
            element: <Navigate to="/employees" replace /> 
          },
          { path: "objects", element: <ObjectsPage /> },
          { path: "employees", element: <EmployeesPage /> },
          { path: "tasks", element: <TasksPage /> },
          { path: "tasks/work-plan", element: <WorkPlan /> },
          { path: "tasks/work-type", element: <WorkTypesPage /> },
          { path: "resources", element: <ResourcesPage /> },
          { path: "resource-estimates", element: <ResourceEstimatesPage /> },
          { path: "finance", element: <FinancePage /> },
          { path: "permissions", element: <PermissionsPage /> },
          { path: "requests", element: <RequestsPage /> },
          { path: "reports", element: <ReportsPage /> },
          { path: "contractors", element: <ContractorsPage /> },
          { path: "settings", element: <SettingsPage /> },
        ],
      },
    ],
  },
]);
