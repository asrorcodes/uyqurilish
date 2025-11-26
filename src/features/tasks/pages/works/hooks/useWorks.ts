import { useEffect, useState, useMemo, useCallback } from "react";
import {
  getWorks,
  updateWork,
  deleteWork,
  getWorkOrderResources,
  type WorksParams,
} from "../api/worksApi";
import type {
  WorkItem,
  WorkUpdateRequest,
  WorkOrderResourceItem,
  WorkOrderResourceTab,
} from "../types/works";
import { api } from "@/shared/lib/axios";

// ======================================
// WORKS HOOK
// ======================================

export type { WorkOrderResourceItem } from "../types/works";

type UseWorkOrderResourcePoolingProps = {
  open: boolean;
  /** Ma'lum bir ishga tegishli resurslar uchun (ixtiyoriy) */
  requiredWorkId?: number;
  /** Tanlangan obyekt ID (resources/required uchun filter) */
  buildingId?: number;
  initialTab?: WorkOrderResourceTab;
};

export const useWorkOrderResourcePooling = ({
  open,
  requiredWorkId,
  buildingId,
  initialTab = "MATERIAL",
}: UseWorkOrderResourcePoolingProps) => {
  const DEFAULT_PAGE_SIZE = 10;

  const [tab, setTab] = useState<WorkOrderResourceTab>(initialTab);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(DEFAULT_PAGE_SIZE);
  const [metadata, setMetadata] = useState<{ page: number; size: number; total: number }>({
    page: 0,
    size: DEFAULT_PAGE_SIZE,
    total: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<WorkOrderResourceItem[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [unitPrices, setUnitPrices] = useState<Record<number, number>>({}); // For TECHNIQUE tab
  // Store all selected items across tabs: { resourceTypeId: { item, tab } }
  const [allSelectedItems, setAllSelectedItems] = useState<
    Record<number, { item: WorkOrderResourceItem; tab: WorkOrderResourceTab }>
  >({});

  // Reset pagination when switching tab (but preserve selections)
  useEffect(() => {
    if (!open) return;
    setPage(0);
    setMetadata((prev) => ({
      ...prev,
      page: 0,
    }));
    // Restore selectedIds for current tab from allSelectedItems
    const currentTabSelectedIds = Object.entries(allSelectedItems)
      .filter(([_, { tab: itemTab }]) => itemTab === tab)
      .map(([id]) => Number(id));
    setSelectedIds(currentTabSelectedIds);
  }, [tab, open, allSelectedItems]);

  // Clear all selections when modal closes
  useEffect(() => {
    if (!open) {
      setPage(0);
      setSearch("");
      setSize(DEFAULT_PAGE_SIZE);
      setSelectedIds([]);
      setQuantities({});
      setUnitPrices({});
      setAllSelectedItems({});
      setMetadata({
        page: 0,
        size: DEFAULT_PAGE_SIZE,
        total: 0,
      });
    }
  }, [open]);

  const fetchResources = useCallback(async () => {
    if (!open) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      let response;
      
      if (requiredWorkId) {
        // Agar requiredWorkId bo'lsa, ma'lum bir ishga tegishli resurslarni olish
        response = await getWorkOrderResources(requiredWorkId, {
          type: tab,
          page,
          size,
          search: search.trim() || undefined,
        });
      } else {
        // Agar requiredWorkId bo'lmasa, tanlangan obyekt bo'yicha barcha resurslarni olish
        const query = new URLSearchParams();
        query.append("type", tab);
        query.append("page", String(page));
        query.append("size", String(size));
        if (search.trim()) {
          query.append("search", search.trim());
        }
        // ✅ Tanlangan obyekt bo'yicha filter
        if (buildingId) {
          query.append("buildingId", String(buildingId));
        }
        
        const res = await api.get<{
          data: {
            items?: WorkOrderResourceItem[];
            moneyType?: string;
            total?: number;
            usedTotal?: number;
          } | WorkOrderResourceItem[];
          metadata?: { page: number; size: number; total: number };
        }>(`/resources/required?${query.toString()}`);
        
        // Response structure: { data: { items: [...] }, metadata: {...} } yoki { data: [...], metadata: {...} }
        const items = (Array.isArray(res.data?.data) 
          ? res.data.data 
          : (res.data?.data as any)?.items || res.data?.data || []) as WorkOrderResourceItem[];
        const itemsArray = Array.isArray(items) ? items : [];
        
        response = {
          data: itemsArray,
          metadata: res.data?.metadata || { page, size, total: itemsArray.length },
        };
      }

      setItems(response.data || []);
      setMetadata(
        response.metadata || {
          page,
          size,
          total: (response.data || []).length,
        }
      );
    } catch (err: any) {
      console.error("Resource Pooling Error:", err);
      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Ma'lumot yuklashda xatolik yuz berdi"
      );
      setItems([]);
      setMetadata((prev) => ({
        ...prev,
        total: 0,
      }));
    } finally {
      setLoading(false);
    }
  }, [open, requiredWorkId, buildingId, tab, page, size, search]);

  // Fetch resources
  useEffect(() => {
    if (!open) return;
    fetchResources();
  }, [open, fetchResources]);

  const allSelected = useMemo(
    () => items.length > 0 && items.every((i) => selectedIds.includes(i.resourceTypeId)),
    [items, selectedIds]
  );

  const toggleSelect = (id: number, item: WorkOrderResourceItem) => {
    const isSelected = selectedIds.includes(id);
    
    if (isSelected) {
      // Remove from selection
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      setAllSelectedItems((prev) => {
        const newState = { ...prev };
        delete newState[id];
        return newState;
      });
    } else {
      // Add to selection
      setSelectedIds((prev) => [...prev, id]);
      setQuantities((prev) => (prev[id] !== undefined ? prev : { ...prev, [id]: 0 }));
      setAllSelectedItems((prev) => ({
        ...prev,
        [id]: { item, tab },
      }));
    }
  };

  const toggleSelectAll = () => {
    if (allSelected) {
      // Deselect all current tab items
      const idsToRemove = items.map((i) => i.resourceTypeId);
      setSelectedIds((prev) => prev.filter((id) => !idsToRemove.includes(id)));
      setAllSelectedItems((prev) => {
        const newState = { ...prev };
        idsToRemove.forEach((id) => delete newState[id]);
        return newState;
      });
    } else {
      // Select all current tab items
      const idsToAdd = items.map((i) => i.resourceTypeId).filter((id) => !selectedIds.includes(id));
      setSelectedIds((prev) => [...prev, ...idsToAdd]);
      idsToAdd.forEach((id) => {
        const item = items.find((i) => i.resourceTypeId === id);
        if (item) {
          setQuantities((prev) => (prev[id] !== undefined ? prev : { ...prev, [id]: 0 }));
          setAllSelectedItems((prev) => ({
            ...prev,
            [id]: { item, tab },
          }));
        }
      });
    }
  };

  const updateQuantity = (id: number, quantity: number) => {
    setQuantities((prev) => ({ ...prev, [id]: quantity }));
  };

  const updateUnitPrice = (id: number, price: number) => {
    setUnitPrices((prev) => ({ ...prev, [id]: price }));
  };

  // Get all selected items across both tabs
  const getAllSelectedItems = () => {
    return Object.values(allSelectedItems).map(({ item, tab }) => ({
      ...item,
      amount: quantities[item.resourceTypeId] ?? 0,
      price: tab === "TECHNIQUE" ? (unitPrices[item.resourceTypeId] ?? item.price ?? 0) : (item.price ?? 0),
      tab,
    }));
  };

  // Get selected items for current tab only
  const getSelectedItems = () => {
    return items
      .filter((i) => selectedIds.includes(i.resourceTypeId))
      .map((i) => ({ ...i, amount: quantities[i.resourceTypeId] ?? 0 }));
  };

  const reset = () => {
    setSelectedIds([]);
    setQuantities({});
    setUnitPrices({});
    setPage(0);
    setSearch("");
    setSize(DEFAULT_PAGE_SIZE);
     setAllSelectedItems({});
     setMetadata({
       page: 0,
       size: DEFAULT_PAGE_SIZE,
       total: 0,
     });
  };

  return {
    // State
    tab,
    search,
    page,
    size,
    loading,
    error,
    items,
    total: metadata.total,
    selectedIds,
    quantities,
    unitPrices,
    allSelected,
    allSelectedItems,
    
    // Actions
    setTab,
    setSearch,
    setPage,
    setSize,
    toggleSelect,
    toggleSelectAll,
    updateQuantity,
    updateUnitPrice,
    getSelectedItems,
    getAllSelectedItems,
    refetch: fetchResources,
    reset,
  };
};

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

