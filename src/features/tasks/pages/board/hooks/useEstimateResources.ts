import { useEffect, useMemo, useState, useCallback } from "react";
import { api } from "@/shared/lib/axios";

// API'dan keladigan estimate resource item tipi
export type EstimateResourceItem = {
  materialType: string;
  code: string;
  amount: number;
  resourceTypeId: number;
  unit: string;
  url: string;
  isFavorite: boolean;
  planAmount: number;
  usedAmount: number;
  estimateAmount: number | null;
};

// ResourcePooling hook uchun transform qilingan item tipi
export type ResourceItem = {
  materialType: string;
  code: string;
  amount: number;
  price: number;
  moneyType: string;
  moneyTypeId: number;
  resourceTypeId: number;
  unit: string;
  unitId: number;
  sourceName: string;
  categoryName: string;
  categoryId: number;
  sourceId: number;
  comment: string | null;
  url: string;
  createdAt: string;
  favorite: boolean;
  planAmount?: number;
  usedAmount?: number;
  estimateAmount?: number | null;
};

type UseEstimateResourcesProps = {
  open: boolean;
  requiredWorkId?: number;
  workAmount?: number;
  initialTab?: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
};

export const useEstimateResources = ({
  open,
  requiredWorkId,
  workAmount = 0,
  initialTab = "MATERIAL",
}: UseEstimateResourcesProps) => {
  const DEFAULT_PAGE_SIZE = 10;

  const [tab, setTab] = useState<"MATERIAL" | "INSTRUMENT" | "TECHNIQUE">(initialTab);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(DEFAULT_PAGE_SIZE);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<ResourceItem[]>([]);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [unitPrices, setUnitPrices] = useState<Record<number, number>>({});
  // Store all selected items across tabs: { resourceTypeId: { item, tab } }
  const [allSelectedItems, setAllSelectedItems] = useState<
    Record<number, { item: ResourceItem; tab: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE" }>
  >({});

  // Transform EstimateResourceItem to ResourceItem
  const transformItem = (item: EstimateResourceItem): ResourceItem => {
    return {
      materialType: item.materialType,
      code: item.code,
      amount: item.amount,
      price: 0, // API'dan kelmaydi
      moneyType: "",
      moneyTypeId: 0,
      resourceTypeId: item.resourceTypeId,
      unit: item.unit,
      unitId: 0,
      sourceName: "",
      categoryName: "",
      categoryId: 0,
      sourceId: 0,
      comment: null,
      url: item.url,
      createdAt: "",
      favorite: item.isFavorite,
      planAmount: item.planAmount,
      usedAmount: item.usedAmount,
      estimateAmount: item.estimateAmount,
    };
  };

  // Reset pagination when switching tab (but preserve selections)
  useEffect(() => {
    if (!open) return;
    setPage(0);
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
    }
  }, [open]);

  // Fetch function
  const fetchData = useCallback(async (customWorkAmount?: number) => {
    if (!open || !requiredWorkId) return;

    try {
      setLoading(true);
      setError(null);

      // Use customWorkAmount if provided, otherwise use workAmount from props
      // eslint-disable-next-line react-hooks/exhaustive-deps
      const amountToUse = customWorkAmount !== undefined ? customWorkAmount : workAmount;

      // Build params manually to handle multiple sort parameters correctly
      const params = new URLSearchParams();
      if (amountToUse !== undefined) params.append('workAmount', String(amountToUse));
      if (tab) params.append('type', tab);
      params.append('page', String(page));
      params.append('size', String(size));
      if (search.trim()) params.append('search', search.trim());
      // Add multiple sort parameters
      params.append('sort', 'planAmount,desc');
      params.append('sort', 'amount,desc');
      params.append('sort', 'estimateAmount,desc');

      const res = await api.get<{
        data: EstimateResourceItem[];
        statusCode: number;
        message: string | null;
        metadata?: { page: number; size: number; total: number };
      }>(`/works/boards/requires/${requiredWorkId}/estimate-resources?${params.toString()}`);

      const data = (res.data?.data || []) as EstimateResourceItem[];
      const meta = res.data?.metadata || { total: 0 };

      // Transform items
      const transformedItems = data.map(transformItem);

      setItems(transformedItems);
      setTotal(meta.total || transformedItems.length);
    } catch (e: any) {
      setError(e?.response?.data?.message || e.message || "Yuklashda xatolik");
    } finally {
      setLoading(false);
    }
  }, [open, requiredWorkId, tab, page, size, search]);

  // Fetch resources from estimate-resources endpoint
  // Note: workAmount is not in dependencies to prevent auto-fetch when it changes
  // Use refetch() with custom workAmount parameter instead
  useEffect(() => {
    fetchData();
  }, [open, requiredWorkId, tab, page, size, search]);

  const allSelected = useMemo(
    () => items.length > 0 && items.every((i) => selectedIds.includes(i.resourceTypeId)),
    [items, selectedIds]
  );

  const toggleSelect = (id: number, item: ResourceItem) => {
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
      // Deselect all on current page
      const currentPageIds = items.map((i) => i.resourceTypeId);
      setSelectedIds((prev) => prev.filter((id) => !currentPageIds.includes(id)));
      setAllSelectedItems((prev) => {
        const newState = { ...prev };
        currentPageIds.forEach((id) => {
          delete newState[id];
        });
        return newState;
      });
    } else {
      // Select all on current page
      const currentPageIds = items.map((i) => i.resourceTypeId);
      setSelectedIds((prev) => {
        const newIds = [...prev];
        currentPageIds.forEach((id) => {
          if (!newIds.includes(id)) {
            newIds.push(id);
            setQuantities((prev) => (prev[id] !== undefined ? prev : { ...prev, [id]: 0 }));
            setAllSelectedItems((prev) => ({
              ...prev,
              [id]: { item: items.find((i) => i.resourceTypeId === id)!, tab },
            }));
          }
        });
        return newIds;
      });
    }
  };

  const updateQuantity = (id: number, value: number) => {
    setQuantities((prev) => ({ ...prev, [id]: value }));
  };

  const updateUnitPrice = (id: number, value: number) => {
    setUnitPrices((prev) => ({ ...prev, [id]: value }));
  };

  const getAllSelectedItems = (): Array<ResourceItem & { tab: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE" }> => {
    return Object.entries(allSelectedItems).map(([_, { item, tab }]) => ({
      ...item,
      tab,
    }));
  };

  return {
    tab,
    search,
    page,
    size,
    loading,
    error,
    items,
    total,
    selectedIds,
    quantities,
    unitPrices,
    allSelected,
    setTab,
    setSearch,
    setPage,
    setSize,
    toggleSelect,
    toggleSelectAll,
    updateQuantity,
    updateUnitPrice,
    getAllSelectedItems,
    refetch: fetchData,
  };
};

