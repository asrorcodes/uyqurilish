import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  adminsGet,
  adminCreate,
  adminUpdate,
  adminDelete,
  getMoneyTypes,
  type AdminsParams,
} from '../api/adminsApi';
import type {
  AdminItem,
  MoneyTypeItem,
  AdminCreateRequest,
  AdminUpdateRequest,
} from '../types/index';
import { organizationsGet } from '@/features/organizations/api/organizationsApi';
import type { OrganizationItem } from '@/features/organizations/types';
import {
  ADMINS_CACHE_GC_TIME,
  ADMINS_CACHE_STALE_TIME,
  adminsKeys,
} from './constants';

// ======================================
// EMPLOYEES HOOK
// ======================================

export const useAdmins = (params: AdminsParams) => {
  const queryClient = useQueryClient();
  const adminsQueryKey = useMemo(() => adminsKeys.list(params), [params]);

  const adminsQuery = useQuery({
    queryKey: adminsQueryKey,
    queryFn: () => adminsGet(params),
    staleTime: ADMINS_CACHE_STALE_TIME,
    gcTime: ADMINS_CACHE_GC_TIME,
  });

  const organizationsQuery = useQuery({
    queryKey: adminsKeys.organizations(),
    queryFn: () => organizationsGet({ page: 0, size: 1000, sorts: [] }),
    staleTime: ADMINS_CACHE_STALE_TIME,
    gcTime: ADMINS_CACHE_GC_TIME,
  });

  const createMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: AdminCreateRequest }) =>
      adminCreate(id, data),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: AdminUpdateRequest }) =>
      adminUpdate(id, data),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => adminDelete(id),
  });

  const refetchAdmins = async () => {
    await queryClient.invalidateQueries({ queryKey: adminsKeys.all });
  };

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createAdmin = async (id: number, data: AdminCreateRequest) => {
    try {
      await createMutation.mutateAsync({ id, data });
      await refetchAdmins();
      return { success: true };
    } catch (err: any) {
      console.error('Create Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Ҳодим қўшишда хатолик";
      return { success: false, error: errorMessage };
    }
  };

  const updateAdmin = async (id: number, data: AdminUpdateRequest) => {
    try {
      await updateMutation.mutateAsync({ id, data });
      await refetchAdmins();
      return { success: true };
    } catch (err: any) {
      console.error('Update Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        'Ҳодим янгилашда хатолик';
      return { success: false, error: errorMessage };
    }
  };

  const deleteAdmin = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      await refetchAdmins();
      return { success: true };
    } catch (err: any) {
      console.error('Delete Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Ҳодим ўчиришда хатолик";
      return { success: false, error: errorMessage };
    }
  };

  return {
    admins: (adminsQuery.data?.data as AdminItem[] | undefined) ?? [],
    organizations:
      (organizationsQuery.data?.data as OrganizationItem[] | undefined) ?? [],
    loading: adminsQuery.isLoading || organizationsQuery.isLoading,
    error:
      (adminsQuery.error as any)?.response?.data?.message ||
      (adminsQuery.error as Error | null)?.message ||
      null,
    metadata: adminsQuery.data?.metadata ?? {
      page: 0,
      size: 10,
      total: 0,
    },
    // CRUD
    createAdmin,
    updateAdmin,
    deleteAdmin,
    refetch: refetchAdmins,
  };
};

// ======================================
// MONEY TYPES HOOK
// ======================================

export const useMoneyTypes = () => {
  const query = useQuery({
    queryKey: adminsKeys.moneyTypes(),
    queryFn: getMoneyTypes,
    staleTime: ADMINS_CACHE_STALE_TIME,
    gcTime: ADMINS_CACHE_GC_TIME,
  });

  return {
    moneyTypes: (query.data?.data as MoneyTypeItem[] | undefined) ?? [],
    loading: query.isLoading,
    error:
      (query.error as any)?.response?.data?.message ||
      (query.error as Error | null)?.message ||
      null,
  };
};
