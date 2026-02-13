import { useQuery } from "@tanstack/react-query";
import type { RoleItem } from "@/features/employees/types";
import { roles } from "@/shared/common/rolesApi";

const ROLES_QUERY_KEY = ["hr", "staffs", "roles"] as const;

/** React Query – bitta so'rov, barcha consumer'lar cache'dan foydalanadi (/hr/staffs/roles) */
export const useRolesQuery = () => {
  return useQuery<RoleItem[]>({
    queryKey: ROLES_QUERY_KEY,
    queryFn: async () => {
      const res = await roles();
      return res.data ?? [];
    },
    staleTime: 10 * 60 * 1000,
  });
};

/** @deprecated useRolesQuery ishlatiladi (optimization) */
export const useRoles = () => {
  const { data: rolesAll = [], isLoading: loading, error: queryError } = useRolesQuery();
  return {
    roles: rolesAll,
    loading,
    error: queryError ? (queryError as Error)?.message ?? "Xatolik yuz berdi" : null,
  };
};
