import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  permissionsGet,
  permissionCreate,
  permissionUpdate,
  permissionDelete,
} from "../api/permissionsApi";
import type {
  PermissionCreateRequest,
  PermissionUpdateRequest,
} from "../types/index";
import type { PermissionsResponse } from "../types/index";

const PERMISSIONS_QUERY_KEY = ["permissions", "configurations"] as const;

// ======================================
// PERMISSIONS HOOK (React Query – bitta so'rov, cache)
// ======================================

export const usePermissions = () => {
  const queryClient = useQueryClient();

  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch: queryRefetch,
  } = useQuery<PermissionsResponse>({
    queryKey: PERMISSIONS_QUERY_KEY,
    queryFn: permissionsGet,
    staleTime: 60 * 1000,
  });

  const permissions = data?.data ?? [];
  const metadata = data?.metadata ?? { page: 0, size: 10, total: 0 };
  const error = queryError
    ? (queryError as Error)?.message ?? "Ma'lumot yuklashda xatolik yuz berdi"
    : null;

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: PERMISSIONS_QUERY_KEY });
  }, [queryClient]);

  const createPermission = useCallback(
    async (data: PermissionCreateRequest) => {
      try {
        await permissionCreate(data);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message || err?.message || "Qo'shishda xatolik";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch]
  );

  const updatePermission = useCallback(
    async (id: number, data: PermissionUpdateRequest) => {
      try {
        await permissionUpdate(id, data);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message || err?.message || "Yangilashda xatolik";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch]
  );

  const deletePermission = useCallback(
    async (id: number) => {
      try {
        await permissionDelete(id);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message || err?.message || "O'chirishda xatolik";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch]
  );

  const refetch = useCallback(() => queryRefetch(), [queryRefetch]);

  return {
    permissions,
    loading,
    error,
    metadata,
    createPermission,
    updatePermission,
    deletePermission,
    refetch,
  };
};

