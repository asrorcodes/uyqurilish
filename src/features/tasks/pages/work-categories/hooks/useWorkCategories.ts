import { useEffect, useState } from "react";
import {
  getWorkCategories,
  createWorkCategory as createWorkCategoryApi,
  updateWorkCategory as updateWorkCategoryApi,
  deleteWorkCategory as deleteWorkCategoryApi,
  type WorkCategoriesQueryParams,
} from "@/components/common/work-categories";
import type {
  WorkCategoryCreateRequest,
  WorkCategoryItem,
  WorkCategoryUpdateRequest,
} from "@/types/categories";

// ======================================
// WORK CATEGORIES HOOK
// ======================================

export const useWorkCategories = (params: WorkCategoriesQueryParams) => {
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
      const res = await getWorkCategories(params);
      setWorkCategories(res.data || []);
      setMetadata(res.metadata);
    } catch (err: any) {
      console.error("API Error:", err);
      setError(err.message || "Маълумот юклашда хатолик юз берди");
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
      await createWorkCategoryApi(data);
      await fetchWorkCategories();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateWorkCategory = async (id: number, data: WorkCategoryUpdateRequest) => {
    try {
      await updateWorkCategoryApi(id, data);
      await fetchWorkCategories();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  const deleteWorkCategory = async (id: number) => {
    try {
      await deleteWorkCategoryApi(id);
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

