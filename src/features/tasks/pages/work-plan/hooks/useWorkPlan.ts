import { useEffect, useState, useCallback, useRef } from "react";
import {
  worksRequiredGet,
  worksRequiredCreate,
  worksRequiredUpdate,
  worksRequiredDelete,
  getWorkTypeUnits,
  getMoneyTypes,
  getRequiredResources,
  createResource,
  updateResource,
  deleteResource,
  type WorksRequiredParams,
  type WorkCreateRequest,
  type WorkUpdateRequest,
  type ResourceCreateRequest,
  type ResourceUpdateRequest,
  getBrigadirs,
  getWorkRequiredById,
  getResourceTypes,
  type ResourceType,
} from "../api/workplanApi";
import type {
  WorkItem,
  UnitItem,
  MoneyTypeItem,
  ResourceItem,
  WorkPlanData,
} from "../types/workPlan";

// ======================================
// WORKS REQUIRED HOOK
// ======================================

export const useWorksRequired = (
  params: WorksRequiredParams & { infiniteScroll?: boolean },
) => {
  const {
    infiniteScroll = false,
    size: paramSize = 10,
    ...restParams
  } = params;
  const size = infiniteScroll ? (params.size ?? 20) : paramSize;

  const [works, setWorks] = useState<WorkItem[]>([]);
  const [allData, setAllData] = useState<WorkItem[]>([]);
  const [currentPage, setCurrentPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [resources, setResources] = useState<ResourceType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });
  const paramsRef = useRef(restParams);
  paramsRef.current = restParams;

  const fetchWorksPage = useCallback(
    async (pageNum: number, append: boolean, signal?: AbortSignal) => {
      const p = {
        ...paramsRef.current,
        page: pageNum,
        size,
      };
      if (append) {
        setLoadingMore(true);
        setLoading(false);
      } else {
        setLoading(true);
        setLoadingMore(false);
      }
      setError(null);
      try {
        const res = await worksRequiredGet(p);
        if (signal?.aborted) return;
        const data = res.data || [];
        const total = res.metadata?.total ?? 0;
        setMetadata(res.metadata ?? { page: pageNum, size, total });

        if (infiniteScroll) {
          if (append) {
            setAllData((prev) => {
              const updated = [...prev, ...data];
              setHasMore(updated.length < total);
              return updated;
            });
            setLoadingMore(false);
          } else {
            setAllData(data);
            setHasMore(data.length < total);
            setLoading(false);
          }
          setCurrentPage(pageNum);
        } else {
          setWorks(data);
          setLoading(false);
        }
      } catch (err: any) {
        if (err?.name === "AbortError" || err?.name === "CanceledError") return;
        console.error("API Error:", err);
        setError(err.message || "Ma'lumot yuklashda xatolik yuz berdi");
        if (!append) {
          setWorks([]);
          if (infiniteScroll) setAllData([]);
          setLoading(false);
        } else {
          setLoadingMore(false);
        }
      }
    },
    [size, infiniteScroll],
  );

  const fetchWorks = useCallback(() => {
    if (infiniteScroll) {
      setAllData([]);
      setCurrentPage(0);
      setHasMore(true);
      fetchWorksPage(0, false);
    } else {
      fetchWorksPage(paramsRef.current.page ?? 0, false);
    }
  }, [infiniteScroll, fetchWorksPage]);

  const loadMore = useCallback(() => {
    if (!infiniteScroll || !hasMore || loading || loadingMore) return;
    fetchWorksPage(currentPage + 1, true);
  }, [
    infiniteScroll,
    hasMore,
    loading,
    loadingMore,
    currentPage,
    fetchWorksPage,
  ]);

  const fetchResources = async () => {
    try {
      const res = await getResourceTypes({
        page: 0,
        size: 100,
      });
      setResources(res);
    } catch (err: any) {
      setError(err.message || "Ma'lumot yuklashda xatolik yuz berdi");
    }
  };

  useEffect(() => {
    fetchResources();
  }, []);

  useEffect(() => {
    if (infiniteScroll) {
      setAllData([]);
      setCurrentPage(0);
      setHasMore(true);
      const abort = new AbortController();
      fetchWorksPage(0, false, abort.signal);
      return () => abort.abort();
    } else {
      fetchWorksPage(params.page ?? 0, false);
    }
  }, [
    JSON.stringify({
      ...restParams,
      page: infiniteScroll ? undefined : params.page,
    }),
    infiniteScroll,
  ]);

  // ======================================
  // PARENT WORKS CRUD
  // ======================================

  const createWork = async (data: WorkCreateRequest) => {
    try {
      await worksRequiredCreate(data);
      await fetchWorks();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      return { success: false, error: err.message };
    }
  };

  const updateWork = async (id: number, data: WorkUpdateRequest) => {
    try {
      await worksRequiredUpdate(id, data);
      await fetchWorks();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      return { success: false, error: err.message };
    }
  };

  const fetchWorkById = async (
    id: number,
  ): Promise<
    { success: true; data: WorkPlanData } | { success: false; error: string }
  > => {
    try {
      const data = await getWorkRequiredById(id);
      console.log("data", data);

      return { success: true, data: data as WorkPlanData };
    } catch (err: any) {
      console.error("Fetch Work Error:", err);
      return { success: false, error: err.message };
    }
  };

  const deleteWork = async (id: number) => {
    try {
      await worksRequiredDelete(id);
      await fetchWorks();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  };

  // ======================================
  // RESOURCES (CHILDREN) CRUD
  // ======================================

  // GET Resources
  const getResources = async (
    requiredWorkId: number,
    start?: string,
    end?: string,
  ) => {
    try {
      const res = await getRequiredResources(
        requiredWorkId,
        0,
        100,
        start,
        end,
      );
      return ((res.data as ResourceItem[]) || []).map(
        (resource: ResourceItem) =>
          ({
            id: resource.id,
            categoryName: resource.type,
            workCode: resource.resourceCode,
            workTypeName: resource.resourceName,
            workTypeUnit: resource.unit || "",
            amount: resource.amount,
            moneyType: resource.moneyType,
            moneyTypeId: resource.moneyTypeId,
            unitPrice: resource.unitPrice,
            total: resource.amount * resource.unitPrice,
            status: "",
            buildingSectionName: "",
            buildingSectionId: 0,
            start: "",
            end: "",
            comment: null,
            isResource: true,
            requiredWorkId: resource.requiredWorkId,
            usedAmount: resource.usedAmount,
            totalUsedPrice: resource.totalUsedPrice,
            diffTotalPrice: resource.diffTotalPrice,
          }) as WorkItem,
      );
    } catch (err: any) {
      console.error("Resources Error:", err);
      return [];
    }
  };

  // 🆕 CREATE Resource
  const createResourceItem = async (data: ResourceCreateRequest) => {
    try {
      await createResource(data);
      await fetchWorks(); // Refresh parent works
      return { success: true };
    } catch (err: any) {
      console.error("Create Resource Error:", err);
      return { success: false, error: err.message };
    }
  };

  // 🆕 UPDATE Resource
  const updateResourceItem = async (
    id: number,
    data: ResourceUpdateRequest,
  ) => {
    try {
      await updateResource(id, data);
      await fetchWorks(); // Refresh parent works
      return { success: true };
    } catch (err: any) {
      console.error("Update Resource Error:", err);
      return { success: false, error: err.message };
    }
  };

  // 🆕 DELETE Resource
  const deleteResourceItem = async (id: number) => {
    try {
      await deleteResource(id);
      await fetchWorks(); // Refresh parent works
      return { success: true };
    } catch (err: any) {
      console.error("Delete Resource Error:", err);
      return { success: false, error: err.message };
    }
  };

  const displayWorks = infiniteScroll ? allData : works;

  return {
    works: displayWorks,
    loading,
    loadingMore: infiniteScroll ? loadingMore : false,
    hasMore: infiniteScroll ? hasMore : false,
    loadMore: infiniteScroll ? loadMore : undefined,
    error,
    metadata,
    // Parent CRUD
    createWork,
    updateWork,
    deleteWork,
    // Resources CRUD
    getResources,
    createResourceItem,
    updateResourceItem,
    deleteResourceItem,
    refetch: fetchWorks,
    fetchWorkById,
    resources,
  };
};

