import { useEffect, useState } from 'react';
import {
  unitsGet,
  unitCreate,
  unitUpdate,
  unitDelete,
} from '../api/unitsApi';
import type {
  UnitItem,
  UnitCreateRequest,
  UnitUpdateRequest,
  UnitsParams,
} from '../types/index';

// ======================================
// UNITS HOOK
// ======================================

export const useUnits = (params: UnitsParams) => {
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 20,
    total: 0,
  });

  const fetchUnits = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await unitsGet(params);
      setUnits(res.data || []);
      setMetadata({
        page: res.metadata?.page ?? 0,
        size: res.metadata?.size ?? 20,
        total: res.metadata?.total ?? 0,
      });
    } catch (err: any) {
      console.error('API Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Ma'lumot yuklashda xatolik yuz berdi";
      setError(errorMessage);
      setUnits([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUnits();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params.page,
    params.size,
    params.search,
    params.unitType,
    params.sorts,
  ]);

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createUnit = async (data: UnitCreateRequest) => {
    try {
      const res = await unitCreate(data);
      await fetchUnits();
      return { success: true, data: res.data };
    } catch (err: any) {
      console.error('Create Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "O'lchov birligi qo'shishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const updateUnit = async (id: number, data: UnitUpdateRequest) => {
    try {
      const res = await unitUpdate(id, data);
      await fetchUnits();
      return { success: true, data: res.data };
    } catch (err: any) {
      console.error('Update Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "O'lchov birligini yangilashda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const deleteUnit = async (id: number) => {
    try {
      await unitDelete(id);
      await fetchUnits();
      return { success: true };
    } catch (err: any) {
      console.error('Delete Error:', err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "O'lchov birligini o'chirishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  return {
    units,
    loading,
    error,
    metadata,
    createUnit,
    updateUnit,
    deleteUnit,
    refetch: fetchUnits,
  };
};

