import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { Navigate, Outlet } from "react-router-dom";

export default function ProtectedRoute() {
  const { accessToken } = useAuthStore();

  // Agar login bo'lmagan bo'lsa — /auth sahifasiga yuboramiz
  if (!accessToken) {
    return <Navigate to="/auth" replace />;
  }

  // Agar login bo‘lgan bo‘lsa — ichki sahifalarni ko‘rsatamiz
  return <Outlet />;
}