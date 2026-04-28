import { useCallback, useMemo, useState, useEffect } from "react";
import {
  useInfiniteQuery,
  useQueryClient,
  useQuery,
} from "@tanstack/react-query";
import {
  employeesGet,
  employeeCreate,
  employeeUpdate,
  employeeDelete,
  getMoneyTypes,
  type EmployeesParams,
} from "../api/employeeApi";
import type {
  EmployeeResponse,
  MoneyTypeItem,
  EmployeeCreateRequest,
  EmployeeUpdateRequest,
} from "../types/index";
import {
  employeeMoneyTypesKeys,
  EMPLOYEES_CACHE_GC_TIME,
  EMPLOYEES_CACHE_STALE_TIME,
  employeesKeys,
} from "./constants";

// Query key – filters only (page excluded since infinite query handles pages internally)
const employeesQueryKey = (params: Omit<EmployeesParams, "page">) =>
  employeesKeys.list(params);

// ======================================
// EMPLOYEES HOOK (Infinite scroll – useInfiniteQuery)
// ======================================

export const useEmployees = (params: EmployeesParams) => {
  const queryClient = useQueryClient();
  const queryKey = employeesQueryKey(params);

  const {
    data,
    isLoading: loading,
    isFetchingNextPage: loadingMore,
    hasNextPage: hasMore,
    fetchNextPage,
    error: queryError,
    refetch: queryRefetch,
  } = useInfiniteQuery<EmployeeResponse>({
    queryKey,
    queryFn: ({ pageParam }) =>
      employeesGet({ ...params, page: pageParam as number }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, allPages) => {
      const total = lastPage?.metadata?.total ?? 0;
      const loadedCount = allPages.reduce(
        (sum, page) => sum + (page.data?.length ?? 0),
        0,
      );
      return loadedCount < total ? allPages.length : undefined;
    },
    staleTime: EMPLOYEES_CACHE_STALE_TIME,
    gcTime: EMPLOYEES_CACHE_GC_TIME,
  });

  const employees = useMemo(
    () => data?.pages.flatMap((p) => p.data ?? []) ?? [],
    [data],
  );

  const metadata = data?.pages[0]?.metadata ?? { page: 0, size: 10, total: 0 };

  const error = queryError
    ? ((queryError as Error)?.message ?? "Маълумот юклашда хатолик юз берди")
    : null;

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: employeesKeys.all });
  }, [queryClient]);

  const createEmployee = useCallback(
    async (data: EmployeeCreateRequest) => {
      try {
        const res = await employeeCreate(data);
        await invalidate();
        await queryRefetch();
        return {
          success: true,
          data: res.data,
          status: res.status,
        };
      } catch (err: any) {
        return {
          success: false,
          message:
            err?.response?.data?.message ||
            err?.message ||
            "Ҳодим қўшишда хатолик",
          status: err?.response?.status,
        };
      }
    },
    [invalidate, queryRefetch],
  );

  const updateEmployee = useCallback(
    async (id: number, data: EmployeeUpdateRequest) => {
      try {
        await employeeUpdate(id, data);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          "Ҳодим янгилашда хатолик";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
  );

  const deleteEmployee = useCallback(
    async (id: number) => {
      try {
        await employeeDelete(id);
        await invalidate();
        await queryRefetch();
        return { success: true };
      } catch (err: any) {
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          "Ҳодим ўчиришда хатолик";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
  );

  const refetch = useCallback(() => queryRefetch(), [queryRefetch]);

  return {
    employees,
    loading,
    loadingMore,
    hasMore: !!hasMore,
    fetchNextPage,
    error,
    metadata,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    refetch,
  };
};

// ======================================
// MONEY TYPES HOOKS
// ======================================

/** React Query – bitta so'rov, barcha consumer'lar cache'dan foydalanadi (/moneys/types) */
export const useMoneyTypesQuery = () => {
  return useQuery<MoneyTypeItem[]>({
    queryKey: employeeMoneyTypesKeys.all,
    queryFn: async () => {
      const res = await getMoneyTypes();
      return res.data ?? [];
    },
    staleTime: EMPLOYEES_CACHE_STALE_TIME,
    gcTime: EMPLOYEES_CACHE_GC_TIME,
  });
};

export const useMoneyTypes = () => {
  const [moneyTypes, setMoneyTypes] = useState<MoneyTypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMoneyTypes = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getMoneyTypes();
        setMoneyTypes(res.data || []);
      } catch (err: any) {
        console.error("Money Types API Error:", err);
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          "Пул бирликлари юклашда хатолик";
        setError(errorMessage);
        setMoneyTypes([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMoneyTypes();
  }, []);

  return { moneyTypes, loading, error };
};
