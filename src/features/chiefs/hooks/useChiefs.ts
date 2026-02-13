import { useCallback, useMemo } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import {
  chiefsGet,
  chiefCreate,
  chiefUpdate,
  chiefDelete,
  type ChiefsParams,
} from '../api/chiefApi';
import type {
  ChiefCreateRequest,
  ChiefUpdateRequest,
  RoleItem,
  ChiefDisplayItem,
} from '../types/index';
import type { ChiefResponse } from '../types/index';
import { useRolesQuery } from '@/hooks/common/useRoles';
import { useMoneyTypesQuery } from '@/features/employees/hooks/useEmployees';

// Stabil query key
const chiefsQueryKey = (params: ChiefsParams) =>
  [
    'chiefs',
    params.page ?? 0,
    params.size ?? 10,
    params.search ?? '',
    params.status ?? '',
    JSON.stringify(params.buildingId ?? []),
    params.roleId ?? '',
    JSON.stringify(params.sorts ?? []),
    params.start ?? '',
    params.end ?? '',
  ] as const;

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
  } = useQuery<ChiefResponse<ChiefDisplayItem>>({
    queryKey,
    queryFn: () => chiefsGet(params),
    staleTime: 60 * 1000,
  });

  const chiefs = data?.data ?? [];
  const metadata = data?.metadata ?? { page: 0, size: 10, total: 0 };
  const error = queryError
    ? (queryError as Error)?.message ?? "Ma'lumot yuklashda xatolik yuz berdi"
    : null;

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['chiefs'] });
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
    [invalidate, queryRefetch]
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
          'Birgador yangilashda xatolik';
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch]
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
    [invalidate, queryRefetch]
  );

  const refetch = useCallback(() => queryRefetch(), [queryRefetch]);

  return {
    chiefs,
    loading,
    error,
    metadata,
    createChief,
    updateChief,
    deleteChief,
    refetch,
  };
};

// ======================================
// MONEY TYPES HOOK (legacy – boshqa sahifalarda useMoneyTypesQuery ishlatiladi)
// ======================================

export const useMoneyTypes = () => {
  const { data: moneyTypes = [], isLoading: loading, error: queryError } = useMoneyTypesQuery();
  return {
    moneyTypes,
    loading,
    error: queryError ? (queryError as Error)?.message ?? 'Pul birliklari yuklashda xatolik' : null,
  };
};

// ======================================
// ROLES HOOK – common useRolesQuery cache (/hr/staffs/roles bitta so'rov)
// ======================================

export const useRoles = () => {
  const { data: roles = [], isLoading: loading, error: queryError } = useRolesQuery();
  const chiefRole = useMemo(
    () => roles.find((r) => r.name === 'app_chief') ?? null,
    [roles]
  ) as RoleItem | null;
  return {
    roles,
    chiefRole,
    loading,
    error: queryError ? (queryError as Error)?.message ?? 'Rollarni yuklashda xatolik' : null,
  };
};