// ======================================
// WORK TYPE UNITS HOOK
// ======================================

export const useWorkTypeUnits = () => {
  const [units, setUnits] = useState<UnitItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchUnits = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getWorkTypeUnits();
        setUnits(res.data || []);
      } catch (err: any) {
        console.error("Units API Error:", err);
        setError(err.message || "Birliklar yuklashda xatolik");
        setUnits([]);
      } finally {
        setLoading(false);
      }
    };

    fetchUnits();
  }, []);

  return { units, loading, error };
};

// ======================================
// MONEY TYPES HOOK
// ======================================

export const useMoneyTypes = () => {
  const [moneyTypes, setMoneyTypes] = useState<MoneyTypeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchMoneyTypes = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await getMoneyTypes();
        setMoneyTypes(res.data || []);
      } catch (err: any) {
        console.error("Money Types API Error:", err);
        setError(err.message || "Pul birliklari yuklashda xatolik");
        setMoneyTypes([]);
      } finally {
        setLoading(false);
      }
    };

    fetchMoneyTypes();
  }, []);

  return { moneyTypes, loading, error };
};

export const useBrigadirs = (requiredWorkId?: number) => {
  const [brigadirs, setBrigadirs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchBrigadirs = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getBrigadirs(requiredWorkId);
      setBrigadirs(res.data || []);
    } catch (err: any) {
      console.error("Brigadirs API Error:", err);
      setError(err.message || "Brigadirlar yuklashda xatolik");
      setBrigadirs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBrigadirs();
  }, [requiredWorkId]);

  return { brigadirs, loading, error, refetch: fetchBrigadirs };
};
