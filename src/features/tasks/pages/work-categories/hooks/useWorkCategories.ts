import { useEffect, useState } from "react";
import {
  workCategoriesGet,
  workCategoryCreate,
  workCategoryUpdate,
  workCategoryDelete,
  type WorkCategoriesParams,
} from "../api/workCategoryApi";
import type { WorkCategoryItem, WorkCategoryCreateRequest, WorkCategoryUpdateRequest } from "../types/workCategory";

// ======================================
// WORK CATEGORIES HOOK
// ======================================

export const useWorkCategories = (params: WorkCategoriesParams) => {
  const [workCategories, setWorkCategories] = useState<WorkCategoryItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });

  const fetchWorkCategories = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await workCategoriesGet(params);
      setWorkCategories(res.data || []);
      setMetadata(res.metadata);
    } catch (err: any) {
      console.error("API Error:", err);
      setError(err.message || "Ma'lumot yuklashda xatolik yuz berdi");
      setWorkCategories([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkCategories();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params.page,
    params.size,
    params.search,
    params.sorts,
  ]);

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createWorkCategory = async (data: WorkCategoryCreateRequest) => {
    try {
      await workCategoryCreate(data);
      await fetchWorkCategories();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateWorkCategory = async (id: number, data: WorkCategoryUpdateRequest) => {
    try {
      await workCategoryUpdate(id, data);
      await fetchWorkCategories();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  const deleteWorkCategory = async (id: number) => {
    try {
      await workCategoryDelete(id);
      await fetchWorkCategories();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  };

  return {
    workCategories,
    loading,
    error,
    metadata,
    // CRUD
    createWorkCategory,
    updateWorkCategory,
    deleteWorkCategory,
    refetch: fetchWorkCategories,
  };
};

