import { useCallback, useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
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

// Query key – stabil key uchun (params ob'ekt har render yangi bo'lsa ham)
const employeesQueryKey = (params: EmployeesParams) =>
  [
    "employees",
    params.page ?? 0,
    params.size ?? 10,
    params.search ?? "",
    params.status ?? "",
    params.buildingId ?? "",
    params.role ?? "",
    JSON.stringify(params.sorts ?? []),
  ] as const;

// ======================================
// EMPLOYEES HOOK (React Query – bitta so'rov, cache)
// ======================================

export const useEmployees = (params: EmployeesParams) => {
  const queryClient = useQueryClient();
  const queryKey = employeesQueryKey(params);

  const {
    data,
    isLoading: loading,
    error: queryError,
    refetch: queryRefetch,
  } = useQuery<EmployeeResponse>({
    queryKey,
    queryFn: () => employeesGet(params),
    staleTime: 60 * 1000,
  });

  const employees = data?.data ?? [];
  const metadata = data?.metadata ?? { page: 0, size: 10, total: 0 };
  const error = queryError
    ? ((queryError as Error)?.message ?? "Ma'lumot yuklashda xatolik yuz berdi")
    : null;

  const invalidate = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["employees"] });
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
            "Xodim qo'shishda xatolik",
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
          "Xodim yangilashda xatolik";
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
          "Xodim o'chirishda xatolik";
        return { success: false, error: errorMessage };
      }
    },
    [invalidate, queryRefetch],
  );

  const refetch = useCallback(() => queryRefetch(), [queryRefetch]);

  return {
    employees,
    loading,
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
    queryKey: ["moneyTypes"],
    queryFn: async () => {
      const res = await getMoneyTypes();
      return res.data ?? [];
    },
    staleTime: 10 * 60 * 1000,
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
          "Pul birliklari yuklashda xatolik";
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
