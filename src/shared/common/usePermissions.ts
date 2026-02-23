import { useMemo } from "react";
import { getPermissionsFromStorage, type PermissionItem } from "./permissionApi";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

/**
 * Ruxsatlar — faqat localStorage (login/auth response dan saqlangan).
 * /requisitions/permissions endpoint ga so'rov yuborilmaydi.
 */
export const usePermissions = () => {
  const user = useAuthStore((s) => s.user);
  const data = useMemo(
    () => getPermissionsFromStorage().data,
    [user?.username ?? ""]
  );
  return {
    data,
    isLoading: false,
    error: null,
  };
};

/**
 * localStorage'dagi ruxsatlar (login da yangilangan).
 * user o'zgarganda (boshqa role bilan kirilganda) qayta o'qiydi — QA role almashganda to'g'ri ruxsatlar ko'rinadi.
 */
export const useStoredPermissions = (): PermissionItem[] => {
  const user = useAuthStore((s) => s.user);
  return useMemo(
    () => getPermissionsFromStorage().data,
    [user?.username ?? ""]
  );
};
