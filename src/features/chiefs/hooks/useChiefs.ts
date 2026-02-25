import { useCallback, useMemo } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  chiefsGet,
  chiefCreate,
  chiefUpdate,
  chiefDelete,
  getChiefJobs,
  type ChiefsParams,
} from "../api/chiefApi";
import type {
  ChiefCreateRequest,
  ChiefUpdateRequest,
  RoleItem,
  ChiefDisplayItem,
  ChiefsHeader,
} from "../types/index";
import { useRolesQuery } from "@/hooks/common/useRoles";
import { useMoneyTypesQuery } from "@/features/employees/hooks/useEmployees";

// Stabil query key
const chiefsQueryKey = (params: ChiefsParams) =>
  [
    "chiefs",
    params.page ?? 0,
    params.size ?? 100,
    params.search ?? "",
    JSON.stringify(params.buildingId ?? []),
    JSON.stringify(params.job ?? []),
    JSON.stringify(params.sorts ?? []),
    params.start ?? "",
    params.end ?? "",
  ] as const;

const DEFAULT_HEADER: ChiefsHeader = {
  total: 0,
  prePayment: 0,
  rest: 0,
  instrumentsTotal: 0,
};

// ======================================
// CHIEFS HOOK (React Query – bitta so'rov, cache)
// ======================================

export const useChiefs = (params: ChiefsParams) => {
  const queryClient = useQueryClient();
  const queryKey = chiefsQueryKey(params);

  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch: queryRefetch,
  } = useQuery({
    queryKey,
    queryFn: () => chiefsGet(params),
    staleTime: 60 * 1000,
  });

  const chiefs: ChiefDisplayItem[] = data?.data?.items ?? [];
  const header: ChiefsHeader = data?.data?.header ?? DEFAULT_HEADER;
  const error = queryError
    ? ((queryError as Error)?.message ?? "Ma'lumot yuklashda xatolik yuz berdi")
    : null;

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["chiefs"] });
  }, [queryClient]);

  const createChief = useCallback(
    async (data: ChiefCreateRequest) => {
      try {
        await chiefCreate(data);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message ||
          err?.message ||
          "Birgador qo'shishda xatolik";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
  );

  const updateChief = useCallback(
    async (id: number, data: ChiefUpdateRequest) => {
      try {
        await chiefUpdate(id, data);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message ||
          err?.message ||
          "Birgador yangilashda xatolik";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
  );

  const deleteChief = useCallback(
    async (id: number) => {
      try {
        await chiefDelete(id);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message ||
          err?.message ||
          "Birgador o'chirishda xatolik";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
  );

  const refetch = useCallback(() => queryRefetch(), [queryRefetch]);

  return {
    chiefs,
    header,
    loading,
    error,
    createChief,
    updateChief,
    deleteChief,
    refetch,
  };
};

// ======================================
// MONEY TYPES HOOK
// ======================================

export const useMoneyTypes = () => {
  const {
    data: moneyTypes = [],
    isLoading: loading,
    error: queryError,
  } = useMoneyTypesQuery();
  return {
    moneyTypes,
    loading,
    error: queryError
      ? ((queryError as Error)?.message ?? "Pul birliklari yuklashda xatolik")
      : null,
  };
};

// ======================================
// ROLES HOOK
// ======================================

export const useRoles = () => {
  const {
    data: roles = [],
    isLoading: loading,
    error: queryError,
  } = useRolesQuery();
  const chiefRole = useMemo(
    () => roles.find((r) => r.name === "app_chief") ?? null,
    [roles],
  ) as RoleItem | null;
  return {
    roles,
    chiefRole,
    loading,
    error: queryError
      ? ((queryError as Error)?.message ?? "Rollarni yuklashda xatolik")
      : null,
  };
};

// ======================================
// CHIEF JOBS HOOK – mavjud kasblar ro'yxati
// ======================================

export const useChiefJobs = () => {
  const { data: jobs = [], isLoading } = useQuery<string[]>({
    queryKey: ["chiefs", "jobs"],
    queryFn: getChiefJobs,
    staleTime: 5 * 60 * 1000, // 5 daqiqa
  });
  return { jobs, isLoading };
};
