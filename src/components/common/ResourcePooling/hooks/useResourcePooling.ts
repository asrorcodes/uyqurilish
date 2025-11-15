import { useEffect, useMemo, useState } from "react";
import { api } from "@/shared/lib/axios";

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
};

type UseResourcePoolingProps = {
  open: boolean;
  requiredWorkId?: number; // API ga requiredWorkId kerak
  initialTab?: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
};

export const useResourcePooling = ({ open, requiredWorkId, initialTab = "MATERIAL" }: UseResourcePoolingProps) => {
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
  const [allSelectedItems, setAllSelectedItems] = useState<Record<number, { item: ResourceItem; tab: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE" }>>({});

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

  // Fetch resources
  useEffect(() => {
    if (!open || !requiredWorkId) return;
    
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        // Yangi API endpoint: pto/works/required/{requiredWorkId}/resources/all
        const res = await api.get(`/pto/works/required/${requiredWorkId}/resources/all`, {
          params: {
            type: tab,
            page,
            size,
            search: search.trim() || undefined,
          },
        });
        
        const data = (res.data?.data || []) as ResourceItem[];
        const meta = res.data?.metadata || { total: 0 };
        
        setItems(data);
        setTotal(meta.total || data.length);
      } catch (e: any) {
        setError(e?.response?.data?.message || e.message || "Yuklashda xatolik");
      } finally {
        setLoading(false);
      }
    };
    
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
    total,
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
    reset,
  };
};

