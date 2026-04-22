import { useCallback } from "react";
import {
  useQuery,
  useInfiniteQuery,
  useQueryClient,
} from "@tanstack/react-query";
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
  options: UseContractorsOptions = {},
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
    ? ((queryError as Error)?.message ?? "Маълумот юклашда хатолик юз берди")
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
          "Контрагент қўшишда хатолик";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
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
          "Контрагент янгилашда хатолик";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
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
          "Контрагент ўчиришда хатолик";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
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

const contractorsInfiniteQueryKey = (params: CounterPartiesParams = {}) =>
  [
    CONTRACTORS_QUERY_KEY,
    "infinite",
    JSON.stringify(params.sort ?? []),
  ] as const;

export const useContractorsInfinite = (
  params: CounterPartiesParams = {},
  options: UseContractorsOptions = {},
) => {
  const { enabled = true } = options;
  const queryClient = useQueryClient();
  const queryKey = contractorsInfiniteQueryKey(params);

  const {
    data,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    fetchNextPage: loadMore,
    hasNextPage: hasMore,
    error: queryError,
    refetch: queryRefetch,
  } = useInfiniteQuery<CounterPartyResponse>({
    queryKey,
    queryFn: ({ pageParam = 0 }) =>
      getCounterParties({ ...params, page: pageParam as number }),
    getNextPageParam: (lastPage) => {
      const page = lastPage.metadata?.page ?? 0;
      const size = lastPage.metadata?.size ?? 20;
      const total = lastPage.metadata?.total ?? 0;
      if ((page + 1) * size < total) {
        return page + 1;
      }
      return undefined;
    },
    staleTime: 60 * 1000,
    enabled,
    initialPageParam: 0,
  });

  const contractors = data?.pages.flatMap((page) => page.data || []) ?? [];
  const metadata = {
    total: data?.pages[0]?.metadata?.total ?? 0,
    other: data?.pages[0]?.metadata?.other ?? {},
  };
  const error = queryError
    ? ((queryError as Error)?.message ?? "Маълумот юклашда хатолик юз берди")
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
          "Контрагент қўшишда хатолик";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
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
          "Контрагент янгилашда хатолик";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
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
          "Контрагент ўчиришда хатолик";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
  );

  const refetch = useCallback(() => {
    void queryRefetch();
  }, [queryRefetch]);

  return {
    contractors,
    loading,
    loadingMore,
    hasMore,
    loadMore,
    error,
    metadata,
    createContractor,
    updateContractor,
    deleteContractor,
    refetch,
  };
};
