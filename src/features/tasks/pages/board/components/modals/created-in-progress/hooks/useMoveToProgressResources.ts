import { useEffect, useRef, useMemo, useState } from "react";
import { useEstimateResources } from "../../../../hooks/useEstimateResources";
import type { ResourceItem } from "../../../../hooks/useEstimateResources";

export interface UseMoveToProgressResourcesParams {
  open: boolean;
  work: { requiredWorkId?: number; id: number } | null;
  amount: number;
  unitPrice?: number;
}

/**
 * MoveToProgressModal ресурслар: useEstimateResources, workAmount debounce, auto-select.
 */
export function useMoveToProgressResources({
  open,
  work,
  amount,
  unitPrice,
}: UseMoveToProgressResourcesParams) {
  const [workAmount, setWorkAmountState] = useState(amount);
  const hasAutoSelectedRef = useRef(false);
  const previousEstimateAmountsRef = useRef<Record<number, number | null>>({});
  const abortControllerRef = useRef<AbortController | null>(null);
  const unitPriceRef = useRef<number | undefined>(unitPrice);

  const {
    tab,
    setTab,
    loading: resourcesLoading,
    error: resourcesError,
    items,
    total,
    selectedIds,
    quantities,
    unitPrices,
    toggleSelect,
    updateQuantity,
    updateUnitPrice,
    refetch: refetchResources,
  } = useEstimateResources({
    open: open && !!work,
    requiredWorkId: work?.requiredWorkId,
    workAmount,
  });

  // Faqat modal ochilganda workAmount ni amount dan olamiz; Иш миқдори keyin o'zgarsa API chaqirilmaydi
  useEffect(() => {
    if (work && open) {
      setWorkAmountState(amount);
    }
  }, [work, open]); // amount ni dependency dan chiqardik — o'zgarganda API so'rov yuborilmasin

  useEffect(() => {
    if (
      open &&
      items.length > 0 &&
      !resourcesLoading &&
      !hasAutoSelectedRef.current
    ) {
      items.forEach((item) => {
        if (item.estimateAmount && item.estimateAmount > 0) {
          const currentQty = quantities[item.resourceTypeId];
          const isSelected = selectedIds.includes(item.resourceTypeId);
          if (!isSelected || !currentQty || currentQty === 0) {
            if (!isSelected) {
              toggleSelect(item.resourceTypeId, item);
            }
            updateQuantity(item.resourceTypeId, item.estimateAmount);
          }
        }
      });
      hasAutoSelectedRef.current = true;
    }
  }, [items, open, resourcesLoading]);

  useEffect(() => {
    if (open && items.length > 0 && !resourcesLoading) {
      items.forEach((item) => {
        if (
          item.estimateAmount !== null &&
          item.estimateAmount !== undefined
        ) {
          const currentQty = quantities[item.resourceTypeId];
          const isSelected = selectedIds.includes(item.resourceTypeId);
          const previousEstimateAmount =
            previousEstimateAmountsRef.current[item.resourceTypeId];

          if (isSelected && currentQty !== undefined && currentQty !== null) {
            if (
              previousEstimateAmount !== undefined &&
              previousEstimateAmount !== null
            ) {
              const isQtyEqualToPreviousEstimate =
                Math.abs(currentQty - previousEstimateAmount) < 0.01;
              if (isQtyEqualToPreviousEstimate) {
                updateQuantity(item.resourceTypeId, item.estimateAmount);
              }
            } else {
              if (
                currentQty === 0 ||
                Math.abs(currentQty - item.estimateAmount) < 0.01
              ) {
                updateQuantity(item.resourceTypeId, item.estimateAmount);
              }
            }
          }
          previousEstimateAmountsRef.current[item.resourceTypeId] =
            item.estimateAmount;
        }
      });
    }
  }, [items, open, resourcesLoading]);

  useEffect(() => {
    if (!open) {
      hasAutoSelectedRef.current = false;
      previousEstimateAmountsRef.current = {};
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    }
  }, [open]);

  // Иш миқдори o'zgarganda API so'rov yuborilmaydi (talab bo'yicha)

  // MATERIAL / INSTRUMENT таби o'zgarganda har safar estimate-resources uchun so'rov yuborish
  useEffect(() => {
    if (!open || !work?.requiredWorkId) return;
    const controller = new AbortController();
    refetchResources(workAmount, controller.signal);
    return () => {
      controller.abort();
    };
  }, [tab, open, work?.requiredWorkId, workAmount, refetchResources]);

  // unitPrice o'zgarganda API so'rovini qayta yuborish
  useEffect(() => {
    if (!open || !work) return;
    if (unitPrice === undefined || unitPrice === unitPriceRef.current) return;

    const timeoutId = setTimeout(async () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const newAbortController = new AbortController();
      abortControllerRef.current = newAbortController;
      try {
        unitPriceRef.current = unitPrice;
        hasAutoSelectedRef.current = false;
        await refetchResources(workAmount, newAbortController.signal);
      } catch (error: unknown) {
        const err = error as { name?: string };
        if (err.name !== "CanceledError" && err.name !== "AbortError") {
          console.error("Error refetching resources on unitPrice change:", error);
        }
      } finally {
        if (abortControllerRef.current === newAbortController) {
          abortControllerRef.current = null;
        }
      }
    }, 500);

    return () => clearTimeout(timeoutId);
  }, [unitPrice, open, work, workAmount, refetchResources]);

  const summaryConsumeItems = useMemo(
    () =>
      items.filter(
        (item) =>
          selectedIds.includes(item.resourceTypeId) &&
          (quantities[item.resourceTypeId] ?? 0) > 0,
      ) as ResourceItem[],
    [items, selectedIds, quantities],
  );

  return {
    tab,
    setTab,
    resourcesLoading,
    resourcesError,
    items,
    total,
    selectedIds,
    quantities,
    unitPrices,
    toggleSelect,
    updateQuantity,
    updateUnitPrice,
    refetchResources,
    summaryConsumeItems,
  };
}
