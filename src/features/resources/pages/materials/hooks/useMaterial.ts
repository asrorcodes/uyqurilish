import { useEffect, useState } from "react";
import {
  materialsGet,
  materialCreate,
  materialUpdate,
  materialDelete,
  type MaterialsParams,
  type MaterialCreateRequest,
  type MaterialUpdateRequest,
} from "../api/materialApi";
import type { MaterialItem } from "../types/material";

// ======================================
// MATERIALS HOOK
// ======================================

export const useMaterials = (params: MaterialsParams) => {
  const [materials, setMaterials] = useState<MaterialItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 100,
    total: 0,
  });

  const fetchMaterials = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await materialsGet(params);
      // resourceTypeId ni id sifatida qo'shamiz
      const dataWithId = (res.data || []).map((item) => ({
        ...item,
        id: item.resourceTypeId,
      }));
      setMaterials(dataWithId);
      setMetadata(res.metadata);
    } catch (err: any) {
      console.error("API Error:", err);
      setError(err.message || "Ma'lumot yuklashda xatolik yuz berdi");
      setMaterials([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMaterials();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params.page,
    params.size,
    params.search,
    params.workCategoryId,
    params.sourceId,
    params.unitId,
    params.sorts,
  ]);

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createMaterial = async (data: MaterialCreateRequest) => {
    try {
      await materialCreate(data);
      await fetchMaterials();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateMaterial = async (id: number, data: MaterialUpdateRequest) => {
    try {
      await materialUpdate(id, data);
      await fetchMaterials();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  const deleteMaterial = async (id: number) => {
    try {
      await materialDelete(id);
      await fetchMaterials();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  };

  return {
    materials,
    loading,
    error,
    metadata,
    // CRUD
    createMaterial,
    updateMaterial,
    deleteMaterial,
    refetch: fetchMaterials,
  };
};