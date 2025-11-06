import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { hasRoutePermission, getFirstAllowedRoute } from "@/shared/config/routePermissions";

export default function ProtectedRoute() {
  const { accessToken, user } = useAuthStore();
  const location = useLocation();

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