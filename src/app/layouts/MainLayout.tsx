// src/app/layouts/MainLayout.tsx
import { Outlet, useLocation } from "react-router-dom";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { useMemo, memo } from "react";
import { Toaster } from "@/components/ui/toaster";

// Sahifa nomlarini URL bilan bog‘lab olamiz
const pageTitles: Record<string, string> = {
  "/": "Бош саҳифа",
  "/dashboard": "Бош саҳифа",
  "/organizations": "Ташкилотлар",
  "/employees": "Ходимлар",
  "/chiefs": "Бригадирлар",
  "/objects": "Объектлар",
  "/tasks/work-plan": "Ишлар режаси",
  "/tasks/work-type": "Иш турлари рўйхати",
  "/tasks/works": "Ишлар",
  "/resources": "Ресурслар",
  "/resource-estimates": "Ресурслар сметаси",
  "/finance": "Кирим-чиқим",
  "/permissions": "Рухсатлар",
  "/requests": "Заявкалар",
  "/reports": "Хисоботлар",
  "/contractors": "Контрагентлар",
  "/settings": "Созламалар",
};

const MainLayout = memo(function MainLayout() {
  const location = useLocation();

  // URL bo‘yicha title aniqlaymiz
  const pageTitle = useMemo(() => {
    return pageTitles[location.pathname] || "ERP Тизими";
  }, [location.pathname]);

  return (
    <SidebarProvider>
      <div className=" w-full  min-h-screen flex overflow-x-hidden">
        {/* Sidebar */}
        <AppSidebar />

        {/* Asosiy kontent qismi */}
        <div className="flex flex-1 flex-col">
          {/* Header */}
          <header className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-950">
            <SidebarTrigger />
            <h1 className="text-xl font-semibold">{pageTitle}</h1>
          </header>

          {/* Sahifalar chiqadigan joy */}
          <main className="flex-1 bg-gray-50 dark:bg-gray-900">
            <Outlet />
            <Toaster />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
});

export default MainLayout;
