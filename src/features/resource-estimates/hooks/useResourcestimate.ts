import { useEffect, useState } from 'react';
import {
  resourceEstimatesGet,
  resourceEstimateCreate,
  resourceEstimateUpdate,
  resourceEstimateDelete,
  type ResourceEstimatesParams,
  type ResourceEstimateCreateRequest,
  type RequiredResourceUpdateRequest,
} from '../api/resourcesapi';
import type { ResourceEstimateItem } from '../types/resourcestimateTypes';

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
  const [usedTotal, setUsedTotal] = useState(0);
  const [moneyType, setMoneyType] = useState('UZS');

  const fetchResources = async () => {
    // Agar buildingId bo'lmasa, so'rov yubormaslik
    if (!params.buildingId) {
      setResources([]);
      setMetadata({ page: 0, size: 10, total: 0 });
      setTotalAmount(0);
      setUsedTotal(0);
      setMoneyType('UZS');
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const res = await resourceEstimatesGet(params);
      // API response ni to'g'ri handle qilish
      const items = res?.data?.items || res?.data || [];
      const itemsArray = Array.isArray(items) ? items : [];

      // resourceTypeId ni id sifatida qo'shamiz
      const dataWithId = itemsArray.map((item: any, index: number) => ({
        ...item,
        id: item.resourceTypeId || item.id || index,
      }));

      setResources(dataWithId);
      setMetadata(res?.metadata || { page: 0, size: 10, total: 0 });
      setTotalAmount(res?.data?.total || 0);
      setUsedTotal(res?.data?.usedTotal || 0);
      setMoneyType(res?.data?.moneyType || 'UZS');
    } catch (err: any) {
      console.error('API Error:', err);
      setError(err.message || "Ma'lumot yuklashda xatolik yuz berdi");
      setResources([]);
      setMetadata({ page: 0, size: 10, total: 0 });
      setTotalAmount(0);
      setUsedTotal(0);
      setMoneyType('UZS');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchResources();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params.page,
    params.size,
    params.search,
    params.type,
    params.workCategoryId,
    params.categoryId,
    params.buildingId,
    params.sectionId,
    params.sorts,
  ]);

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createResource = async (data: ResourceEstimateCreateRequest) => {
    try {
      await resourceEstimateCreate(data);
      await fetchResources();
      return { success: true };
    } catch (err: any) {
      console.error('Create Error:', err);
      return { success: false, error: err.message };
    }
  };

  const updateResource = async (
    id: number,
    editingData: ResourceEstimateCreateRequest
  ) => {
    try {
      // Find original row from resources
      const originalRow = resources.find((r) => r.resourceTypeId === id);
      if (!originalRow) {
        return { success: false, error: 'Resurs topilmadi' };
      }

      // Build RequiredResourceUpdateRequest
      const updateRequest: RequiredResourceUpdateRequest = {
        type: params.type || 'WORK',
        resourceCode: editingData.code,
        resourceName: editingData.name,
        unit: originalRow.unit,
        amount: originalRow.amount,
        unitPrice: originalRow.price,
        moneyTypeId: 1, // TODO: get from backend
        requiredWorkId: 1, // TODO: get from backend
      };

      await resourceEstimateUpdate(id, updateRequest);
      await fetchResources();
      return { success: true };
    } catch (err: any) {
      console.error('Update Error:', err);
      return { success: false, error: err.message };
    }
  };

  const deleteResource = async (id: number) => {
    try {
      await resourceEstimateDelete(id);
      await fetchResources();
      return { success: true };
    } catch (err: any) {
      console.error('Delete Error:', err);
      return { success: false, error: err.message };
    }
  };

  return {
    resources,
    loading,
    error,
    metadata,
    totalAmount,
    usedTotal,
    moneyType,
    // CRUD
    createResource,
    updateResource,
    deleteResource,
    refetch: fetchResources,
  };
};
