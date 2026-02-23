import { useCallback } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  getCounterParties,
  createCounterParty,
  updateCounterParty,
  deleteCounterParty,
  type CounterPartiesParams,
  type CounterPartyCreateRequest,
  type CounterPartyUpdateRequest,
} from "../api/contractorsApi";
import type { CounterPartyResponse } from "../api/contractorsApi";

const CONTRACTORS_QUERY_KEY = "contractors";

const contractorsQueryKey = (params: CounterPartiesParams = {}) =>
  [
    CONTRACTORS_QUERY_KEY,
    params.page ?? 0,
    params.size ?? 20,
    JSON.stringify(params.sort ?? []),
  ] as const;

// ======================================
// CONTRACTORS HOOK (React Query – bitta so'rov, cache)
// ======================================

export interface UseContractorsOptions {
  /** false bo'lsa so'rov yuborilmaydi (masalan WAREHOUSEMAN roli uchun) */
  enabled?: boolean;
}

export const useContractors = (
  params: CounterPartiesParams = {},
  options: UseContractorsOptions = {}
) => {
  const { enabled = true } = options;
  const queryClient = useQueryClient();
  const queryKey = contractorsQueryKey(params);

  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch: queryRefetch,
  } = useQuery<CounterPartyResponse>({
    queryKey,
    queryFn: () => getCounterParties(params),
    staleTime: 60 * 1000,
    enabled,
  });

  const contractors = data?.data ?? [];
  const metadata = {
    page: data?.metadata?.page ?? 0,
    size: data?.metadata?.size ?? 10,
    total: data?.metadata?.total ?? 0,
    other: data?.metadata?.other ?? {},
  };
  const error = queryError
    ? (queryError as Error)?.message ?? "Ma'lumot yuklashda xatolik yuz berdi"
    : null;

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: [CONTRACTORS_QUERY_KEY] });
  }, [queryClient]);

  const createContractor = useCallback(
    async (data: CounterPartyCreateRequest) => {
      try {
        await createCounterParty(data);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message ||
          err?.message ||
          "Kontragent qo'shishda xatolik";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch]
  );

  const updateContractor = useCallback(
    async (id: number, data: CounterPartyUpdateRequest) => {
      try {
        await updateCounterParty(id, data);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message ||
          err?.message ||
          "Kontragent yangilashda xatolik";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch]
  );

  const deleteContractor = useCallback(
    async (id: number) => {
      try {
        await deleteCounterParty(id);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message ||
          err?.message ||
          "Kontragent o'chirishda xatolik";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch]
  );

  const refetch = useCallback(() => {
    void queryRefetch();
  }, [queryRefetch]);

  return {
    contractors,
    loading,
    error,
    metadata,
    createContractor,
    updateContractor,
    deleteContractor,
    refetch,
  };
};

