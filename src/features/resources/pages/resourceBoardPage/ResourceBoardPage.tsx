/**
 * Resource Board – Resurs so'rovlari uchun asosiy sahifa.
 *
 * Struktura:
 * - Header: qidiruv, sahifa, hajmi
 * - SummaryCards: So'rovlar, Jarayonda, Yuborilgan, Yakunlangan
 * - Ro'yxat: RequisitionCard (har bir so'rov – accordion, ichida 4 ustun)
 * - Infinite scroll: pastga scroll qilganda yangi sahifa yuklanadi
 * - Modallar: Move to Pending, Edit, View, Archive tasdiqlash
 */
import { useState, useCallback, useEffect, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { useAppToast } from "@/components/common/toast";
import { useResourceBoard } from "./hooks/useResourceBoard";
import { useDebounce } from "./hooks/useDebounce";
import { useResourceBoardPermissions } from "./hooks/useResourceBoardPermissions";
import { useResourceBoardModals } from "./hooks/useResourceBoardModals";
import { useInfiniteScroll } from "./hooks/useInfiniteScroll";
import {
  moveItemToDone,
  acceptPendingItem,
  rejectPendingItem,
  deleteRequisition,
} from "./api/resourceBoardApi";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { useContractors } from "@/features/contractors/hooks/useContractors";
import { ResourceBoardHeader } from "./components/ResourceBoardHeader";
import { SummaryCards } from "./components/SummaryCards";
import { ResourceBoardContent } from "./components/ResourceBoardContent";
import { MoveToPendingModal } from "./components/MoveToPendingModal";
import { ArchiveConfirmDialog } from "./components/ArchiveConfirmDialog";
import { DeleteConfirmDialog } from "./components/DeleteConfirmDialog";
import { ImagePreviewDialog } from "../../components/ImagePreviewDialog";
import type {
  ResourceRequisitionWithUI,
  ResourceRequisitionItem,
  ColumnStatus,
} from "./types";

const ResourceBoardPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const toast = useAppToast();
  const { user } = useAuthStore();
  const isWarehouseman = user?.roles?.includes("WAREHOUSEMAN");
  const isAdmin = user?.roles?.includes("ADMIN") ?? false;

  // ========== Pagination & Search ==========
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(20);
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounce(search, 500);

  // ========== Data State ==========
  const [requisitions, setRequisitions] = useState<ResourceRequisitionWithUI[]>(
    [],
  );
  const [totalCount, setTotalCount] = useState(0);
  const [summaryCounts, setSummaryCounts] = useState({
    requests: 0,
    inProgress: 0,
    send: 0,
    done: 0,
  });

  // ========== Drag & Drop State ==========
  const [draggedItem, setDraggedItem] = useState<{
    item: ResourceRequisitionItem;
    requisitionId: number;
    fromStatus: ColumnStatus;
  } | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<ColumnStatus | null>(
    null,
  );

  // ========== Archived column visibility ==========
  const [showArchived, setShowArchived] = useState(false);
  const [archivedRequisitions, setArchivedRequisitions] = useState<
    ResourceRequisitionWithUI[]
  >([]);
  const [totalArchivedCount, setTotalArchivedCount] = useState(0);

  // ========== Image Preview Modal ==========
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");

  // ========== Delete Dialog ==========
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deleteTargetId, setDeleteTargetId] = useState<number | null>(null);
  const [deleting, setDeleting] = useState(false);

  // ========== Permissions ==========
  const { canMoveToPending, canUpdateChildStatus } =
    useResourceBoardPermissions();

  // ========== Resource Board Data ==========
  const {
    fetchRequisitions,
    loadItems,
    isLoadingRequisitions,
    isLoadingItems,
    fetchArchivedRequisitions,
    isLoadingArchived,
  } = useResourceBoard(
    page,
    pageSize,
    debouncedSearch,
    setRequisitions,
    setTotalCount,
    setSummaryCounts,
    setArchivedRequisitions,
    setTotalArchivedCount,
  );

  // ========== Modals (Move, Edit, View, Archive) ==========
  const modals = useResourceBoardModals(
    loadItems,
    fetchRequisitions,
    canMoveToPending,
    useCallback(() => {
      if (showArchived) void fetchArchivedRequisitions(true);
    }, [showArchived, fetchArchivedRequisitions]),
  );

  // ========== Vendors (Kontragentlar) — faqat Move/Edit modal ochiq bo'lganda so'rov yuboriladi ==========
  const vendorsModalOpen = modals.moveState.open || modals.editState.open;
  const {
    contractors: vendors,
    loading: vendorsLoading,
    refetch: refetchVendors,
  } = useContractors(
    { page: 0, size: 100 },
    { enabled: vendorsModalOpen && !isWarehouseman },
  );

  // ========== Infinite Scroll ==========
  const infiniteScrollRef = useInfiniteScroll({
    hasMore: requisitions.length > 0 && requisitions.length < totalCount,
    isLoading: isLoadingRequisitions,
    onLoadMore: useCallback(() => setPage((p) => p + 1), []),
  });

  // ========== Effects ==========

  /** Birinchi yuklanish va page/search o'zgarganda so'rovlarni yuklash (dublikat so'rovlarning oldini olish) */
  const fetchInProgressRef = useRef(false);
  useEffect(() => {
    if (fetchInProgressRef.current) return;
    fetchInProgressRef.current = true;
    fetchRequisitions().finally(() => {
      fetchInProgressRef.current = false;
    });
  }, [fetchRequisitions]);

  /** Qidiruv o'zgarganda ochiq accordionlarning itemslarini qayta yuklash */
  useEffect(() => {
    const expanded = requisitions.filter((r) => r.isExpanded);
    expanded.forEach((r) => void loadItems(r.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debouncedSearch]);

  /** Arxiv ochilganda arxivlangan so'rovlarni yuklash */
  useEffect(() => {
    if (showArchived) void fetchArchivedRequisitions();
  }, [showArchived, fetchArchivedRequisitions]);

  /** URL ?open=ID bo'lsa – shu so'rov accordionini ochish (Materiallar "Resurs so'rash" Toast linkidan kelganda) */
  const openedFromUrlRef = useRef<number | null>(null);
  useEffect(() => {
    const openIdStr = searchParams.get("open");
    if (!openIdStr || showArchived) return;
    const openId = Number(openIdStr);
    if (!Number.isFinite(openId)) return;
    if (openedFromUrlRef.current === openId) return;
    if (isLoadingRequisitions || requisitions.length === 0) return;
    const found = requisitions.some((r) => r.id === openId);
    if (!found) return;
    openedFromUrlRef.current = openId;
    setRequisitions((prev) =>
      prev.map((req) =>
        req.id === openId ? { ...req, isExpanded: true } : req,
      ),
    );
    void loadItems(openId);
    setSearchParams(
      (prev) => {
        prev.delete("open");
        return prev;
      },
      { replace: true },
    );
  }, [
    searchParams,
    showArchived,
    isLoadingRequisitions,
    requisitions,
    loadItems,
    setSearchParams,
  ]);

  // ========== Handlers ==========

  const handleToggle = useCallback(
    (id: number) => {
      if (showArchived) {
        // Arxiv rejimi: archivedRequisitions ustida ishlaymiz
        setArchivedRequisitions((prev) => {
          const before = prev.find((r) => r.id === id);
          const willExpand = before ? !before.isExpanded : true;

          const next = prev.map((req) =>
            req.id === id ? { ...req, isExpanded: !req.isExpanded } : req,
          );

          if (willExpand && !before?.groups) void loadItems(id);
          return next;
        });
      } else {
        // Oddiy rejim: asosiy requisitions ustida ishlaymiz
        setRequisitions((prev) => {
          const before = prev.find((r) => r.id === id);
          const willExpand = before ? !before.isExpanded : true;

          const next = prev.map((req) =>
            req.id === id ? { ...req, isExpanded: !req.isExpanded } : req,
          );

          if (willExpand && !before?.groups) void loadItems(id);
          return next;
        });
      }
    },
    [showArchived, setArchivedRequisitions, setRequisitions, loadItems],
  );

  const handleLoadItems = useCallback(
    (id: number) => void loadItems(id),
    [loadItems],
  );

  /** Jarayonda/Send/Done ustunlarida keyingi statusga o'tkazish */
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
        } else return;

        await loadItems(requisitionId, true);
        await fetchRequisitions(true);
      } catch (error: unknown) {
        const err = error as { response?: { data?: { message?: string } } };
        const msg = err?.response?.data?.message || "Ресурс кўчиришда хатолик";
        toast.error("Хатолик", msg);
      }
    },
    [loadItems, fetchRequisitions, toast],
  );

  /** Jarayonda elementni tasdiqlash */
  const handleAcceptPending = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        await acceptPendingItem(item.id);
        toast.success("Муваффақиятли", "Ресурс тасдиқланди");
        await loadItems(requisitionId, true);
        await fetchRequisitions(true);
      } catch (error: unknown) {
        const err = error as { response?: { data?: { message?: string } } };
        const msg =
          err?.response?.data?.message || "Ресурс тасдиқлашда хатолик";
        toast.error("Хатолик", msg);
      }
    },
    [loadItems, fetchRequisitions, toast],
  );

  /** Jarayonda elementni rad etish */
  const handleRejectPending = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        await rejectPendingItem(item.id);
        toast.success("Муваффақиятли", "Ресурс рад этилди");
        await loadItems(requisitionId, true);
        await fetchRequisitions(true);
      } catch (error: unknown) {
        const err = error as { response?: { data?: { message?: string } } };
        const msg = err?.response?.data?.message || "Ресурс рад этишда хатолик";
        toast.error("Хатолик", msg);
      }
    },
    [loadItems, fetchRequisitions, toast],
  );

  /** Arxivga o'tkazish – modals hook dan */
  const handleArchive = useCallback(
    (requisitionId: number) =>
      modals.openArchiveDialog(requisitions, requisitionId),
    [modals, requisitions],
  );

  /** Rasim preview – bitta handler */
  const handleImageClick = useCallback((imageUrl: string) => {
    setImagePreviewUrl(imageUrl);
    setImageModalOpen(true);
  }, []);

  /** So'rovni o'chirish – faqat REQUEST statusida */
  const handleOpenDeleteDialog = useCallback((requisitionId: number) => {
    setDeleteTargetId(requisitionId);
    setDeleteDialogOpen(true);
  }, []);

  const handleConfirmDelete = useCallback(async () => {
    if (deleteTargetId == null) return;
    setDeleting(true);
    try {
      await deleteRequisition(deleteTargetId);
      toast.success("Муваффақиятли", "Сўров ўчирилди");
      setDeleteDialogOpen(false);
      setDeleteTargetId(null);
      await fetchRequisitions(true);
    } catch (error: unknown) {
      const err = error as { response?: { data?: { message?: string } } };
      const msg = err?.response?.data?.message || "Сўровни ўчиришда хатолик";
      toast.error("Хатолик", msg);
    } finally {
      setDeleting(false);
    }
  }, [deleteTargetId, fetchRequisitions, toast]);

  // ========== Render ==========

  return (
    <div className="absolute inset-0 flex flex-col bg-gradient-to-br from-slate-50 to-slate-100 overflow-hidden">
      <ResourceBoardHeader
        search={search}
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
        onSearchChange={setSearch}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        showArchived={showArchived}
        onShowArchivedChange={setShowArchived}
      />

      <div className="z-10 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-sm px-6 py-2 shrink-0">
        <SummaryCards
          requestsCount={summaryCounts.requests}
          inProgressCount={summaryCounts.inProgress}
          sendCount={summaryCounts.send}
          doneCount={summaryCounts.done}
        />
      </div>

      <div className="flex-1 overflow-auto">
        <div className="min-w-fit">
          <ResourceBoardContent
            isLoading={isLoadingRequisitions}
            requisitions={requisitions}
            totalCount={totalCount}
            isLoadingItems={isLoadingItems}
            infiniteScrollRef={infiniteScrollRef}
            onToggle={handleToggle}
            onLoadItems={handleLoadItems}
            onMoveToPending={modals.openMoveModal}
            onMoveToDone={handleMoveToDone}
            onAcceptPending={handleAcceptPending}
            onRejectPending={handleRejectPending}
            onEditInProgress={modals.openEditModal}
            onArchive={handleArchive}
            onDelete={handleOpenDeleteDialog}
            isAdmin={isAdmin}
            isWarehouseman={isWarehouseman}
            onViewItem={isWarehouseman ? () => {} : modals.openViewModal}
            onImageClick={handleImageClick}
            canMoveToPending={canMoveToPending}
            canUpdateChildStatus={canUpdateChildStatus}
            draggedItem={draggedItem}
            dragOverColumn={dragOverColumn}
            onDragItemChange={setDraggedItem}
            onDragOverColumnChange={setDragOverColumn}
            showArchived={showArchived}
            archivedRequisitions={archivedRequisitions}
            totalArchivedCount={totalArchivedCount}
            isLoadingArchived={isLoadingArchived}
          />
        </div>
      </div>

      {/* Move to Pending modal */}
      <MoveToPendingModal
        open={modals.moveState.open}
        title="Контрагентга бириктириш"
        selectedMoveItem={modals.moveState.selectedItem}
        selectedVendorId={modals.moveState.vendorId}
        selectedVendorName={modals.moveState.vendorName}
        givenAmount={modals.moveState.givenAmount}
        unitPrice={modals.moveState.unitPrice}
        moving={modals.moveState.loading}
        vendors={vendors}
        vendorsLoading={vendorsLoading}
        onRefreshVendors={refetchVendors}
        onClose={modals.closeMoveModal}
        onConfirm={modals.confirmMove}
        onVendorChange={(id) =>
          modals.setMoveState((s) => ({ ...s, vendorId: id }))
        }
        onGivenAmountChange={(amt) =>
          modals.setMoveState((s) => ({ ...s, givenAmount: amt }))
        }
        onUnitPriceChange={(price) =>
          modals.setMoveState((s) => ({ ...s, unitPrice: price }))
        }
        onClickImage={handleImageClick}
        showConversion={canMoveToPending}
      />

      {/* Edit in Progress modal */}
      <MoveToPendingModal
        open={modals.editState.open}
        title="Контрагентни ўзгартириш"
        selectedMoveItem={modals.editState.selectedItem}
        selectedVendorId={modals.editState.vendorId}
        selectedVendorName={modals.editState.vendorName}
        givenAmount={modals.editState.givenAmount}
        unitPrice={modals.editState.unitPrice}
        moving={modals.editState.loading}
        vendors={vendors}
        vendorsLoading={vendorsLoading}
        onRefreshVendors={refetchVendors}
        onClose={modals.closeEditModal}
        onConfirm={modals.confirmEdit}
        onVendorChange={(id) =>
          modals.setEditState((s) => ({ ...s, vendorId: id }))
        }
        onGivenAmountChange={(amt) =>
          modals.setEditState((s) => ({ ...s, givenAmount: amt }))
        }
        onUnitPriceChange={(price) =>
          modals.setEditState((s) => ({ ...s, unitPrice: price }))
        }
        onClickImage={handleImageClick}
      />

      {/* View modal (read-only) */}
      <MoveToPendingModal
        open={modals.viewState.open}
        isViewMode
        title="Ресурс маълумотлари"
        selectedMoveItem={modals.viewState.selectedItem}
        selectedVendorId={modals.viewState.vendorId}
        selectedVendorName={modals.viewState.vendorName}
        givenAmount={modals.viewState.givenAmount}
        unitPrice={modals.viewState.unitPrice}
        moving={false}
        vendors={vendors}
        vendorsLoading={vendorsLoading}
        onClose={modals.closeViewModal}
        onConfirm={() => {}}
        onVendorChange={() => {}}
        onGivenAmountChange={() => {}}
        onUnitPriceChange={() => {}}
        onClickImage={handleImageClick}
      />

      <ArchiveConfirmDialog
        open={modals.archiveDialogOpen}
        onOpenChange={(open) => {
          if (!open) modals.closeArchiveDialog();
          else modals.setArchiveDialogOpen(open);
        }}
        itemName={modals.itemToArchive?.item?.name}
        archiving={modals.archiving}
        onConfirm={modals.confirmArchive}
      />

      <DeleteConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            setDeleteDialogOpen(false);
            setDeleteTargetId(null);
          }
        }}
        deleting={deleting}
        onConfirm={handleConfirmDelete}
      />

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
