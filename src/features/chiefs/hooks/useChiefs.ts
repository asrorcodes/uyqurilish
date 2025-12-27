import { useEffect, useState } from 'react';
import {
  chiefsGet,
  chiefCreate,
  chiefUpdate,
  chiefDelete,
  getMoneyTypes,
  getRoles,
  type ChiefsParams,
} from '../api/chiefApi';
import type {
  MoneyTypeItem,
  ChiefCreateRequest,
  ChiefUpdateRequest,
  RoleItem,
  ChiefDisplayItem,
} from '../types/index';

// ======================================
// CHIEFS HOOK
// ======================================

export const useChiefs = (params: ChiefsParams) => {
  const [chiefs, setChiefs] = useState<ChiefDisplayItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });

  const fetchChiefs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await chiefsGet(params);
      setChiefs(res.data || []);
      setMetadata(
        res.metadata || {
          page: 0,
          size: 10,
          total: 0,
        }
      );
    } catch (err: any) {
      console.error('API Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Ma'lumot yuklashda xatolik yuz berdi";
      setError(errorMessage);
      setChiefs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchChiefs();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params.page,
    params.size,
    params.search,
    params.status,
    params.buildingId,
    params.roleId,
    params.sorts,
    params.start,
    params.end,
  ]);

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createChief = async (data: ChiefCreateRequest) => {
    try {
      await chiefCreate(data);
      await fetchChiefs();
      return { success: true };
    } catch (err: any) {
      console.error('Create Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Birgador qo'shishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const updateChief = async (id: number, data: ChiefUpdateRequest) => {
    try {
      await chiefUpdate(id, data);
      await fetchChiefs();
      return { success: true };
    } catch (err: any) {
      console.error('Update Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        'Birgador yangilashda xatolik';
      return { success: false, error: errorMessage };
    }
  };

  const deleteChief = async (id: number) => {
    try {
      await chiefDelete(id);
      await fetchChiefs();
      return { success: true };
    } catch (err: any) {
      console.error('Delete Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Birgador o'chirishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  return {
    chiefs,
    loading,
    error,
    metadata,
    // CRUD
    createChief,
    updateChief,
    deleteChief,
    refetch: fetchChiefs,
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

// ======================================
// ROLES HOOK
// ======================================

export const useRoles = () => {
  const [roles, setRoles] = useState<RoleItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chiefRole, setChiefRole] = useState<RoleItem | null>(null);

  useEffect(() => {
    const fetchRoles = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getRoles();
        const rolesData = res.data || [];
        setRoles(rolesData);

        // app_chief rolini topish
        const chief = rolesData.find((role) => role.name === 'app_chief');
        if (chief) {
          setChiefRole(chief);
        }
      } catch (err: any) {
        console.error('Roles API Error:', err);
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          'Rollarni yuklashda xatolik';
        setError(errorMessage);
        setRoles([]);
      } finally {
        setLoading(false);
      }
    };

    fetchRoles();
  }, []);

  return { roles, chiefRole, loading, error };
};
