/**
 * Resource Board uchun barcha modal state va handlerlar:
 * - Move to Pending (So'rovlar → Jarayonda)
 * - Edit in Progress (Jarayonda elementni tahrirlash)
 * - View (faqat ko'rish)
 */
import { useState, useCallback } from "react";
import { useAppToast } from "@/components/common/toast";
import {
  moveItemToPending,
  getResourceRequisitionItemDetail,
  archiveRequisitionItem,
} from "../api/resourceBoardApi";
import type {
  ResourceRequisitionItem,
  ResourceRequisitionWithUI,
} from "../types";

interface ModalState {
  open: boolean;
  selectedItem: { requisitionId: number; item: ResourceRequisitionItem } | null;
  vendorId: number | null;
  vendorName: string | null;
  givenAmount: number;
  unitPrice: number;
  loading: boolean;
}

const initialModalState: ModalState = {
  open: false,
  selectedItem: null,
  vendorId: null,
  vendorName: null,
  givenAmount: 0,
  unitPrice: 0,
  loading: false,
};

export const useResourceBoardModals = (
  loadItems: (requisitionId: number, silent?: boolean) => Promise<void>,
  fetchRequisitions: (silent?: boolean) => Promise<void>,
  canMoveToPending: boolean,
  onAfterArchive?: () => void | Promise<void>,
) => {
  const toast = useAppToast();

  // Move modal: So'rovlar → Jarayonda
  const [moveState, setMoveState] = useState<ModalState>(initialModalState);

  // Edit modal: Jarayonda elementni tahrirlash
  const [editState, setEditState] = useState<ModalState>(initialModalState);

  // View modal: faqat ko'rish
  const [viewState, setViewState] = useState<ModalState>(initialModalState);

  // Archive dialog
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [itemToArchive, setItemToArchive] = useState<{
    requisitionId: number;
    item: ResourceRequisitionItem;
  } | null>(null);
  const [archiving, setArchiving] = useState(false);

  // --- Move to Pending ---
  const openMoveModal = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      if (!canMoveToPending) {
        toast.error("Хатолик", "Сизда бу амални бажариш учун рухсат йўқ");
        return;
      }
      setMoveState({
        open: true,
        selectedItem: { requisitionId, item },
        vendorId: null,
        vendorName: null,
        givenAmount: item.requestAmount ?? 0,
        unitPrice: item.planPrice ?? 0,
        loading: true,
      });
      try {
        const res = await getResourceRequisitionItemDetail(item.id);
        const detail = res.data;
        const enrichedItem: ResourceRequisitionItem = {
          ...item,
          name: detail.name,
          unit: detail.unit,
          imageUrl: detail.imageUrl ?? "",
          requestAmount: detail.requestAmount,
          madeAmount: detail.madeAmount,
        };
        setMoveState((s) => ({
          ...s,
          selectedItem: s.selectedItem
            ? { ...s.selectedItem, item: enrichedItem }
            : null,
          vendorId: detail.counterpartyId ?? null,
          vendorName: detail.counterpartyName ?? null,
          givenAmount: detail.requestAmount || item.requestAmount || 0,
          unitPrice: detail.unitPrice || item.planPrice || 0,
          loading: false,
        }));
      } catch (error: unknown) {
        const err = error as { response?: { data?: { message?: string } } };
        const msg =
          err?.response?.data?.message || "Маълумотларни юклашда хатолик";
        toast.error("Хатолик", msg);
        setMoveState((s) => ({ ...s, loading: false }));
      }
    },
    [canMoveToPending, toast],
  );

  const closeMoveModal = useCallback(() => {
    setMoveState(initialModalState);
  }, []);

  const confirmMove = useCallback(
    async (conversionData?: {
      convertUnit: string;
      convertType: "PLAN_TO_SUPPLIER" | "SUPPLIER_TO_PLAN";
      convertAmount: number;
    }) => {
      const { selectedItem, vendorId, givenAmount, unitPrice } = moveState;
      if (!selectedItem || !vendorId || !givenAmount || !unitPrice) {
        toast.error("Хатолик", "Барча майдонларни тўлдиринг");
        return;
      }

      if (
        conversionData &&
        (!conversionData.convertUnit || conversionData.convertAmount <= 0)
      ) {
        toast.error(
          "Хатолик",
          "Конвертация ойнаси майдонларини тўлиқ тўлдиринг",
        );
        return;
      }

      setMoveState((s) => ({ ...s, loading: true }));
      try {
        await moveItemToPending({
          id: selectedItem.item.id,
          amount: givenAmount,
          moneyTypeId: 1,
          price: unitPrice,
          sourceId: vendorId,
          convertUnit: conversionData?.convertUnit ?? null,
          convertType: conversionData?.convertType ?? null,
          convertAmount: conversionData?.convertAmount ?? null,
        });
        toast.success("Муваффақиятли", "Ресурс «Жараёнда» устунига кўчирилди");
        await loadItems(selectedItem.requisitionId, true);
        await fetchRequisitions(true);
        closeMoveModal();
      } catch (error: unknown) {
        const err = error as { response?: { data?: { message?: string } } };
        const msg = err?.response?.data?.message || "Ресурс кўчиришда хатолик";
        toast.error("Хатолик", msg);
      } finally {
        setMoveState((s) => ({ ...s, loading: false }));
      }
    },
    [moveState, loadItems, fetchRequisitions, closeMoveModal, toast],
  );

  // --- Edit in Progress ---
  const openEditModal = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        const res = await getResourceRequisitionItemDetail(item.id);
        const detail = res.data;
        const enrichedItem: ResourceRequisitionItem = {
          ...item,
          name: detail.name,
          unit: detail.unit,
          imageUrl: detail.imageUrl,
          requestAmount: detail.requestAmount,
          madeAmount: detail.madeAmount,
        };
        setEditState({
          open: true,
          selectedItem: { requisitionId, item: enrichedItem },
          vendorId: detail.counterpartyId ?? null,
          vendorName: detail.counterpartyName ?? null,
          givenAmount: detail.madeAmount ?? detail.requestAmount,
          unitPrice: detail.unitPrice ?? 0,
          loading: false,
        });
      } catch (error: unknown) {
        const err = error as { response?: { data?: { message?: string } } };
        const msg =
          err?.response?.data?.message || "Маълумотларни юклашда хатолик";
        toast.error("Хатолик", msg);
      }
    },
    [toast],
  );

  const closeEditModal = useCallback(() => {
    setEditState(initialModalState);
  }, []);

  const confirmEdit = useCallback(async () => {
    const { selectedItem, vendorId, givenAmount, unitPrice } = editState;
    if (!selectedItem || !vendorId || !givenAmount || !unitPrice) {
      toast.error("Хатолик", "Барча майдонларни тўлдиринг");
      return;
    }

    setEditState((s) => ({ ...s, loading: true }));
    try {
      await moveItemToPending({
        id: selectedItem.item.id,
        amount: givenAmount,
        moneyTypeId: 1,
        price: unitPrice,
        sourceId: vendorId,
      });
      toast.success("Муваффақиятли", "Ресурс маълумотлари янгиланди");
      await loadItems(selectedItem.requisitionId, true);
      await fetchRequisitions(true);
      closeEditModal();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      const msg = err?.response?.data?.message || "Ресурс янгилашда хатолик";
      toast.error("Хатолик", msg);
    } finally {
      setEditState((s) => ({ ...s, loading: false }));
    }
  }, [editState, loadItems, fetchRequisitions, closeEditModal, toast]);

  // --- View ---
  const openViewModal = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        const res = await getResourceRequisitionItemDetail(item.id);
        const detail = res.data;
        const enrichedItem: ResourceRequisitionItem = {
          ...item,
          name: detail.name,
          unit: detail.unit,
          imageUrl: detail.imageUrl,
          requestAmount: detail.requestAmount,
          madeAmount: detail.madeAmount,
        };
        setViewState({
          open: true,
          selectedItem: { requisitionId, item: enrichedItem },
          vendorId: detail.counterpartyId ?? null,
          vendorName: detail.counterpartyName ?? null,
          givenAmount: detail.madeAmount ?? detail.requestAmount,
          unitPrice: detail.unitPrice ?? 0,
          loading: false,
        });
      } catch (error: unknown) {
        const err = error as { response?: { data?: { message?: string } } };
        const msg =
          err?.response?.data?.message || "Маълумотларни юклашда хатолик";
        toast.error("Хатолик", msg);
      }
    },
    [toast],
  );

  const closeViewModal = useCallback(() => {
    setViewState(initialModalState);
  }, []);

  // --- Archive ---
  const openArchiveDialog = useCallback(
    (requisitions: ResourceRequisitionWithUI[], requisitionId: number) => {
      const req = requisitions.find((r) => r.id === requisitionId);
      if (!req) return;
      const item =
        req.groups?.done?.items?.[0] ??
        ({ name: `Сўров #${requisitionId}` } as ResourceRequisitionItem);
      setItemToArchive({ requisitionId, item });
      setArchiveDialogOpen(true);
    },
    [],
  );

  const closeArchiveDialog = useCallback(() => {
    setArchiveDialogOpen(false);
    setItemToArchive(null);
  }, []);

  const confirmArchive = useCallback(async () => {
    if (!itemToArchive) return;
    setArchiving(true);
    try {
      await archiveRequisitionItem(itemToArchive.requisitionId);
      toast.success("Муваффақиятли", "Ресурс архивга ўтказилди");
      await loadItems(itemToArchive.requisitionId, true);
      await fetchRequisitions(true);
      await onAfterArchive?.();
      closeArchiveDialog();
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      const msg =
        err?.response?.data?.message || "Ресурсни архивга ўтказишда хатолик";
      toast.error("Хатолик", msg);
    } finally {
      setArchiving(false);
    }
  }, [
    itemToArchive,
    loadItems,
    fetchRequisitions,
    closeArchiveDialog,
    toast,
    onAfterArchive,
  ]);

  return {
    // Move
    moveState,
    openMoveModal,
    closeMoveModal,
    confirmMove,
    setMoveState,
    // Edit
    editState,
    openEditModal,
    closeEditModal,
    confirmEdit,
    setEditState,
    // View
    viewState,
    openViewModal,
    closeViewModal,
    setViewState,
    // Archive
    archiveDialogOpen,
    setArchiveDialogOpen,
    itemToArchive,
    archiving,
    openArchiveDialog,
    closeArchiveDialog,
    confirmArchive,
  };
};
