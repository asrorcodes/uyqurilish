import { useEffect, useState } from "react";
import {
  workTypesGet,
  workTypeCreate,
  workTypeUpdate,
  workTypeDelete,
  getUnits,
  type WorkTypesParams,
  type WorkTypeCreateRequest,
  type WorkTypeUpdateRequest,
} from "../api/workTypeApi";
import type { WorkTypeItem, UnitItem, CategoryItem } from "../types/workType";
import { getWorkCategories } from "@/shared/common/categoriesApi";

// ======================================
// WORK TYPES HOOK
// ======================================

export const useWorkTypes = (params: WorkTypesParams) => {
  const [workTypes, setWorkTypes] = useState<WorkTypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });

  const fetchWorkTypes = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await workTypesGet(params);
      setWorkTypes(res.data || []);
      setMetadata(res.metadata);
    } catch (err: any) {
      console.error("API Error:", err);
      setError(err.message || "Маълумот юклашда хатолик юз берди");
      setWorkTypes([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkTypes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params.page,
    params.size,
    params.type,
    params.categoryId,
    params.unitIds,
    params.search,
    params.sorts,
  ]);

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createWorkType = async (data: WorkTypeCreateRequest) => {
    try {
      await workTypeCreate(data);
      await fetchWorkTypes();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateWorkType = async (id: number, data: WorkTypeUpdateRequest) => {
    try {
      await workTypeUpdate(id, data);
      await fetchWorkTypes();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  const deleteWorkType = async (id: number) => {
    try {
      await workTypeDelete(id);
      await fetchWorkTypes();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  };

  return {
    workTypes,
    loading,
    error,
    metadata,
    // CRUD
    createWorkType,
    updateWorkType,
    deleteWorkType,
    refetch: fetchWorkTypes,
  };
};

// ======================================
// UNITS HOOK
// ======================================

export const useUnits = () => {
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUnits = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getUnits(1000);
        setUnits(res.data || []);
      } catch (err: any) {
        console.error("Units API Error:", err);
        setError(err.message || "Ўлчов бирликларини юклашда хатолик");
        setUnits([]);
      } finally {
        setLoading(false);
      }
    };

    fetchUnits();
  }, []);

  return { units, loading, error };
};

// ======================================
// CATEGORIES HOOK
// ======================================

export const useCategories = () => {
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getWorkCategories({
          page: 0,
          size: 10,
        });
        setCategories(res.data || []);
      } catch (err: any) {
        console.error("Categories API Error:", err);
        setError(err.message || "Категорияларни юклашда хатолик");
        setCategories([]);
      } finally {
        setLoading(false);
      }
    };

    fetchCategories();
  }, []);

  return { categories, loading, error };
};
