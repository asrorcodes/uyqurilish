import { useEffect, useState } from "react";
import {
  getWorks,
  updateWork,
  deleteWork,
  type WorksParams,
} from "../api/worksApi";
import type { WorkItem, WorkUpdateRequest } from "../types/works";

export const useWorks = (params: WorksParams) => {
  const [works, setWorks] = useState<WorkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 20, // Default size optimallashtirildi
    total: 0,
  });

  const fetchWorks = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getWorks(params);
      setWorks(res.data || []);
      setMetadata(res.metadata);
    } catch (err: any) {
      console.error("API Error:", err);
      setError(err.message || "Ma'lumot yuklashda xatolik yuz berdi");
      setWorks([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorks();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    params.page,
    params.size,
    params.search,
    params.bossId,
    params.buildingId,
    params.workCategoryId,
    params.status,
    params.sorts,
  ]);

  // ======================================
  // UPDATE OPERATION
  // ======================================

  const updateWorkItem = async (id: number, data: WorkUpdateRequest) => {
    try {
      await updateWork(id, data);
      await fetchWorks();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  // ======================================
  // DELETE OPERATION
  // ======================================

  const deleteWorkItem = async (id: number) => {
    try {
      await deleteWork(id);
      await fetchWorks();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  };

  return {
    works,
    loading,
    error,
    metadata,
    updateWorkItem,
    deleteWorkItem,
    refetch: fetchWorks,
  };
};

