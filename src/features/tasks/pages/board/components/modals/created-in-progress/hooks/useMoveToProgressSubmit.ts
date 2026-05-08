import { useState, useCallback } from "react";
import {
  createWorkOrder,
  consumeResourcesToWorkOrder,
  type CreateWorkOrderRequest,
  type ConsumeResourceItem,
} from "../api";
import { useAppToast } from "@/components/common/toast";
import type { BoardWorkItem, MoveToProgressRequest, MoveToProgressPermissions } from "../types";
import type { ResourceItem } from "../../../../hooks/useEstimateResources";

export interface UseMoveToProgressSubmitParams {
  work: BoardWorkItem | null;
  onConfirm: (data: MoveToProgressRequest) => Promise<void>;
  onOpenChange: (open: boolean) => void;
  effectivePermissions: MoveToProgressPermissions | null;
  form: {
    buildingId: number | null;
    buildingSectionId: number | null;
    categoryName: string;
    workTypeName: string;
    workCode: string;
    unit: string;
    amount: number;
    unitPrice: number;
    moneyTypeId: number | null;
    bossId: number | null;
    startDate: string;
    endDate: string;
    comment: string;
    createdWorkOrderId: number | null;
    setCreatedWorkOrderId: (id: number | null) => void;
    tag: string;
    /** Қаватлар бўйича тақсимот: { [floor]: amount }. */
    floors?: Record<number, number>;
  };
  summaryConsumeItems: ResourceItem[];
  quantities: Record<number, number>;
  unitPrices: Record<number, number>;
  refetchResources: (customWorkAmount?: number, signal?: AbortSignal) => Promise<void>;
}

/**
 * MoveToProgressModal сақлаш ва ресурс сарфлаш: handleSubmit, handleConsumeResources.
 */
export function useMoveToProgressSubmit({
  work,
  onConfirm,
  onOpenChange,
  effectivePermissions,
  form,
  summaryConsumeItems,
  quantities,
  unitPrices,
  refetchResources,
}: UseMoveToProgressSubmitParams) {
  const toast = useAppToast();
  const [loading, setLoading] = useState(false);
  const [consumeLoading, setConsumeLoading] = useState(false);

  const handleSubmit = useCallback(async () => {
    if (
      !effectivePermissions?.isCreate ||
      !effectivePermissions?.isUpdateStatus
    ) {
      return;
    }
    if (
      !work ||
      !form.buildingId ||
      !form.buildingSectionId ||
      !form.categoryName ||
      !form.workTypeName ||
      !form.workCode ||
      !form.unit ||
      !form.amount ||
      !form.unitPrice ||
      !form.moneyTypeId ||
      !form.bossId ||
      !form.startDate ||
      !form.endDate
    ) {
      return;
    }

    setLoading(true);
    try {
      const floorsPayload = Object.entries(form.floors ?? {})
        .map(([floorKey, amountValue]) => ({
          floor: Number(floorKey),
          amount: Number(amountValue) || 0,
        }))
        .filter((f) => Number.isFinite(f.floor) && f.floor > 0)
        .sort((a, b) => a.floor - b.floor);

      const requestData: CreateWorkOrderRequest = {
        categoryName: form.categoryName,
        workTypeName: form.workTypeName,
        workCode: form.workCode,
        unit: form.unit,
        boosId: form.bossId,
        amount: form.amount,
        unitPrice: form.unitPrice,
        moneyTypeId: form.moneyTypeId || 1,
        start: form.startDate,
        end: form.endDate,
        requiredWorkId: work.requiredWorkId || work.id,
        status: "IN_PROGRESS",
        comment: form.comment || null,
        resources: [],
        path: "/tasks/board/movetoprogress",
        tag: form.tag,
        floors: floorsPayload,
      };

      const res = await createWorkOrder(requestData);
      if (res.success) {
        const orderId =
          (res as { data?: { data?: { id?: number }; id?: number } })?.data?.data?.id ??
          (res as { data?: { id?: number } })?.data?.id ??
          null;
        if (orderId != null) {
          form.setCreatedWorkOrderId(Number(orderId));
        }
        toast.success("Муваффақиятли");
        await onConfirm({
          requiredWorkId: work.requiredWorkId || work.id,
          bossId: form.bossId,
          start: form.startDate,
          end: form.endDate,
          comment: form.comment || null,
        });
        if (orderId == null) {
          onOpenChange(false);
        }
      } else {
        toast.error("Хатолик", (res as { message?: string }).message);
      }
    } catch (error) {
      console.error("Error creating work order:", error);
    } finally {
      setLoading(false);
    }
  }, [
    effectivePermissions,
    work,
    form,
    onConfirm,
    onOpenChange,
    toast,
  ]);

  const handleConsumeResources = useCallback(async () => {
    if (form.createdWorkOrderId == null || summaryConsumeItems.length === 0)
      return;

    setConsumeLoading(true);
    try {
      const payload: ConsumeResourceItem[] = summaryConsumeItems.map(
        (item) => ({
          resourceTypeId: item.resourceTypeId,
          unitPrice:
            unitPrices[item.resourceTypeId] ?? (item as { price?: number }).price ?? 0,
          amount: quantities[item.resourceTypeId] ?? 0,
          moneyTypeId: form.moneyTypeId ?? 1,
          workOrderId: form.createdWorkOrderId!,
        }),
      );
      await consumeResourcesToWorkOrder(payload);
      toast.success("Муваффақиятли", "Ресурслар сарфланди");
      await refetchResources();
      onOpenChange(false);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      console.error("Error consuming resources:", error);
      toast.error(
        "Хатолик",
        err?.response?.data?.message || "Ресурсларни сарфлашда хатолик",
      );
    } finally {
      setConsumeLoading(false);
    }
  }, [
    form.createdWorkOrderId,
    form.moneyTypeId,
    summaryConsumeItems,
    quantities,
    unitPrices,
    toast,
    refetchResources,
    onOpenChange,
  ]);

  return {
    handleSubmit,
    handleConsumeResources,
    loading,
    consumeLoading,
  };
}
