import { useMemo } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  getTariffs,
  organizationCreate,
  organizationDelete,
  organizationsGet,
  organizationsUpdate,
  type OrganizationsParams,
} from '../api/organizationsApi';
import type {
  OrganizationCreateRequest,
  OrganizationItem,
  TariffItem,
} from '../types';
import {
  ORGANIZATIONS_CACHE_GC_TIME,
  ORGANIZATIONS_CACHE_STALE_TIME,
  organizationsKeys,
} from './constants';

export const useOrganizations = (params: OrganizationsParams) => {
  const queryClient = useQueryClient();
  const organizationsQueryKey = useMemo(() => organizationsKeys.list(params), [params]);

  const organizationsQuery = useQuery({
    queryKey: organizationsQueryKey,
    queryFn: () => organizationsGet(params),
    staleTime: ORGANIZATIONS_CACHE_STALE_TIME,
    gcTime: ORGANIZATIONS_CACHE_GC_TIME,
  });

  const tariffsQuery = useQuery({
    queryKey: organizationsKeys.tariffs(),
    queryFn: getTariffs,
    staleTime: ORGANIZATIONS_CACHE_STALE_TIME,
    gcTime: ORGANIZATIONS_CACHE_GC_TIME,
  });

  const createMutation = useMutation({
    mutationFn: (data: OrganizationCreateRequest) => organizationCreate(data),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: OrganizationCreateRequest }) =>
      organizationsUpdate(id, data),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => organizationDelete(id),
  });

  const refreshAll = async () => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: organizationsKeys.all }),
      queryClient.invalidateQueries({ queryKey: organizationsKeys.tariffs() }),
    ]);
  };

  const createOrganization = async (data: OrganizationCreateRequest) => {
    try {
      await createMutation.mutateAsync(data);
      await refreshAll();
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  };

  const updateOrganization = async (
    id: number,
    data: OrganizationCreateRequest
  ) => {
    try {
      await updateMutation.mutateAsync({ id, data });
      await refreshAll();
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  };

  const deleteOrganization = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      await refreshAll();
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  };

  return {
    organizations:
      (organizationsQuery.data?.data as OrganizationItem[] | undefined) ?? [],
    loading: organizationsQuery.isLoading || tariffsQuery.isLoading,
    error:
      (organizationsQuery.error as any)?.response?.data?.message ||
      (organizationsQuery.error as Error | null)?.message ||
      null,
    metadata: organizationsQuery.data?.metadata ?? {
      page: 0,
      size: 10,
      total: 0,
    },
    createOrganization,
    updateOrganization,
    deleteOrganization,
    tariffs: (tariffsQuery.data?.data as TariffItem[] | undefined) ?? [],
    refetch: refreshAll,
  };
};
