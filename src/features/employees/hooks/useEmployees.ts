import { useEffect, useState } from "react";
import {
  employeesGet,
  employeeCreate,
  employeeUpdate,
  employeeDelete,
  getMoneyTypes,
  type EmployeesParams,
  type EmployeeCreateRequest,
  type EmployeeUpdateRequest,
} from "../api/employeeApi";
import type { EmployeeItem, MoneyTypeItem, RoleItem } from "../types/index";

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
      console.error("API Error:", err);
      setError(err.message || "Ma'lumot yuklashda xatolik yuz berdi");
      setEmployees([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
  }, [JSON.stringify(params)]);

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createEmployee = async (data: EmployeeCreateRequest) => {
    try {
      await employeeCreate(data);
      await fetchEmployees();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateEmployee = async (id: number, data: EmployeeUpdateRequest) => {
    try {
      await employeeUpdate(id, data);
      await fetchEmployees();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  const deleteEmployee = async (id: number) => {
    try {
      await employeeDelete(id);
      await fetchEmployees();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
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
// MONEY TYPES HOOK
// ======================================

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
        setError(err.message || "Pul birliklari yuklashda xatolik");
        setMoneyTypes([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMoneyTypes();
  }, []);

  return { moneyTypes, loading, error };
};
