import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  employeesGet,
  employeeCreate,
  employeeUpdate,
  employeeDelete,
  getMoneyTypes,
  type EmployeesParams,
} from '../api/employeeApi';
import type {
  EmployeeItem,
  MoneyTypeItem,
  EmployeeCreateRequest,
  EmployeeUpdateRequest,
} from '../types/index';

// ======================================
// EMPLOYEES HOOK
// ======================================

export const useEmployees = (params: EmployeesParams) => {
  const [employees, setEmployees] = useState<EmployeeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });

  const fetchEmployees = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await employeesGet(params);
      setEmployees(res.data || []);
      setMetadata(res.metadata);
    } catch (err: any) {
      console.error('API Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Ma'lumot yuklashda xatolik yuz berdi";
      setError(errorMessage);
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params.page,
    params.size,
    params.search,
    params.status,
    params.buildingId,
    params.roleId,
    params.sorts,
  ]);

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createEmployee = async (data: EmployeeCreateRequest) => {
    try {
      const res = await employeeCreate(data);
      await fetchEmployees();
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
  };

  const updateEmployee = async (id: number, data: EmployeeUpdateRequest) => {
    try {
      await employeeUpdate(id, data);
      await fetchEmployees();
      return { success: true };
    } catch (err: any) {
      console.error('Update Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        'Xodim yangilashda xatolik';
      return { success: false, error: errorMessage };
    }
  };

  const deleteEmployee = async (id: number) => {
    try {
      await employeeDelete(id);
      await fetchEmployees();
      return { success: true };
    } catch (err: any) {
      console.error('Delete Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Xodim o'chirishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  return {
    employees,
    loading,
    error,
    metadata,
    // CRUD
    createEmployee,
    updateEmployee,
    deleteEmployee,
    refetch: fetchEmployees,
  };
};

// ======================================
// MONEY TYPES HOOKS
// ======================================

/** React Query – bitta so'rov, barcha consumer'lar cache'dan foydalanadi (/moneys/types) */
export const useMoneyTypesQuery = () => {
  return useQuery<MoneyTypeItem[]>({
    queryKey: ['moneyTypes'],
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
        console.error('Money Types API Error:', err);
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          'Pul birliklari yuklashda xatolik';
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
