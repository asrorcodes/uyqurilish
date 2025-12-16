import { useEffect, useState, useMemo, useCallback } from 'react';
import { api } from '@/shared/lib/axios';

// Response item type from the new API endpoint
export interface WorkOrderResourceSelectionItem {
  materialType: string;
  code: string;
  amount: number;
  resourceTypeId: number;
  unit: string;
  url: string;
  isFavorite: boolean;
  planAmount: number | null;
  usedAmount: number;
}

// Extended type with additional fields for internal use
export interface WorkOrderResourceItemForRequest
  extends WorkOrderResourceSelectionItem {
  name?: string;
  price: number;
  moneyType?: string;
  moneyTypeId: number;
  unitId?: number;
  sourceName?: string;
  categoryName?: string;
  categoryId?: number;
  sourceId?: number;
  comment?: string | null;
  createdAt?: string;
  favorite?: boolean;
  tab?: 'MATERIAL' | 'INSTRUMENT' | 'TECHNIQUE';
}

export type WorkOrderResourceTab = 'MATERIAL' | 'INSTRUMENT' | 'TECHNIQUE';

type UseWorkOrderResourcePoolingForRequestProps = {
  open: boolean;
  buildingId?: number;
  initialTab?: WorkOrderResourceTab;
};

export const useWorkOrderResourcePoolingForRequest = ({
  open,
  buildingId,
  initialTab = 'MATERIAL',
}: UseWorkOrderResourcePoolingForRequestProps) => {
  const DEFAULT_PAGE_SIZE = 10;

  const [tab, setTab] = useState<WorkOrderResourceTab>(initialTab);
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(DEFAULT_PAGE_SIZE);
  const [metadata, setMetadata] = useState<{
    page: number;
    size: number;
    total: number;
  }>({
    page: 0,
    size: DEFAULT_PAGE_SIZE,
    total: 0,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [items, setItems] = useState<WorkOrderResourceItemForRequest[]>([]);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [unitPrices, setUnitPrices] = useState<Record<number, number>>({}); // For TECHNIQUE tab
  // Store all selected items across tabs: { resourceTypeId: { item, tab } }
  const [allSelectedItems, setAllSelectedItems] = useState<
    Record<
      number,
      { item: WorkOrderResourceItemForRequest; tab: WorkOrderResourceTab }
    >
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
      setSearch('');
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
    if (!open || !buildingId) {
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const query = new URLSearchParams();
      query.append('buildingId', String(buildingId));
      query.append('type', tab);
      query.append('page', String(page));
      query.append('size', String(size));
      if (search.trim()) {
        query.append('search', search.trim());
      }

      const res = await api.get<{
        data: WorkOrderResourceSelectionItem[];
        message: string | null;
        statusCode: number;
        metadata: { page: number; size: number; total: number };
      }>(`/foreman/works/orders/resources/selections?${query.toString()}`);

      // Transform response items to include required fields
      const transformedItems: WorkOrderResourceItemForRequest[] = (
        res.data?.data || []
      ).map((item) => ({
        ...item,
        name: item.materialType,
        price: 0, // Default price, will be set for TECHNIQUE tab
        moneyType: 'UZS',
        moneyTypeId: 1,
        favorite: item.isFavorite,
      }));

      setItems(transformedItems);
      setMetadata(
        res.data?.metadata || {
          page,
          size,
          total: transformedItems.length,
        }
      );
    } catch (err: any) {
      console.error('Resource Pooling Error:', err);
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
  }, [open, buildingId, tab, page, size, search]);

  // Fetch resources
  useEffect(() => {
    if (!open) return;
    fetchResources();
  }, [open, fetchResources]);

  const allSelected = useMemo(
    () =>
      items.length > 0 &&
      items.every((i) => selectedIds.includes(i.resourceTypeId)),
    [items, selectedIds]
  );

  const toggleSelect = (id: number, item: WorkOrderResourceItemForRequest) => {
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
      setQuantities((prev) =>
        prev[id] !== undefined ? prev : { ...prev, [id]: 0 }
      );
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
      const idsToAdd = items
        .map((i) => i.resourceTypeId)
        .filter((id) => !selectedIds.includes(id));
      setSelectedIds((prev) => [...prev, ...idsToAdd]);
      idsToAdd.forEach((id) => {
        const item = items.find((i) => i.resourceTypeId === id);
        if (item) {
          setQuantities((prev) =>
            prev[id] !== undefined ? prev : { ...prev, [id]: 0 }
          );
          setAllSelectedItems((prev) => ({
            ...prev,
            [id]: { item, tab },
          }));
        }
      });
    }
  };

  //   const updateQuantity = (id: number, quantity: number) => {
  //     setQuantities((prev) => ({ ...prev, [id]: quantity }));
  //   };

  const updateQuantity = (id: number, quantity: number) => {
    setQuantities((prev) => ({ ...prev, [id]: quantity }));

    if (quantity > 0) {
      const item = items.find((i) => i.resourceTypeId === id);
      if (item) {
        setAllSelectedItems((prev) => ({
          ...prev,
          [id]: { item, tab },
        }));
      }
    } else {
      setAllSelectedItems((prev) => {
        const newState = { ...prev };
        delete newState[id];
        return newState;
      });
    }
  };

  const updateUnitPrice = (id: number, price: number) => {
    setUnitPrices((prev) => ({ ...prev, [id]: price }));
  };

  // Get all selected items across both tabs
  //   const getAllSelectedItems = () => {
  //     return Object.values(allSelectedItems).map(({ item, tab }) => ({
  //       ...item,
  //       amount: quantities[item.resourceTypeId] ?? 0,
  //       price: tab === "TECHNIQUE" ? (unitPrices[item.resourceTypeId] ?? item.price ?? 0) : (item.price ?? 0),
  //       tab,
  //     }));
  //   };
  // Get all selected items across all tabs (only with quantity > 0)
  // Get all selected items across all tabs (only with quantity > 0)
  const getAllSelectedItems = () => {
    return Object.values(allSelectedItems)
      .map(({ item, tab }) => ({
        ...item,
        amount: quantities[item.resourceTypeId] ?? 0,
        price:
          tab === 'TECHNIQUE'
            ? unitPrices[item.resourceTypeId] ?? item.price ?? 0
            : item.price ?? 0,
        tab,
      }))
      .filter((item) => item.amount > 0); // ✅ Faqat miqdori 0 dan katta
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
    setSearch('');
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
