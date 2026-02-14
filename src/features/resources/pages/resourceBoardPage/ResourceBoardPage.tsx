import { useState, useCallback, useEffect, useMemo, useRef } from "react";
import { useResourceBoard } from "./hooks/useResourceBoard";
import { useDebounce } from "./hooks/useDebounce";
import { useAppToast } from "@/components/common/Toast";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  moveItemToPending,
  moveItemToDone,
  acceptPendingItem,
  rejectPendingItem,
  getResourceRequisitionItemDetail,
  archiveRequisitionItem,
} from "./api/resourceBoardApi";
import { useContractors } from "@/features/contractors/hooks/useContractors";
import { getPermissionsFromStorage } from "@/shared/common/permissionApi";
import { ResourceBoardHeader } from "./components/ResourceBoardHeader";
import { SummaryCards } from "./components/SummaryCards";
import { RequisitionCard } from "./components/RequisitionCard";
import { MoveToPendingModal } from "./components/MoveToPendingModal";
import type {
  ResourceRequisitionItem,
  ResourceRequisitionWithUI,
  ColumnStatus,
  ResourceRequestPermission,
} from "./types";
import { ImagePreviewDialog } from "../../components/ImagePreviewDialog";

const ResourceBoardPage = () => {
  const toast = useAppToast();

  // State
  const [requisitions, setRequisitions] = useState<ResourceRequisitionWithUI[]>(
    [],
  );
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const debouncedSearch = useDebounce(search, 500);
  const [summaryCounts, setSummaryCounts] = useState({
    requests: 0,
    inProgress: 0,
    send: 0,
    done: 0,
  });

  // Permissions state
  const [permissionsData, setPermissionsData] =
    useState<ResourceRequestPermission>({});

  // Modal state for "So'rovlar" -> "Jarayonda"
  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [selectedMoveItem, setSelectedMoveItem] = useState<{
    requisitionId: number;
    item: ResourceRequisitionItem;
  } | null>(null);
  const [selectedVendorId, setSelectedVendorId] = useState<number | null>(null);
  const [givenAmount, setGivenAmount] = useState<number>(0);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [moving, setMoving] = useState(false);

  // Modal state for "Jarayonda" edit
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [selectedEditItem, setSelectedEditItem] = useState<{
    requisitionId: number;
    item: ResourceRequisitionItem;
  } | null>(null);
  const [selectedEditVendorId, setSelectedEditVendorId] = useState<
    number | null
  >(null);
  const [editGivenAmount, setEditGivenAmount] = useState<number>(0);
  const [editUnitPrice, setEditUnitPrice] = useState<number>(0);
  const [editing, setEditing] = useState(false);

  // ---------- YANGI: VIEW MODAL UCHUN STATE ----------
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [selectedViewItem, setSelectedViewItem] = useState<{
    requisitionId: number;
    item: ResourceRequisitionItem;
  } | null>(null);
  const [selectedViewVendorId, setSelectedViewVendorId] = useState<
    number | null
  >(null);
  const [viewGivenAmount, setViewGivenAmount] = useState<number>(0);
  const [viewUnitPrice, setViewUnitPrice] = useState<number>(0);
  // ----------------------------------------------------

  // Archive confirmation dialog state
  const [archiveDialogOpen, setArchiveDialogOpen] = useState(false);
  const [itemToArchive, setItemToArchive] = useState<{
    requisitionId: number;
    item: ResourceRequisitionItem;
  } | null>(null);
  const [archiving, setArchiving] = useState(false);

  // Drag state
  const [draggedItem, setDraggedItem] = useState<{
    item: ResourceRequisitionItem;
    requisitionId: number;
    fromStatus: ColumnStatus;
  } | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<ColumnStatus | null>(
    null,
  );

  // Lazy loader uchun sentinel
  const observerRef = useRef<HTMLDivElement | null>(null);

  // Load vendors
  const {
    contractors: vendors,
    loading: vendorsLoading,
    refetch: refetchVendors,
  } = useContractors({ page: 0, size: 100 });

  const {
    fetchRequisitions,
    loadItems,
    isLoadingRequisitions,
    isLoadingItems,
  } = useResourceBoard(
    page,
    pageSize,
    debouncedSearch,
    setRequisitions,
    setTotalCount,
    setSummaryCounts,
  );

  useEffect(() => {
    fetchRequisitions();
  }, [fetchRequisitions]);

  // Infinite scroll
  useEffect(() => {
    if (!observerRef.current) return;
    if (requisitions.length === 0) return;
    if (requisitions.length >= totalCount) return;
    if (isLoadingRequisitions) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (
          entry.isIntersecting &&
          !isLoadingRequisitions &&
          requisitions.length < totalCount
        ) {
          setPage((prev) => prev + 1);
        }
      },
      { threshold: 0.1 },
    );

    const current = observerRef.current;
    observer.observe(current);

    return () => {
      if (current) {
        observer.unobserve(current);
      }
    };
  }, [requisitions.length, totalCount, isLoadingRequisitions]);

  useEffect(() => {
    const expandedRequisitions = requisitions.filter((req) => req.isExpanded);
    if (expandedRequisitions.length > 0) {
      expandedRequisitions.forEach((req) => {
        loadItems(req.id);
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  useEffect(() => {
    const res = getPermissionsFromStorage();
    const list = res?.data || [];
    const item = list.find((p: any) => p?.name === "resourcerequest");
    setPermissionsData(item?.permission || {});
  }, []);

  const canMoveToPending = useMemo(
    () => Boolean(permissionsData.isMadeResources),
    [permissionsData.isMadeResources],
  );

  const canUpdateChildStatus = useMemo(
    () => Boolean(permissionsData.isUpdateChildStatus),
    [permissionsData.isUpdateChildStatus],
  );

  const handleToggle = useCallback(
    (id: number) => {
      setRequisitions((prev) => {
        const before = prev.find((r) => r.id === id);
        const willExpand = before ? !before.isExpanded : true;

        const next = prev.map((req) =>
          req.id === id ? { ...req, isExpanded: !req.isExpanded } : req,
        );

        if (willExpand && !before?.groups) {
          void loadItems(id);
        }

        return next;
      });
    },
    [loadItems],
  );

  const handleLoadItems = useCallback(
    async (id: number) => {
      await loadItems(id);
    },
    [loadItems],
  );

  const handleMoveToPending = useCallback(
    (requisitionId: number, item: ResourceRequisitionItem) => {
      if (!canMoveToPending) {
        toast.error("Хатолик", "Сизда бу амални бажариш учун рухсат йўқ");
        return;
      }
      setSelectedMoveItem({ requisitionId, item });
      setGivenAmount(item.requestAmount);
      setUnitPrice(item.planPrice || 0);
      setSelectedVendorId(null);
      setMoveModalOpen(true);
    },
    [canMoveToPending, toast],
  );

  const handleMoveToPendingConfirm = useCallback(async () => {
    if (!selectedMoveItem || !selectedVendorId || !givenAmount || !unitPrice) {
      toast.error("Хатолик", "Барча майдонларни тўлдиринг");
      return;
    }

    setMoving(true);
    try {
      await moveItemToPending({
        id: selectedMoveItem.item.id,
        amount: givenAmount,
        moneyTypeId: 1,
        price: unitPrice,
        sourceId: selectedVendorId,
      });

      toast.success("Муваффақиятли", "Ресурс «Жараёнда» устунига кўчирилди");
      await loadItems(selectedMoveItem.requisitionId);
      await fetchRequisitions();
      setMoveModalOpen(false);
      setSelectedMoveItem(null);
      setSelectedVendorId(null);
      setGivenAmount(0);
      setUnitPrice(0);
    } catch (error: any) {
      console.error("Error moving item to pending:", error);
      const errorMessage =
        error?.response?.data?.message || "Ресурс кўчиришда хатолик";
      toast.error("Хатолик", errorMessage);
    } finally {
      setMoving(false);
    }
  }, [
    selectedMoveItem,
    selectedVendorId,
    givenAmount,
    unitPrice,
    loadItems,
    fetchRequisitions,
    toast,
  ]);

  const handleEditInProgressItem = useCallback(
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

        setSelectedEditItem({ requisitionId, item: enrichedItem });
        setEditGivenAmount(detail.madeAmount ?? detail.requestAmount);
        setEditUnitPrice(detail.unitPrice ?? 0);
        setSelectedEditVendorId(detail.counterpartyId ?? null);
        setEditModalOpen(true);
      } catch (error: any) {
        console.error("Error loading item detail:", error);
        const message =
          error?.response?.data?.message || "Маълумотларни юклашда хатолик";
        toast.error("Хатолик", message);
      }
    },
    [toast],
  );

  const handleEditInProgressConfirm = useCallback(async () => {
    if (
      !selectedEditItem ||
      !selectedEditVendorId ||
      !editGivenAmount ||
      !editUnitPrice
    ) {
      toast.error("Хатолик", "Барча майдонларни тўлдиринг");
      return;
    }

    setEditing(true);
    try {
      await moveItemToPending({
        id: selectedEditItem.item.id,
        amount: editGivenAmount,
        moneyTypeId: 1,
        price: editUnitPrice,
        sourceId: selectedEditVendorId,
      });

      toast.success("Муваффақиятли", "Ресурс маълумотлари янгиланди");
      await loadItems(selectedEditItem.requisitionId);
      await fetchRequisitions();
      setEditModalOpen(false);
      setSelectedEditItem(null);
      setSelectedEditVendorId(null);
      setEditGivenAmount(0);
      setEditUnitPrice(0);
    } catch (error: any) {
      console.error("Error updating item:", error);
      const errorMessage =
        error?.response?.data?.message || "Ресурс янгилашда хатолик";
      toast.error("Хатолик", errorMessage);
    } finally {
      setEditing(false);
    }
  }, [
    selectedEditItem,
    selectedEditVendorId,
    editGivenAmount,
    editUnitPrice,
    loadItems,
    fetchRequisitions,
    toast,
  ]);

  // ---------- YANGI: VIEW MODAL FUNKSIYASI ----------
  const handleViewItem = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        // Detal ma'lumotlarni yuklaymiz (Vendor ID, narx, va hokazo uchun)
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

        setSelectedViewItem({ requisitionId, item: enrichedItem });
        setViewGivenAmount(detail.madeAmount ?? detail.requestAmount);
        setViewUnitPrice(detail.unitPrice ?? 0);
        setSelectedViewVendorId(detail.counterpartyId ?? null);
        setViewModalOpen(true);
      } catch (error: any) {
        console.error("Error loading view detail:", error);
        const message =
          error?.response?.data?.message || "Маълумотларни юклашда хатолик";
        toast.error("Хатолик", message);
      }
    },
    [toast],
  );

  const handleCloseViewModal = useCallback(() => {
    setViewModalOpen(false);
    setSelectedViewItem(null);
    setSelectedViewVendorId(null);
    setViewGivenAmount(0);
    setViewUnitPrice(0);
  }, []);
  // ----------------------------------------------------

  const handleMoveToDone = useCallback(
    async (
      requisitionId: number,
      item: ResourceRequisitionItem,
      targetStatus: ColumnStatus,
    ) => {
      try {
        if (targetStatus === "send") {
          await moveItemToDone(item.id, "SEND");
          toast.success("Муваффақиятли", "Ресурс юборилди");
        } else if (targetStatus === "done") {
          await moveItemToDone(item.id, "ACCEPTED");
          toast.success("Муваффақиятли", "Ресурс якунланди");
        } else {
          return;
        }

        await loadItems(requisitionId);
        await fetchRequisitions();
      } catch (error: any) {
        console.error("Error moving item to next status:", error);
        const errorMessage =
          error?.response?.data?.message || "Ресурс кўчиришда хатолик";
        toast.error("Хатолик", errorMessage);
      }
    },
    [loadItems, fetchRequisitions, toast],
  );

  const handleAcceptPending = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        await acceptPendingItem(item.id);
        toast.success("Муваффақиятли", "Ресурс тасдиқланди");
        await loadItems(requisitionId);
        await fetchRequisitions();
      } catch (error: any) {
        console.error("Error accepting pending item:", error);
        const errorMessage =
          error?.response?.data?.message || "Ресурс тасдиқлашда хатолик";
        toast.error("Хатолик", errorMessage);
      }
    },
    [loadItems, fetchRequisitions, toast],
  );

  const handleRejectPending = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        await rejectPendingItem(item.id);
        toast.success("Муваффақиятли", "Ресурс рад этилди");
        await loadItems(requisitionId);
        await fetchRequisitions();
      } catch (error: any) {
        console.error("Error rejecting pending item:", error);
        const errorMessage =
          error?.response?.data?.message || "Ресурс рад этишда хатолик";
        toast.error("Хатолик", errorMessage);
      }
    },
    [loadItems, fetchRequisitions, toast],
  );

  const handleCloseModal = useCallback(() => {
    setMoveModalOpen(false);
    setSelectedMoveItem(null);
    setSelectedVendorId(null);
    setGivenAmount(0);
    setUnitPrice(0);
  }, []);

  const handleCloseEditModal = useCallback(() => {
    setEditModalOpen(false);
    setSelectedEditItem(null);
    setSelectedEditVendorId(null);
    setEditGivenAmount(0);
    setEditUnitPrice(0);
  }, []);

  const handleArchive = useCallback(
    (requisitionId: number) => {
      const requisition = requisitions.find((r) => r.id === requisitionId);
      if (!requisition) return;

      setItemToArchive({
        requisitionId,
        item:
          requisition.groups?.done?.items?.[0] ??
          ({
            name: `Сўров #${requisitionId}`,
          } as any),
      });

      setArchiveDialogOpen(true);
    },
    [requisitions],
  );

  const handleImageClick = (imageUrl: string) => {
    setImagePreviewUrl(imageUrl);
    setImageModalOpen(true);
  };

  const handleImageClick2 = (imageUrl: string) => {
    setImagePreviewUrl(imageUrl);
    setImageModalOpen(true);
  };

  const handleArchiveConfirm = useCallback(async () => {
    if (!itemToArchive) return;

    setArchiving(true);
    try {
      await archiveRequisitionItem(itemToArchive.requisitionId);
      toast.success("Муваффақиятли", "Ресурс архивга ўтказилди");
      await loadItems(itemToArchive.requisitionId);
      await fetchRequisitions();
      setArchiveDialogOpen(false);
      setItemToArchive(null);
    } catch (error: any) {
      console.error("Error archiving item:", error);
      const errorMessage =
        error?.response?.data?.message || "Ресурсни архивга ўтказишда хатолик";
      toast.error("Хатолик", errorMessage);
    } finally {
      setArchiving(false);
    }
  }, [itemToArchive, loadItems, fetchRequisitions, toast]);

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-slate-50 to-slate-100">
      <ResourceBoardHeader
        search={search}
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
        onSearchChange={setSearch}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />

      <div className="sticky top-[73px] z-10 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-sm px-6 py-2">
        <SummaryCards
          requestsCount={summaryCounts.requests}
          inProgressCount={summaryCounts.inProgress}
          sendCount={summaryCounts.send}
          doneCount={summaryCounts.done}
        />
      </div>

      {/* Static list - full width rows */}
      <div className="flex-1 overflow-y-auto">
        <div>
          {isLoadingRequisitions ? (
            <div className="flex items-center justify-center py-20">
              <div className="flex flex-col items-center gap-3">
                <div className="size-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                <p className="text-sm text-gray-500">Юкланмоқда...</p>
              </div>
            </div>
          ) : requisitions.length === 0 ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <p className="text-gray-500">Маълумот топилмади</p>
              </div>
            </div>
          ) : (
            <>
              {requisitions.map((req) => (
                <RequisitionCard
                  key={req.id}
                  requisition={req}
                  onToggle={handleToggle}
                  onLoadItems={handleLoadItems}
                  onMoveToPending={handleMoveToPending}
                  onMoveToDone={handleMoveToDone}
                  onAcceptPending={
                    canUpdateChildStatus ? handleAcceptPending : undefined
                  }
                  onRejectPending={
                    canUpdateChildStatus ? handleRejectPending : undefined
                  }
                  onEditInProgress={handleEditInProgressItem}
                  onArchive={handleArchive}
                  canMoveToPending={canMoveToPending}
                  draggedItem={draggedItem}
                  dragOverColumn={dragOverColumn}
                  onDragItemChange={setDraggedItem}
                  onDragOverColumnChange={setDragOverColumn}
                  handleImageClick={handleImageClick}
                  isLoadingItems={isLoadingItems(req.id)}
                  // YANGI: View funksiyasini ulash
                  onViewItem={handleViewItem}
                />
              ))}

              {requisitions.length < totalCount && (
                <div
                  ref={observerRef}
                  className="flex items-center justify-center py-4"
                >
                  {isLoadingRequisitions && requisitions.length > 0 && (
                    <div className="flex items-center gap-2">
                      <div className="size-5 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
                      <span className="text-sm text-gray-500">
                        Юкланмоқда...
                      </span>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </div>

      {/* Modal for "So'rovlar" -> "Jarayonda" */}
      <MoveToPendingModal
        open={moveModalOpen}
        title="Контрагентга бириктириш"
        selectedMoveItem={selectedMoveItem}
        selectedVendorId={selectedVendorId}
        givenAmount={givenAmount}
        unitPrice={unitPrice}
        moving={moving}
        vendors={vendors}
        vendorsLoading={vendorsLoading}
        onRefreshVendors={refetchVendors}
        onClose={handleCloseModal}
        onConfirm={handleMoveToPendingConfirm}
        onVendorChange={setSelectedVendorId}
        onGivenAmountChange={setGivenAmount}
        onUnitPriceChange={setUnitPrice}
        onClickImage={handleImageClick2}
      />

      {/* Modal for "Jarayonda" edit */}
      <MoveToPendingModal
        open={editModalOpen}
        title="Контрагентни ўзгартириш"
        selectedMoveItem={selectedEditItem}
        selectedVendorId={selectedEditVendorId}
        givenAmount={editGivenAmount}
        unitPrice={editUnitPrice}
        moving={editing}
        vendors={vendors}
        vendorsLoading={vendorsLoading}
        onRefreshVendors={refetchVendors}
        onClose={handleCloseEditModal}
        onConfirm={handleEditInProgressConfirm}
        onVendorChange={setSelectedEditVendorId}
        onGivenAmountChange={setEditGivenAmount}
        onUnitPriceChange={setEditUnitPrice}
        onClickImage={handleImageClick2}
      />

      {/* YANGI: Modal for "View" mode */}
      <MoveToPendingModal
        open={viewModalOpen}
        isViewMode={true} // View rejimini yoqish
        title="Ресурс маълумотлари"
        selectedMoveItem={selectedViewItem}
        selectedVendorId={selectedViewVendorId}
        givenAmount={viewGivenAmount}
        unitPrice={viewUnitPrice}
        moving={false}
        vendors={vendors}
        vendorsLoading={vendorsLoading}
        onClose={handleCloseViewModal}
        onConfirm={() => {}} // View modeda kerak emas
        onVendorChange={() => {}} // Read-only
        onGivenAmountChange={() => {}} // Read-only
        onUnitPriceChange={() => {}} // Read-only
        onClickImage={handleImageClick2}
      />

      {/* Archive confirmation dialog */}
      <AlertDialog open={archiveDialogOpen} onOpenChange={setArchiveDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Архивга ўтказиш</AlertDialogTitle>
            <AlertDialogDescription>
              {itemToArchive && (
                <>
                  <span className="font-semibold">
                    {itemToArchive.item.name}
                  </span>
                  ни архивга ўтказишни тасдиқлайсизми? Бу ресурс бордда
                  кўринади.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={archiving}>
              Бекор қилиш
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleArchiveConfirm}
              disabled={archiving}
              className="bg-amber-600 hover:bg-amber-700 text-white"
            >
              {archiving ? "Архивга ўтказилмоқда..." : "Тасдиқлаш"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <ImagePreviewDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        imageUrl={imagePreviewUrl}
        alt="Material"
      />
    </div>
  );
};

export default ResourceBoardPage;
