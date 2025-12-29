import { useEffect, useState } from 'react';
import {
  getTariffs,
  tariffCreate,
  tariffUpdate,
  tariffDelete,
} from '../api/tariffsApi';
import type {
  CreateTariffRequest,
  TariffItem,
  UpdateTariffRequest,
} from '../types';

export const useTariffs = () => {
  const [tariffs, setTariffs] = useState<TariffItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });

  useEffect(() => {
    fetchTarrifs();
  }, []);

  const createTariff = async (data: CreateTariffRequest) => {
    try {
      await tariffCreate(data);
      await fetchTarrifs();
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  };

  const updateTariff = async (id: number, data: UpdateTariffRequest) => {
    try {
      await tariffUpdate(id, data);
      await fetchTarrifs();
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  };

  const deleteTariff = async (id: number) => {
    try {
      await tariffDelete(id);
      await fetchTarrifs();
      return { success: true };
    } catch (error: any) {
      return { success: false, message: error.message };
    }
  };

  const fetchTarrifs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getTariffs();
      setTariffs(Array.isArray(res.data) ? res.data : []);
      setMetadata(res.metadata);
      return { success: true, data: res };
    } catch (error: any) {
      console.error('API Error:', error);
      setError(error.message || "Ma'lumot yuklashda xatolik yuz berdi");
      setTariffs([]);
      return { success: false, message: error.message };
    } finally {
      setLoading(false);
    }
  };

  return {
    loading,
    error,
    metadata,
    createTariff,
    updateTariff,
    deleteTariff,
    tariffs,
    refetch: fetchTarrifs,
  };
};
