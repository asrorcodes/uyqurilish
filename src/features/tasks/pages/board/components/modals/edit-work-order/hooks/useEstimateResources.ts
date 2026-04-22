import { useEffect, useMemo, useState, useCallback, useRef } from "react";
import { api } from "@/shared/lib/axios";
import { getSelectionsResources, type SelectionsResourceItem } from "../api";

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
  /** workOrderId berilsa getSelectionsResources API ishlatiladi (CREATED bo'lmagan ustunlar uchun) */
  workOrderId?: number;
  workAmount?: number;
  initialTab?: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
  restrictQuantityToWarehouse?: boolean;
};

export const useEstimateResources = ({
  open,
  requiredWorkId,
  workOrderId,
  workAmount = 0,
  initialTab = "MATERIAL",
  restrictQuantityToWarehouse = false,
}: UseEstimateResourcesProps) => {
  const DEFAULT_PAGE_SIZE = 10;

  const [tab, setTab] = useState<"MATERIAL" | "INSTRUMENT" | "TECHNIQUE">(
    initialTab,
  );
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
    Record<
      number,
      { item: ResourceItem; tab: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE" }
    >
  >({});
  /** WAREHOUSEMAN: Миқдор Омбордадан ошганда qizil border uchun (ogohlantirish) */
  const [quantityExceededId, setQuantityExceededId] = useState<number | null>(
    null,
  );
  const exceededTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Track if we've already fetched for this combination of open + requiredWorkId
  const hasFetchedRef = useRef<string>("");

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

  // Reset pagination when switching tab (selectedIds faqat checkbox orqali o'zgaradi — allSelectedItems dan sync qilinmaydi)
  useEffect(() => {
    if (!open) return;
    setPage(0);
  }, [tab, open]);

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
      hasFetchedRef.current = ""; // Reset fetch tracking
    }
  }, [open]);

  // Transform SelectionsResourceItem to ResourceItem (getSelectionsResources uchun)
  const transformSelectionItem = (
    item: SelectionsResourceItem,
  ): ResourceItem => ({
    materialType: item.materialType,
    code: item.code,
    amount: item.amount,
    price: 0,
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
    url: item.url || "",
    createdAt: "",
    favorite: false,
    planAmount: item.planAmount,
    usedAmount: item.usedAmount,
    estimateAmount: null,
  });

  // Fetch function with AbortSignal support
  const fetchData = useCallback(
    async (customWorkAmount?: number, signal?: AbortSignal) => {
      if (!open) return;

      // --- getSelectionsResources API rejimi (workOrderId berilgan holat) ---
      if (workOrderId) {
        try {
          setLoading(true);
          setError(null);
          const res = await getSelectionsResources([workOrderId], tab);
          if (signal?.aborted) return;
          const transformedItems = (res.data || []).map(transformSelectionItem);
          setItems(transformedItems);
          setTotal(transformedItems.length);
          const fetchKey = `${open}-sel-${workOrderId}-${tab}`;
          hasFetchedRef.current = fetchKey;
        } catch (e: unknown) {
          const err = e as {
            name?: string;
            response?: { data?: { message?: string } };
            message?: string;
          };
          if (err.name === "CanceledError" || err.name === "AbortError") return;
          setError(
            err?.response?.data?.message || err.message || "Юклашда хатолик",
          );
        } finally {
          setLoading(false);
        }
        return;
      }

      // --- Eski estimate-resources rejimi (requiredWorkId bilan) ---
      if (!requiredWorkId) return;

      try {
        setLoading(true);
        setError(null);

        const amountToUse =
          customWorkAmount !== undefined ? customWorkAmount : workAmount;

        const params = new URLSearchParams();
        const finalWorkAmount =
          amountToUse !== undefined &&
          amountToUse !== null &&
          !isNaN(amountToUse)
            ? amountToUse
            : workAmount !== undefined &&
                workAmount !== null &&
                !isNaN(workAmount)
              ? workAmount
              : 0;
        params.append("workAmount", String(finalWorkAmount));
        if (tab) params.append("type", tab);
        params.append("page", String(page));
        params.append("size", String(size));
        if (search.trim()) params.append("search", search.trim());
        params.append("sort", "planAmount,desc");
        params.append("sort", "amount,desc");
        params.append("sort", "estimateAmount,desc");

        const res = await api.get<{
          data: EstimateResourceItem[];
          statusCode: number;
          message: string | null;
          metadata?: { page: number; size: number; total: number };
        }>(
          `/works/boards/requires/${requiredWorkId}/estimate-resources?${params.toString()}`,
          { signal },
        );

        const data = (res.data?.data || []) as EstimateResourceItem[];
        const meta = res.data?.metadata || { total: 0 };
        const transformedItems = data.map(transformItem);

        setItems(transformedItems);
        setTotal(meta.total || transformedItems.length);

        const fetchKey = `${open}-${requiredWorkId}-${tab}-${page}-${size}-${search}-${finalWorkAmount}`;
        hasFetchedRef.current = fetchKey;
      } catch (e: unknown) {
        const err = e as {
          name?: string;
          response?: { data?: { message?: string } };
          message?: string;
        };
        if (err.name === "CanceledError" || err.name === "AbortError") return;
        setError(
          err?.response?.data?.message || err.message || "Юклашда хатолик",
        );
      } finally {
        setLoading(false);
      }
    },
    [open, workOrderId, requiredWorkId, tab, page, size, search, workAmount],
  );

  useEffect(() => {
    if (workOrderId) {
      if (open) {
        const fetchKey = `${open}-sel-${workOrderId}-${tab}`;
        if (hasFetchedRef.current !== fetchKey) {
          hasFetchedRef.current = fetchKey;
          fetchData();
        }
      }
      return;
    }
    if (
      open &&
      requiredWorkId &&
      workAmount !== undefined &&
      workAmount !== null &&
      workAmount > 0
    ) {
      const fetchKey = `${open}-${requiredWorkId}-${tab}-${page}-${size}-${search}-${workAmount}`;
      if (hasFetchedRef.current !== fetchKey) {
        hasFetchedRef.current = fetchKey;
        fetchData();
      }
    }
  }, [open, workOrderId, requiredWorkId, workAmount, tab, page, size, search]);

  const allSelected = useMemo(
    () =>
      items.length > 0 &&
      items.every((i) => selectedIds.includes(i.resourceTypeId)),
    [items, selectedIds],
  );

  const toggleSelect = (id: number, item: ResourceItem) => {
    const isSelected = selectedIds.includes(id);
    if (isSelected) {
      setSelectedIds((prev) => prev.filter((x) => x !== id));
      setAllSelectedItems((prev) => {
        // Only remove from summary if quantity is 0 or undefined
        if ((quantities[id] ?? 0) > 0) return prev;
        const newState = { ...prev };
        delete newState[id];
        return newState;
      });
    } else {
      setSelectedIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      setAllSelectedItems((prev) =>
        prev[id] ? prev : { ...prev, [id]: { item, tab } },
      );
    }
  };

  const toggleSelectAll = () => {
    if (items.length === 0) return;

    if (allSelected) {
      const currentPageIds = items.map((i) => i.resourceTypeId);
      setSelectedIds((prev) =>
        prev.filter((id) => !currentPageIds.includes(id)),
      );
      setAllSelectedItems((prev) => {
        const newState = { ...prev };
        currentPageIds.forEach((id) => {
          // Only remove if quantity is 0 or undefined
          if ((quantities[id] ?? 0) <= 0) {
            delete newState[id];
          }
        });
        return newState;
      });
    } else {
      const currentPageIds = items.map((i) => i.resourceTypeId);

      setSelectedIds((prev) => {
        const next = [...prev];
        currentPageIds.forEach((id) => {
          if (!next.includes(id)) next.push(id);
        });
        return next;
      });

      setQuantities((prev) => {
        const next = { ...prev };
        items.forEach((item) => {
          if (next[item.resourceTypeId] === undefined) {
            next[item.resourceTypeId] = 0;
          }
        });
        return next;
      });

      setAllSelectedItems((prev) => {
        const next = { ...prev };
        items.forEach((item) => {
          if (!next[item.resourceTypeId]) {
            next[item.resourceTypeId] = { item, tab };
          }
        });
        return next;
      });
    }
  };

  const updateQuantity = (id: number, value: number) => {
    const item = items.find((i) => i.resourceTypeId === id);
    const maxAmount =
      restrictQuantityToWarehouse &&
      tab !== "TECHNIQUE" &&
      item != null &&
      typeof item.amount === "number"
        ? item.amount
        : undefined;
    const clamped = maxAmount != null && value > maxAmount ? maxAmount : value;
    if (maxAmount != null && value > maxAmount) {
      if (exceededTimeoutRef.current) clearTimeout(exceededTimeoutRef.current);
      setQuantityExceededId(id);
      exceededTimeoutRef.current = setTimeout(() => {
        setQuantityExceededId(null);
        exceededTimeoutRef.current = null;
      }, 2500);
    }
    setQuantities((prev) => ({ ...prev, [id]: clamped }));
  };

  const clearQuantityExceeded = useCallback(() => {
    if (exceededTimeoutRef.current) {
      clearTimeout(exceededTimeoutRef.current);
      exceededTimeoutRef.current = null;
    }
    setQuantityExceededId(null);
  }, []);

  const updateUnitPrice = (id: number, value: number) => {
    setUnitPrices((prev) => ({ ...prev, [id]: value }));
  };

  const getAllSelectedItems = (): Array<
    ResourceItem & { tab: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE" }
  > => {
    return Object.entries(allSelectedItems).map(([, { item, tab }]) => ({
      ...item,
      tab,
    }));
  };

  const ensureItemInSummary = (
    id: number,
    item: ResourceItem,
    itemTab: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE",
  ) => {
    setAllSelectedItems((prev) =>
      prev[id] ? prev : { ...prev, [id]: { item, tab: itemTab } },
    );
  };

  const removeItemFromSummary = (id: number) => {
    setAllSelectedItems((prev) => {
      // If item is still selected via checkbox, keep it in the summary state
      if (selectedIds.includes(id)) return prev;
      const next = { ...prev };
      delete next[id];
      return next;
    });
  };

  const clearSelection = () => {
    setSelectedIds([]);
    setAllSelectedItems({});
    setQuantities((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => delete next[Number(k)]);
      return next;
    });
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
    quantityExceededId,
    clearQuantityExceeded,
    setTab,
    setSearch,
    setPage,
    setSize,
    toggleSelect,
    toggleSelectAll,
    updateQuantity,
    updateUnitPrice,
    ensureItemInSummary,
    removeItemFromSummary,
    getAllSelectedItems,
    refetch: fetchData,
    clearSelection,
  };
};
