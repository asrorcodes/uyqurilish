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
import {
  CHIEFS_CACHE_GC_TIME,
  CHIEFS_CACHE_STALE_TIME,
  chiefsKeys,
} from "./constants";

// Stabil query key
const chiefsQueryKey = (params: ChiefsParams) =>
  chiefsKeys.list(params);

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
    staleTime: CHIEFS_CACHE_STALE_TIME,
    gcTime: CHIEFS_CACHE_GC_TIME,
  });

  const chiefs: ChiefDisplayItem[] = data?.data?.items ?? [];
  const header: ChiefsHeader = data?.data?.header ?? DEFAULT_HEADER;
  const error = queryError
    ? ((queryError as Error)?.message ?? "Маълумот юклашда хатолик юз берди")
    : null;

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: chiefsKeys.all });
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
          "Биргадор қўшишда хатолик";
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
          "Биргадор янгилашда хатолик";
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
          "Биргадор ўчиришда хатолик";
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
      ? ((queryError as Error)?.message ?? "Пул бирликлари юклашда хатолик")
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
      ? ((queryError as Error)?.message ?? "Ролларни юклашда хатолик")
      : null,
  };
};

// ======================================
// CHIEF JOBS HOOK – mavjud kasblar ro'yxati
// ======================================

export const useChiefJobs = () => {
  const { data: jobs = [], isLoading } = useQuery<string[]>({
    queryKey: chiefsKeys.jobs(),
    queryFn: getChiefJobs,
    staleTime: CHIEFS_CACHE_STALE_TIME,
    gcTime: CHIEFS_CACHE_GC_TIME,
  });
  return { jobs, isLoading };
};
