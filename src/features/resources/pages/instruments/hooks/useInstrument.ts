import { useEffect, useState } from "react";
import {
  instrumentCreate,
  instrumentDelete,
  instrumentsGet,
  instrumentUpdate,
  type InstrumentsParams,
} from "../api/instrumentapi";
import type {
  InstrumentCreateRequest,
  InstrumentItem,
  InstrumentUpdateRequest,
} from "../types/instrumentTypes";

// ======================================
// INSTRUMENTS HOOK
// ======================================

export const useInstruments = (params: InstrumentsParams) => {
  const [instruments, setInstruments] = useState<InstrumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });

  const fetchInstruments = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await instrumentsGet(params);
      // resourceTypeId ni id sifatida qo'shamiz
      const dataWithId = (res.data || []).map((item) => ({
        ...item,
        id: item.resourceTypeId,
      }));
      setInstruments(dataWithId);
      setMetadata(res.metadata);
    } catch (err: any) {
      console.error("API Error:", err);
      setError(err.message || "Маълумот юклашда хатолик юз берди");
      setInstruments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInstruments();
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

  // ======================================
  // CRUD OPERATIONS
  // ======================================

  const createInstrument = async (data: InstrumentCreateRequest) => {
    try {
      await instrumentCreate(data);
      await fetchInstruments();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateInstrument = async (
    id: number,
    data: InstrumentUpdateRequest,
  ) => {
    try {
      await instrumentUpdate(id, data);
      await fetchInstruments();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  const deleteInstrument = async (id: number) => {
    try {
      await instrumentDelete(id);
      await fetchInstruments();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  };

  return {
    instruments,
    loading,
    error,
    metadata,
    // CRUD
    createInstrument,
    updateInstrument,
    deleteInstrument,
    refetch: fetchInstruments,
  };
};
