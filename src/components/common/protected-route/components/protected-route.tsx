import { useEffect, useRef } from "react";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { hasRoutePermission, getFirstAllowedRoute } from "@/shared/config/routePermissions";

const HYDRATION_TIMEOUT_MS = 500;

export default function ProtectedRoute() {
  const { accessToken, user, _hasHydrated } = useAuthStore();
  const location = useLocation();
  const fallbackDone = useRef(false);

  // Agar onRehydrateStorage hech chaqilmasa (ba’zi muhitlarda) — timeout dan keyin blokni olib tashlaymiz
  useEffect(() => {
    if (_hasHydrated || fallbackDone.current) return;
    const t = setTimeout(() => {
      if (useAuthStore.getState()._hasHydrated) return;
      fallbackDone.current = true;
      useAuthStore.setState({ _hasHydrated: true });
    }, HYDRATION_TIMEOUT_MS);
    return () => clearTimeout(t);
  }, [_hasHydrated]);

  // Persist (localStorage) yuklanmaguncha kutamiz — aks holda refresh token bor bo‘lsa ham /auth ga tushadi
  if (!_hasHydrated) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-[#635bff] border-t-transparent" />
      </div>
    );
  }

  // Agar login bo'lmagan bo'lsa — /auth sahifasiga yuboramiz
  if (!accessToken) {
    return <Navigate to="/auth" replace />;
  }

  // Agar user ma'lumotlari yo'q bo'lsa
  if (!user || !user.roles || user.roles.length === 0) {
    return <Navigate to="/auth" replace />;
  }

  // Route uchun role-based permission tekshiruvi
  const currentPath = location.pathname;
  const hasPermission = hasRoutePermission(currentPath, user.roles);

  // Agar ruxsat bo'lmasa, user'ning birinchi ruxsatli sahifasiga yuborish
  if (!hasPermission) {
    // User'ning birinchi ruxsatli route'ini topish
    const firstAllowedRoute = getFirstAllowedRoute(user.roles);
    if (firstAllowedRoute) {
      return <Navigate to={firstAllowedRoute} replace />;
    } else {
      // Agar hech qanday ruxsatli sahifa topilmasa, default route'ga yuborish
      return <Navigate to="/employees" replace />;
    }
  }

  // Agar login bo'lgan va ruxsat bo'lsa — ichki sahifalarni ko'rsatamiz
  return <Outlet />;
}