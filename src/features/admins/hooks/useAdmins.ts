import { useEffect, useState } from 'react';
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

// ======================================
// EMPLOYEES HOOK
// ======================================

export const useAdmins = (params: AdminsParams) => {
  const [admins, setAdmins] = useState<AdminItem[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationItem[]>([]);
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
      const res = await adminsGet(params);
      setAdmins(res.data || []);
      setMetadata(res.metadata);
    } catch (err: any) {
      console.error('API Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Маълумот юклашда хатолик юз берди";
      setError(errorMessage);
      setAdmins([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchOrganizations = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await organizationsGet({ page: 0, size: 1000, sorts: [] });
      setOrganizations(res.data || []);
      setMetadata(res.metadata);
    } catch (err: any) {
      console.error('API Error:', err);
      setError(err.message || "Маълумот юклашда хатолик юз берди");
      setOrganizations([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEmployees();
    fetchOrganizations();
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

  const createAdmin = async (id: number, data: AdminCreateRequest) => {
    try {
      await adminCreate(id, data);
      await fetchEmployees();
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
      await adminUpdate(id, data);
      await fetchEmployees();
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
      await adminDelete(id);
      await fetchEmployees();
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
    admins,
    organizations,
    loading,
    error,
    metadata,
    // CRUD
    createAdmin,
    updateAdmin,
    deleteAdmin,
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
        console.error('Money Types API Error:', err);
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          'Пул бирликлари юклашда хатолик';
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
