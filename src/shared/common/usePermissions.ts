import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import {
  fetchRequisitionsPermissions,
  getPermissionsFromStorage,
  type PermissionItem,
} from "./permissionApi";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

const REQUISITIONS_PERMISSIONS_KEY = ["requisitions-permissions"] as const;

/**
 * Har sahifada /requisitions/permissions ga so'rov yuboradi, eng yangi ruxsatlar bilan ishlash uchun.
 * localStorage ishlatilmaydi; staleTime: 0 — sahifaga har kirilganda yangilab oladi.
 */
export const usePermissions = () => {
  const { data, isLoading, error } = useQuery<PermissionItem[]>({
    queryKey: REQUISITIONS_PERMISSIONS_KEY,
    queryFn: fetchRequisitionsPermissions,
    staleTime: 0,
  });

  return {
    data: data ?? [],
    isLoading,
    error: error ?? null,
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
