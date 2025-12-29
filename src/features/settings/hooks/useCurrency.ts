import { useEffect, useState } from 'react';
import {
  createMoneyType,
  deleteMoneyType,
  getMoneyTypes,
  updateMoneyType,
  type MoneyTypeCreateRequest,
  type MoneyTypeItem,
  type MoneyTypesParams,
  type MoneyTypeUpdateRequest,
} from '../api/moneyTypesApi';

export const useCurrency = (params: MoneyTypesParams) => {
  const [currency, setCurrency] = useState<MoneyTypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });

  const fetchMoneyTypes = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getMoneyTypes(params);
      setCurrency(res.data || []);
      setMetadata({
        page: res.metadata?.page ?? 0,
        size: res.metadata?.size ?? 10,
        total: res.metadata?.total ?? 0,
      });
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Ma'lumot yuklashda xatolik yuz berdi";
      setError(errorMessage);
      setCurrency([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMoneyTypes();
  }, [params.page, params.size]);

  const createType = async (data: MoneyTypeCreateRequest) => {
    try {
      const createdTag = await createMoneyType(data);
      await fetchMoneyTypes();
      return { success: true, data: createdTag };
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Pul turi qo'shishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const updateType = async (id: number, data: MoneyTypeUpdateRequest) => {
    try {
      const updatedTag = await updateMoneyType(id, data);
      await fetchMoneyTypes();
      return { success: true, data: updatedTag };
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        'Pul turini yangilashda xatolik';
      return { success: false, error: errorMessage };
    }
  };

  const deleteType = async (id: number) => {
    try {
      await deleteMoneyType(id);
      await fetchMoneyTypes();
      return { success: true };
    } catch (err: any) {
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Pul turini o'chirishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  return {
    currency,
    loading,
    error,
    metadata,
    createType,
    updateType,
    deleteType,
    refetch: fetchMoneyTypes,
  };
};
