// src/app/layouts/MainLayout.tsx
import { Outlet, useLocation } from "react-router-dom";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarProvider } from "@/components/ui/sidebar";
import { useMemo, memo } from "react";
import { Toaster } from "@/components/ui/toaster";

// Sahifa nomlarini URL bilan bog'lab olamiz
const pageTitles: Record<string, string> = {
  "/": "Бош саҳифа",
  "/dashboard": "Бош саҳифа",
  "/organizations": "Ташкилотлар",
  "/employees": "Ходимлар",
  "/chiefs": "Бригадирлар",
  "/objects": "Объектлар",
  "/tasks/board": "Ишлар доскаси",
  "/tasks/work-plan": "Ишлар режаси",
  "/tasks/work-types": "Иш турлари рўйхати",
  "/tasks/works": "Ишлар",
  "/tasks/work-categories": "Иш бўлимлари",
  "/resources": "Ресурслар ",
  "/resources?tab=material": "Материаллар",
  "/resources?tab=instrument": "Асбоблар",
  "/resources?tab=technique": "Техника",
  "/resource-estimates": "Ресурслар сметаси",
  "/resource-estimates?tab=all": "Барча ресурслар",
  "/resource-estimates?tab=material": "Материаллар",
  "/resource-estimates?tab=instrument": "Асбоблар",
  "/resource-estimates?tab=technique": "Техника",
  "/resource-estimates?tab=salary": "Машинашхоналар",
  "/resource-estimates?tab=other": "Баъзи ресурслар",
  "/finance": "Кирим-чиқим",
  "/permissions": "Рухсатлар",
  "/requests": "Заявкалар",
  "/requests?t=workrequest": "Иш сўровлари",
  "/requests?t=resourcerequest": "Ресурслар сўрови",
  "/requests?t=moneyrequest": "Пул сўровлари",
  "/requests?t=requestmoneyfromcounterparties": "Контрагентларга пул сўрови",
  "/requests?t=paymoneytocounterparties": "Контрагентларга пул бериш",
  "/reports": "Хисоботлар",
  "/contractors": "Контрагентлар",
  "/settings": "Созламалар",
  "/settings?tab=currency": "Пул турлари",
  "/settings?tab=measurements": "Бирликлар",
  "/settings?tab=tags": "Теглар",
  "/settings?tab=warehouses": "Омборхоналар",
};

const MainLayout = memo(function MainLayout() {
  const location = useLocation();

  // URL bo'yicha title aniqlaymiz (pathname + search params)
  const pageTitle = useMemo(() => {
    // Avval to'liq URL (pathname + search) ni tekshiramiz
    const fullUrl = location.pathname + location.search;
    if (pageTitles[fullUrl]) {
      return pageTitles[fullUrl];
    }
    // Agar to'liq URL topilmasa, faqat pathname ni tekshiramiz
    return pageTitles[location.pathname] || "BuildPro ERP";
  }, [location.pathname, location.search]);

  return (
    <SidebarProvider>
      <div className=" w-full  min-h-screen flex">
        {/* Sidebar */}
        <AppSidebar />

        {/* Asosiy kontent qismi */}
        <div className="flex flex-1 flex-col">
          {/* Header */}
          <header className="flex items-center gap-2 px-4 py-2 bg-white dark:bg-gray-950">
            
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
