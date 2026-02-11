import { Navigate } from 'react-router-dom';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { getFirstAllowedRoute } from '@/shared/config/routePermissions';

/**
 * "/" ga kirganda role bo'yicha default sahifaga yo'naltiradi.
 * Masalan: ACCOUNTANT → /request-money, ADMIN → /tasks/board
 */
export default function HomeRedirect() {
  const { user } = useAuthStore();
  const firstRoute = user?.roles?.length
    ? getFirstAllowedRoute(user.roles)
    : '/tasks/board';
  return <Navigate to={firstRoute || '/tasks/board'} replace />;
}
