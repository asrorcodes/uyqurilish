// src/shared/config/routePermissions.ts
// Har bir route uchun qaysi role'lar ruxsati borligini belgilash

export type RoleType = 
  | "ADMIN"
  | "PTO"
  | "ACCOUNTANT"
  | "FOREMAN"
  | "SUPPLIER"
  | "CHIEF"
  | "WAREHOUSEMAN";

// Route permission konfiguratsiyasi
// ADMIN - barcha sahifalarga kiroladi (kod ichida avtomatik tekshiriladi)
// 
// PTO - objects, barcha ishlar sahifasiga, resource-estimates, requests, finance
// ACCOUNTANT - finance, requests, contractors, reports, resource-estimates, employees
// FOREMAN - requests, barcha ishlar sahifasiga, finance, resource-estimates, chiefs, reports
// SUPPLIER - requests, contractors, finance, resource-estimates
// CHIEF - /tasks/works, resources, finance, requests
// WAREHOUSEMAN - resources
export const routePermissions: Record<string, RoleType[]> = {
  // Ходимлар
  "/employees": ["ADMIN", "ACCOUNTANT"],
  
  // Бригадирлар
  "/chiefs": ["ADMIN", "FOREMAN"],
  
  // Объектлар
  "/objects": ["ADMIN", "PTO"],
  
  // Ишлар
  "/tasks/works": ["ADMIN", "PTO", "FOREMAN", "CHIEF"],
  "/tasks/work-plan": ["ADMIN", "PTO", "FOREMAN", "CHIEF"],
  "/tasks/work-types": ["ADMIN", "PTO", "FOREMAN", "CHIEF"],
  "/tasks/work-categories": ["ADMIN", "PTO", "FOREMAN", "CHIEF"],
  
  // Ресурслар
  "/resources": ["ADMIN", "WAREHOUSEMAN", "CHIEF", "FOREMAN", "SUPPLIER"],
  
  // Ресурслар сметаси
  "/resource-estimates": ["ADMIN", "PTO", "ACCOUNTANT", "FOREMAN", "SUPPLIER", "CHIEF"],
  
  // Кирим-чиқим
  "/finance": ["ADMIN", "PTO", "ACCOUNTANT", "FOREMAN", "SUPPLIER", "CHIEF"],
  
  // Рухсатлар
  "/permissions": ["ADMIN"],
  
  // Заявкалар
  "/requests": ["ADMIN", "PTO", "ACCOUNTANT", "FOREMAN", "SUPPLIER", "CHIEF"],
  
  // Хисоботлар
  "/reports": ["ADMIN", "ACCOUNTANT", "FOREMAN"],
  
  // Контрагентлар
  "/contractors": ["ADMIN", "ACCOUNTANT", "SUPPLIER"],
  
  // Созламалар
  "/settings": ["ADMIN"],
};

/**
 * Route uchun role tekshiruv funksiyasi
 * @param route - Route path (masalan: "/employees")
 * @param userRoles - User'ning role'lari
 * @returns true - agar user'da route uchun ruxsat bo'lsa
 */
export const hasRoutePermission = (
  route: string,
  userRoles: string[]
): boolean => {
  // Admin har doim hamma route'larga kira oladi
  if (userRoles.includes("ADMIN")) {
    return true;
  }

  // Route uchun ruxsatlar ro'yxati
  const allowedRoles = routePermissions[route];
  
  // Agar route uchun ruxsatlar belgilanmagan bo'lsa, hamma uchun ochiq
  if (!allowedRoles || allowedRoles.length === 0) {
    return true;
  }

  // User'ning role'laridan hech bo'lmaganda bittasi route uchun ruxsatli bo'lsa
  return userRoles.some((role) => 
    allowedRoles.includes(role as RoleType)
  );
};

/**
 * Sidebar menu item'larni role'ga qarab filtrlash
 */
export const filterMenuItemsByRole = <T extends { url: string }>(
  items: T[],
  userRoles: string[]
): T[] => {
  return items.filter((item) => hasRoutePermission(item.url, userRoles));
};

/**
 * User'ning birinchi ruxsatli sahifasini topish
 * @param userRoles - User'ning role'lari
 * @param routes - Tekshiriladigan route'lar ro'yxati (default: barcha route'lar)
 * @returns Birinchi ruxsatli sahifa path'i yoki null
 */
export const getFirstAllowedRoute = (
  userRoles: string[],
  routes?: string[]
): string | null => {
  // Agar route'lar ro'yxati berilmagan bo'lsa, barcha route'larni olamiz
  const routesToCheck = routes || Object.keys(routePermissions);
  
  // Admin uchun birinchi ruxsatli sahifani qaytarish (default: /employees)
  if (userRoles.includes("ADMIN")) {
    return routesToCheck.find(route => hasRoutePermission(route, userRoles)) || "/employees";
  }
  
  // User'ning role'i uchun birinchi ruxsatli sahifani topish
  for (const route of routesToCheck) {
    if (hasRoutePermission(route, userRoles)) {
      return route;
    }
  }
  
  // Agar hech qanday ruxsatli sahifa topilmasa, null qaytarish
  return null;
};

