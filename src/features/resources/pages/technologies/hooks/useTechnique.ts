import { useEffect, useState } from "react";
import {
  techniquesGet,
  techniqueCreate,
  techniqueUpdate,
  techniqueDelete,
  type TechniquesParams,
} from "../api/techniqueapi";
import type {
  TechniqueCreateRequest,
  TechniqueItem,
  TechniqueUpdateRequest,
} from "../types/techniqueTypes";

export const useTechniques = (params: TechniquesParams) => {
  const [techniques, setTechniques] = useState<TechniqueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({ page: 0, size: 10, total: 0 });

  const fetchTechniques = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await techniquesGet(params);
      const dataWithId = (res.data || []).map((item) => ({
        ...item,
        id: item.resourceTypeId,
      }));
      setTechniques(dataWithId);
      setMetadata(res.metadata);
    } catch (err: any) {
      console.error("API Error:", err);
      setError(err.message || "Ма'lumot юклашда хатолик юз берди");
      setTechniques([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTechniques();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params.page,
    params.size,
    params.search,
    params.workCategoryId,
    params.buildingId,
    params.unitId,
    params.sorts,
  ]);

  const createTechnique = async (data: TechniqueCreateRequest) => {
    try {
      await techniqueCreate(data);
      await fetchTechniques();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const updateTechnique = async (id: number, data: TechniqueUpdateRequest) => {
    try {
      await techniqueUpdate(id, data);
      await fetchTechniques();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  const deleteTechnique = async (id: number) => {
    try {
      await techniqueDelete(id);
      await fetchTechniques();
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  };

  return {
    techniques,
    loading,
    error,
    metadata,
    createTechnique,
    updateTechnique,
    deleteTechnique,
    refetch: fetchTechniques,
  };
};
