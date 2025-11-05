import { useEffect, useState } from "react";
import {
  getCounterParties,
  createCounterParty,
  updateCounterParty,
  deleteCounterParty,
  type CounterPartiesParams,
  type CounterPartyItem,
  type CounterPartyCreateRequest,
  type CounterPartyUpdateRequest,
} from "../api/contractorsApi";

export const useContractors = (params: CounterPartiesParams = {}) => {
  const [contractors, setContractors] = useState<CounterPartyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });

  const fetchContractors = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getCounterParties(params);
      setContractors(res.data || []);
      setMetadata({
        page: res.metadata?.page ?? 0,
        size: res.metadata?.size ?? 10,
        total: res.metadata?.total ?? 0,
      });
    } catch (err: any) {
      console.error("API Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Ma'lumot yuklashda xatolik yuz berdi";
      setError(errorMessage);
      setContractors([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchContractors();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.page, params.size]);

  const createContractor = async (data: CounterPartyCreateRequest) => {
    try {
      await createCounterParty(data);
      await fetchContractors();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Kontragent qo'shishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const updateContractor = async (id: number, data: CounterPartyUpdateRequest) => {
    try {
      await updateCounterParty(id, data);
      await fetchContractors();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Kontragent yangilashda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const deleteContractor = async (id: number) => {
    try {
      await deleteCounterParty(id);
      await fetchContractors();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Kontragent o'chirishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  return {
    contractors,
    loading,
    error,
    metadata,
    createContractor,
    updateContractor,
    deleteContractor,
    refetch: fetchContractors,
  };
};

