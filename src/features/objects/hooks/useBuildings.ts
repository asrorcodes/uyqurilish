import { useEffect, useState } from "react";
import {
  buildingsGet,
  buildingCreate,
  buildingUpdate,
  buildingDelete,
  type BuildingsParams,
} from "../api/buildingApi";
import {
  type BuildingCreateRequest,
  type BuildingUpdateRequest,
} from "../types/building";

import type { BuildingItem } from "../types/building";

// ======================================
// BUILDINGS HOOK
// ======================================

export const useBuildings = (params: BuildingsParams) => {
  const [buildings, setBuildings] = useState<BuildingItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });

  const fetchBuildings = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await buildingsGet(params);
      setBuildings(res.data || []);
      setMetadata(res.metadata);
    } catch (err: any) {
      console.error("API Error:", err);
      setError(err.message || "Ma'lumot yuklashda xatolik yuz berdi");
      setBuildings([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBuildings();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params.page,
    params.size,
    params.search,
    params.status,
    params.sorts,
  ]);

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createBuilding = async (data: BuildingCreateRequest) => {
    try {
      await buildingCreate(data);
      await fetchBuildings();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateBuilding = async (id: number, data: BuildingUpdateRequest) => {
    try {
      await buildingUpdate(id, data);
      await fetchBuildings();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  const deleteBuilding = async (id: number) => {
    try {
      await buildingDelete(id);
      await fetchBuildings();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  };

  return {
    buildings,
    loading,
    error,
    metadata,
    // CRUD
    createBuilding,
    updateBuilding,
    deleteBuilding,
    refetch: fetchBuildings,
  };
};