import { useEffect, useState } from "react";
import {
  resourceEstimatesGet,
  resourceEstimateCreate,
  resourceEstimateUpdate,
  resourceEstimateDelete,
  type ResourceEstimatesParams,
  type ResourceEstimateCreateRequest,
  type ResourceEstimateUpdateRequest,
} from "../api/resourcesapi";
import type { ResourceEstimateItem } from "../types/resourcestimateTypes";

// ======================================
// RESOURCE ESTIMATES HOOK (SHARED)
// ======================================

export const useResourceEstimates = (params: ResourceEstimatesParams) => {
  const [resources, setResources] = useState<ResourceEstimateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });
  const [totalAmount, setTotalAmount] = useState(0);
  const [moneyType, setMoneyType] = useState("UZS");

  const fetchResources = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await resourceEstimatesGet(params);
      // resourceTypeId ni id sifatida qo'shamiz
      const dataWithId = (res.data.items || []).map((item) => ({
        ...item,
        id: item.resourceTypeId,
      }));
      setResources(dataWithId);
      setMetadata(res.metadata);
      setTotalAmount(res.data.total || 0);
      setMoneyType(res.data.moneyType || "UZS");
    } catch (err: any) {
      console.error("API Error:", err);
      setError(err.message || "Ma'lumot yuklashda xatolik yuz berdi");
      setResources([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
  }, [JSON.stringify(params)]);

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createResource = async (data: ResourceEstimateCreateRequest) => {
    try {
      await resourceEstimateCreate(data);
      await fetchResources();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateResource = async (
    id: number,
    data: ResourceEstimateUpdateRequest
  ) => {
    try {
      await resourceEstimateUpdate(id, data);
      await fetchResources();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  const deleteResource = async (id: number) => {
    try {
      await resourceEstimateDelete(id);
      await fetchResources();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  };

  return {
    resources,
    loading,
    error,
    metadata,
    totalAmount,
    moneyType,
    // CRUD
    createResource,
    updateResource,
    deleteResource,
    refetch: fetchResources,
  };
};