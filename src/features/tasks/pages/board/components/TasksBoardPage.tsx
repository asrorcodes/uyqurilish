import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { BoardFilters, type ViewMode } from "./BoardFilters";
import { KanbanBoard } from "./KanbanBoard";
import { WorksTable } from "./WorksTable";
import { MoveToProgressModal } from "./MoveToProgressModal";
import { EditWorkOrderModal } from "./EditWorkOrderModal";
import { WarehousemanBoardModal } from "./WarehousemanBoardModal";
import { ViewCreatedWorkModal } from "./ViewCreatedWorkModal";
import { CreateWorkModal } from "./CreateWorkModal";
import { RequestMoneyModal } from "./RequestMoneyModal";
import { useAppToast } from "@/components/common/Toast";
import { updateWorkStatus, archiveCreatedWorks } from "../api/boardApi";
import { usePermissions } from "@/shared/common/usePermissions";
import type {
  BoardFilters as BoardFiltersType,
  BoardWorkItem,
  MoveToProgressRequest,
  BoardStatus,
} from "../types";
import { useBoardData } from "../hooks/useBoardData";
import { boardWorkItemToTableItem } from "../utils/boardTableUtils";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { useBoardHeader } from "../context/BoardHeaderContext";

const TasksBoardPage = () => {
  const toast = useAppToast();
  const boardHeader = useBoardHeader();
  const { user } = useAuthStore();
  const isWarehouseman = user?.roles?.includes("WAREHOUSEMAN");
  const isForeman = user?.roles?.includes("FOREMAN");
  const isAccountant = user?.roles?.includes("ACCOUNTANT");

  const [filters, setFilters] = useState<BoardFiltersType>({});
  const [selectedWork, setSelectedWork] = useState<BoardWorkItem | null>(null);
  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editWork, setEditWork] = useState<BoardWorkItem | null>(null);
  const [viewCreatedModalOpen, setViewCreatedModalOpen] = useState(false);
  const [viewCreatedWork, setViewCreatedWork] = useState<BoardWorkItem | null>(
    null,
  );
  const [warehousemanWork, setWarehousemanWork] =
    useState<BoardWorkItem | null>(null);
  const [createWorkModalOpen, setCreateWorkModalOpen] = useState(false);
  const [requestMoneyModalOpen, setRequestMoneyModalOpen] = useState(false);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [categoryFilterInitialized, setCategoryFilterInitialized] =
    useState(false);
  const [selectedWorkIds, setSelectedWorkIds] = useState<number[]>([]);
  const [selectedStatus, setSelectedStatus] = useState<BoardStatus | null>(
    null,
  );

  // View mode state
  const [viewMode, setViewMode] = useState<ViewMode>("board");
  const tableSize = 20;

  // Archived column visibility state
  const [showArchived, setShowArchived] = useState(false);

  const [isRefreshing, setIsRefreshing] = useState(false);

  // Permissions state
  const [workRequestPermissions, setWorkRequestPermissions] = useState<{
    isRequestMoney: boolean;
    isCreate: boolean;
    isUpdateStatus: boolean;
    isUpdateChildStatus: boolean;
    isUpdate: boolean;
    isDelete: boolean;
  } | null>(null);

  const {
    created,
    inProgress,
    finished,
    archived,
    categories,
    loading,
    isFetching,
    createdLoading,
    inProgressLoading,
    finishedLoading,
    archivedLoading,
    error,
    handleStatusChange: handleStatusChangeApi,
    handleReorder: handleReorderApi,
    handleDeleteCreatedWork,
    handleDeleteWorkOrder,
    refetch,
    hasMoreCreated,
    loadMoreCreated,
    loadingMoreCreated,
    hasMoreActive,
    loadMoreActive,
    loadingMoreActive,
    createdTotal,
    inProgressTotal,
    finishedTotal,
  } = useBoardData(filters, showArchived);

  // Jadval uchun ma'lumot
  const tableDataFromBoard = useMemo(() => {
    const combined: BoardWorkItem[] = [
      ...created,
      ...inProgress,
      ...finished,
      ...(showArchived ? archived : []),
    ];
    return combined.map(boardWorkItemToTableItem);
  }, [created, inProgress, finished, archived, showArchived]);

  // Filters'larni localStorage'da saqlash / o'qish
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem("board-filters");
      if (stored) {
        const parsed = JSON.parse(stored) as BoardFiltersType;
        setFilters(parsed);
      }
    } catch (error) {
      console.error("Error reading board filters from localStorage:", error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const hasFilters = Object.keys(filters).length > 0;
      if (hasFilters) {
        window.localStorage.setItem("board-filters", JSON.stringify(filters));
      } else {
        window.localStorage.removeItem("board-filters");
      }
    } catch (error) {
      console.error("Error saving board filters to localStorage:", error);
    }
  }, [filters]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const stored = window.localStorage.getItem("board-selected-category-ids");
      if (stored) {
        const parsed = JSON.parse(stored) as number[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setSelectedCategoryIds(parsed);
          setCategoryFilterInitialized(true);
        }
      }
    } catch (error) {
      console.error(
        "Error reading selected category IDs from localStorage:",
        error,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!categoryFilterInitialized) return;
    try {
      if (selectedCategoryIds.length > 0) {
        window.localStorage.setItem(
          "board-selected-category-ids",
          JSON.stringify(selectedCategoryIds),
        );
      } else {
        window.localStorage.removeItem("board-selected-category-ids");
      }
    } catch (error) {
      console.error(
        "Error saving selected category IDs to localStorage:",
        error,
      );
    }
  }, [selectedCategoryIds, categoryFilterInitialized]);

  useEffect(() => {
    if (!categoryFilterInitialized && categories && categories.length > 0) {
      const stored = window.localStorage.getItem("board-selected-category-ids");
      if (stored) {
        try {
          const parsed = JSON.parse(stored) as number[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            const validIds = parsed.filter((id) =>
              categories.some((c) => c.id === id),
            );
            if (validIds.length > 0) {
              setSelectedCategoryIds(validIds);
              setCategoryFilterInitialized(true);
              return;
            }
          }
        } catch (error) {
          console.error("Error parsing stored category IDs:", error);
        }
      }
      setSelectedCategoryIds(categories.map((c) => c.id));
      setCategoryFilterInitialized(true);
    }
  }, [categories, categoryFilterInitialized]);

  const { data: permissionsList } = usePermissions();

  useEffect(() => {
    const workRequestItem = permissionsList.find(
      (p) => p?.name === "workrequest",
    );
    if (workRequestItem?.permission) {
      setWorkRequestPermissions({
        isRequestMoney: Boolean(workRequestItem.permission.isRequestMoney),
        isCreate: Boolean(workRequestItem.permission.isCreate),
        isUpdateStatus: Boolean(workRequestItem.permission.isUpdateStatus),
        isUpdateChildStatus: Boolean(
          workRequestItem.permission.isUpdateChildStatus,
        ),
        isUpdate: Boolean(workRequestItem.permission.isUpdate),
        isDelete: Boolean(workRequestItem.permission.isDelete),
      });
    } else {
      setWorkRequestPermissions({
        isRequestMoney: false,
        isCreate: false,
        isUpdateStatus: false,
        isUpdateChildStatus: false,
        isUpdate: false,
        isDelete: false,
      });
    }
  }, [permissionsList]);

  const handleFiltersChange = useCallback((nextFilters: BoardFiltersType) => {
    setFilters(nextFilters);
  }, []);

  const handleCardClick = useCallback(
    (work: BoardWorkItem) => {
      if (isWarehouseman) {
        setWarehousemanWork(work);
        return;
      }
      if (work.status === "CREATED") {
        setViewCreatedWork(work);
        setViewCreatedModalOpen(true);
      } else {
        setEditWork(work);
        setEditModalOpen(true);
      }
    },
    [isWarehouseman],
  );

  const handleMoveToProgress = useCallback(
    async (_data: MoveToProgressRequest) => {
      try {
        setMoveModalOpen(false);
        setSelectedWork(null);
        await refetch(false);
      } catch (error) {
        console.error("Error refreshing board after move to progress:", error);
        throw error;
      }
    },
    [refetch],
  );

  const getWorkRequestPermissions = useCallback(() => {
    const item = permissionsList.find((p) => p?.name === "workrequest");
    const perm = item?.permission;
    return {
      isCreate: Boolean(perm?.isCreate),
      isUpdateStatus: Boolean(perm?.isUpdateStatus),
      isUpdateChildStatus: Boolean(perm?.isUpdateChildStatus),
    };
  }, [permissionsList]);

  const handleStatusChange = useCallback(
    (work: BoardWorkItem, newStatus: BoardStatus, insertIndex?: number) => {
      if (work.status === "CREATED" && newStatus === "IN_PROGRESS") {
        const perm = getWorkRequestPermissions();
        if (!perm.isCreate || !perm.isUpdateStatus) {
          toast.error(
            "Хатолик",
            "Яратилди -> Жараёнда ўтказиш учун рухсат йўқ",
          );
          return;
        }
        setSelectedWork({ ...work, status: "IN_PROGRESS" });
        setMoveModalOpen(true);
        return;
      }

      if (work.status === "IN_PROGRESS" && newStatus === "CREATED") {
        return;
      }

      if (
        work.status === "CREATED" &&
        newStatus === "CREATED" &&
        insertIndex !== undefined
      ) {
        handleReorderApi("CREATED", work.id, insertIndex);
        return;
      }

      const isMoveToFinished =
        work.status === "IN_PROGRESS" && newStatus === "FINISHED";
      const isMoveToInProgress =
        work.status === "FINISHED" && newStatus === "IN_PROGRESS";
      if (isMoveToFinished || isMoveToInProgress) {
        const allowedForWarehouseman = isWarehouseman && isMoveToFinished;
        const perm = getWorkRequestPermissions();
        if (!allowedForWarehouseman && !perm.isUpdateChildStatus) {
          toast.error(
            "Хатолик",
            "Жараёнда <-> Якунланди ўзгартиришлар учун рухсат йўқ",
          );
          return;
        }
      }
      handleStatusChangeApi(work, newStatus, insertIndex);
    },
    [handleStatusChangeApi, getWorkRequestPermissions, toast, isWarehouseman],
  );

  const handleModalOpenChange = useCallback((open: boolean) => {
    setMoveModalOpen(open);
    if (!open) {
      setSelectedWork(null);
    }
  }, []);

  const handleEditModalOpenChange = useCallback((open: boolean) => {
    setEditModalOpen(open);
    if (!open) {
      setEditWork(null);
    }
  }, []);

  const handleEditSuccess = useCallback(() => {
    setWarehousemanWork(null);
    toast.success("Муваффақиятли", "Иш статуси муваффақиятли якунланди");
    refetch();
  }, [refetch]);

  const handleCategoryFilterChange = useCallback((categoryIds: number[]) => {
    setSelectedCategoryIds(categoryIds);
  }, []);

  const handleAddNew = useCallback(() => {
    setCreateWorkModalOpen(true);
  }, []);

  const handleCreateWorkSuccess = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleDuplicate = useCallback((_work: BoardWorkItem) => {}, []);

  const canArchive = useCallback(
    (work: BoardWorkItem) => {
      if (isForeman) return false;
      if (isWarehouseman && work.status === "IN_PROGRESS") return false;
      return true;
    },
    [isForeman, isWarehouseman],
  );

  const handleArchive = useCallback(
    async (work: BoardWorkItem) => {
      try {
        if (work.status === "IN_PROGRESS" || work.status === "FINISHED") {
          await updateWorkStatus(work.id, "ARCHIVED");
          toast.success("Муваффақиятли", "Иш архивланди");
          await refetch();
        } else {
          await archiveCreatedWorks([work.id]);
          toast.success("Муваффақиятли", "Иш архивланди");
          await refetch();
        }
      } catch (error: any) {
        console.error("Error archiving work:", error);
        toast.error(
          "Хатолик",
          error?.response?.data?.message || "Архивлашда хатолик",
        );
      }
    },
    [refetch, toast],
  );

  const handleDelete = useCallback(
    async (work: BoardWorkItem) => {
      if (work.status === "CREATED") {
        await handleDeleteCreatedWork(work.id);
      } else {
        await handleDeleteWorkOrder(work.id);
      }
      refetch();
    },
    [toast],
  );

  const handleToggleSelectWork = useCallback(
    (work: BoardWorkItem, selected: boolean) => {
      setSelectedWorkIds((prev) => {
        if (selected) {
          if (selectedStatus && selectedStatus !== work.status) {
            return prev;
          }
          if (prev.includes(work.id)) return prev;
          return [...prev, work.id];
        }
        return prev.filter((id) => id !== work.id);
      });
      if (selected) {
        if (!selectedStatus) {
          setSelectedStatus(work.status);
        }
      }
    },
    [selectedStatus],
  );

  const handleCompleteSelected = useCallback(async () => {
    if (selectedWorkIds.length === 0 || selectedStatus !== "IN_PROGRESS") {
      return;
    }
    try {
      await Promise.all(
        selectedWorkIds.map((id) => {
          const work = inProgress.find((w) => w.id === id);
          if (work) {
            return handleStatusChangeApi(work, "FINISHED");
          }
        }),
      );
      toast.success(
        "Муваффақиятли",
        `${selectedWorkIds.length} та иш якунланди`,
      );
      setSelectedWorkIds([]);
      setSelectedStatus(null);
      await refetch();
    } catch (error: any) {
      console.error("Error completing works:", error);
      toast.error(
        "Хатолик",
        error?.response?.data?.message || "Якунлашда хатолик",
      );
    }
  }, [
    selectedWorkIds,
    selectedStatus,
    inProgress,
    handleStatusChangeApi,
    refetch,
    toast,
  ]);

  const handleArchiveSelected = useCallback(async () => {
    if (selectedWorkIds.length === 0) {
      return;
    }
    try {
      if (selectedStatus === "CREATED") {
        await archiveCreatedWorks(selectedWorkIds);
        toast.success(
          "Муваффақиятли",
          `${selectedWorkIds.length} та иш архивланди`,
        );
        setSelectedWorkIds([]);
        setSelectedStatus(null);
        await refetch();
        return;
      }

      if (selectedStatus !== "IN_PROGRESS" && selectedStatus !== "FINISHED") {
        toast.error(
          "Хатолик",
          'Фақат "Яратилди", "Жараёнда" ва "Якунланди" ишларни архивлаш мумкин',
        );
        return;
      }

      const worksToArchive =
        selectedStatus === "IN_PROGRESS"
          ? inProgress.filter((w) => selectedWorkIds.includes(w.id))
          : finished.filter((w) => selectedWorkIds.includes(w.id));

      await Promise.all(
        worksToArchive.map((work) => updateWorkStatus(work.id, "ARCHIVED")),
      );
      toast.success(
        "Муваффақиятли",
        `${selectedWorkIds.length} та иш архивланди`,
      );
      setSelectedWorkIds([]);
      setSelectedStatus(null);
      await refetch();
    } catch (error: any) {
      console.error("Error archiving works:", error);
      toast.error(
        "Хатолик",
        error?.response?.data?.message || "Архивлашда хатолик",
      );
    }
  }, [selectedWorkIds, selectedStatus, inProgress, finished, refetch, toast]);

  const boardHeaderRef = useRef(boardHeader);
  boardHeaderRef.current = boardHeader;

  const selectedWorks = useMemo(() => {
    if (!selectedStatus || selectedWorkIds.length === 0) return [];
    const allWorks = [
      ...(selectedStatus === "CREATED" ? created : []),
      ...(selectedStatus === "IN_PROGRESS" ? inProgress : []),
      ...(selectedStatus === "FINISHED" ? finished : []),
    ];
    return allWorks.filter((work) => selectedWorkIds.includes(work.id));
  }, [selectedWorkIds, selectedStatus, created, inProgress, finished]);

  useEffect(() => {
    const header = boardHeaderRef.current;
    if (header) {
      header.setSelectedCount(selectedWorkIds.length);
      header.setSelectedStatus(selectedStatus);
      if (selectedStatus === "CREATED" && selectedWorkIds.length > 0) {
        header.setSelectedWorkIdsForResourceRequest(selectedWorkIds);
      } else {
        header.setSelectedWorkIdsForResourceRequest([]);
      }
      // FOREMAN uchun: FINISHED ustunidagi tanlangan ishlarning originalStatus larini uzat
      if (selectedStatus === "FINISHED" && selectedWorks.length > 0) {
        const originalStatuses = selectedWorks
          .map((w) => w.originalStatus)
          .filter(
            (s): s is "PENDING" | "COMPLETED" =>
              s === "PENDING" || s === "COMPLETED",
          );
        header.setSelectedFinishedOriginalStatuses(originalStatuses);
      } else {
        header.setSelectedFinishedOriginalStatuses([]);
      }
    }
    if (selectedWorkIds.length === 0 && selectedStatus !== null) {
      setSelectedStatus(null);
    }
  }, [selectedWorkIds, selectedStatus, selectedWorks]);

  const handleRequestMoney = useCallback(() => {
    if (selectedWorks.length === 0) {
      toast.error("Хатолик", "Ишлар танланмаган");
      return;
    }
    setRequestMoneyModalOpen(true);
  }, [selectedWorks, toast]);

  const handleRequestMoneySuccess = useCallback(() => {
    setSelectedWorkIds([]);
    setSelectedStatus(null);
    refetch();
  }, [refetch]);

  useEffect(() => {
    const header = boardHeaderRef.current;
    if (!header) return;
    if (selectedWorks.length === 0) {
      header.setIsRequestMoneyDisabled(false);
      return;
    }
    const allCompleted = selectedWorks.every((w) => w.progress === 100);
    header.setIsRequestMoneyDisabled(allCompleted);
  }, [selectedWorks]);

  const handleCompleteSelectedRef = useRef(handleCompleteSelected);
  const handleArchiveSelectedRef = useRef(handleArchiveSelected);
  const handleRequestMoneyRef = useRef(handleRequestMoney);
  const toastRef = useRef(toast);

  useEffect(() => {
    handleCompleteSelectedRef.current = handleCompleteSelected;
    handleArchiveSelectedRef.current = handleArchiveSelected;
    handleRequestMoneyRef.current = handleRequestMoney;
    toastRef.current = toast;
  }, [
    handleCompleteSelected,
    handleArchiveSelected,
    handleRequestMoney,
    toast,
  ]);

  useEffect(() => {
    const header = boardHeaderRef.current;
    if (header?.setActions) {
      header.setActions({
        onComplete: () => handleCompleteSelectedRef.current(),
        onArchive: () => handleArchiveSelectedRef.current(),
        onRequestMoney: () => handleRequestMoneyRef.current(),
      });
    }
  }, []);

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    try {
      await refetch();
    } catch (error) {
      console.error("Error refreshing data:", error);
    } finally {
      setTimeout(() => setIsRefreshing(false), 500);
    }
  }, [refetch]);

  // "Yakunlandi" ustuni nomi — bu rollarda "Яkunlandi" (o'zbek tilida ham shu)
  // WAREHOUSEMAN: FINISHED => "Кутилмоқда", FOREMAN: FINISHED => "Кутилмоқда"
  // Admin/Accountant/PTO/Foreman: FINISHED => "Яkunlandi"
  const columnTitleOverrides = useMemo(() => {
    if (isWarehouseman) {
      return { CREATED: "Жараёнда", IN_PROGRESS: "Кутилмоқда" } as Partial<
        Record<"CREATED" | "IN_PROGRESS" | "FINISHED" | "ARCHIVED", string>
      >;
    }
    if (isForeman) {
      // FOREMAN uchun: FINISHED ustunini "Яkunlandi" deb ataymiz (endi "Кутилмоқда" emas)
      return { FINISHED: "ЯКУНЛАНДИ" } as Partial<
        Record<"CREATED" | "IN_PROGRESS" | "FINISHED" | "ARCHIVED", string>
      >;
    }
    return undefined;
  }, [isWarehouseman, isForeman]);

  return (
    <div className="h-full flex flex-col bg-slate-50">
      {/* Filters – sticky navbar */}
      <div className="sticky top-0 z-20 bg-slate-50">
        <BoardFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          isFetching={isFetching || isRefreshing}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
        />
      </div>

      {/* Kanban board yoki Table view yoki loader */}
      <div className="flex-1 overflow-hidden px-4 pb-4 pt-3 relative">
        {viewMode === "table" ? (
          <WorksTable
            size={tableSize}
            searchQuery={filters.search}
            dataFromBoard={tableDataFromBoard}
          />
        ) : loading ? (
          <div className="h-full flex items-center justify-center">
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 px-8 py-6 flex flex-col items-center gap-4 max-w-md w-full">
              <div className="flex items-center justify-center w-12 h-12 rounded-full bg-blue-50">
                <Loader2 className="h-6 w-6 animate-spin text-[#635bff]" />
              </div>
              <div className="space-y-1 text-center">
                <div className="text-sm font-medium text-gray-900">
                  Маълумот юкланмоқда...
                </div>
                <div className="text-xs text-gray-500">
                  Илтимос, бир оз кутинг. Доска маълумотлари тайёрланмоқда.
                </div>
              </div>
              <div className="w-full pt-2 space-y-2">
                <Skeleton className="h-2 w-full" />
                <Skeleton className="h-2 w-5/6" />
                <Skeleton className="h-2 w-4/6" />
              </div>
            </div>
          </div>
        ) : error ? (
          <div className="h-full flex items-center justify-center">
            <div className="text-center space-y-4">
              <div className="text-red-600 text-lg font-semibold">
                Хатолик юз берди
              </div>
              <div className="text-sm text-gray-600">{error}</div>
              <button
                onClick={() => refetch()}
                className="px-4 py-2 bg-[#635bff] text-white rounded-lg hover:bg-[#5548d9] transition-colors text-sm font-medium"
              >
                Қайта юклаш
              </button>
            </div>
          </div>
        ) : (
          <KanbanBoard
            categories={categories}
            created={created}
            inProgress={inProgress}
            finished={finished}
            archived={archived}
            createdLoading={createdLoading}
            inProgressLoading={inProgressLoading}
            finishedLoading={finishedLoading}
            archivedLoading={archivedLoading}
            isFetching={isFetching}
            onCardClick={handleCardClick}
            onStatusChange={handleStatusChange}
            selectedCategoryIds={selectedCategoryIds}
            onCategoryFilterChange={handleCategoryFilterChange}
            onDuplicate={handleDuplicate}
            onArchive={handleArchive}
            canArchive={canArchive}
            onDelete={handleDelete}
            onAddNew={handleAddNew}
            selectedIds={isAccountant ? undefined : selectedWorkIds}
            onToggleSelect={isAccountant ? undefined : handleToggleSelectWork}
            selectedStatus={selectedStatus}
            searchQuery={filters.search}
            showArchived={showArchived}
            onShowArchivedChange={setShowArchived}
            columnTitleOverrides={columnTitleOverrides}
            isWarehouseman={!!isWarehouseman}
            hasMoreCreated={hasMoreCreated}
            loadMoreCreated={loadMoreCreated}
            loadingMoreCreated={loadingMoreCreated}
            hasMoreActive={hasMoreActive}
            loadMoreActive={loadMoreActive}
            loadingMoreActive={loadingMoreActive}
            createdTotal={createdTotal}
            inProgressTotal={inProgressTotal}
            finishedTotal={finishedTotal}
          />
        )}
      </div>

      {/* MoveToProgressModal */}
      {selectedWork && (
        <MoveToProgressModal
          open={moveModalOpen}
          onOpenChange={handleModalOpenChange}
          work={selectedWork}
          onConfirm={handleMoveToProgress}
          permissions={workRequestPermissions}
        />
      )}

      {/* WarehousemanBoardModal */}
      {warehousemanWork && (
        <WarehousemanBoardModal
          open={!!warehousemanWork}
          onOpenChange={(open) => {
            if (!open) setWarehousemanWork(null);
          }}
          work={warehousemanWork}
          onSuccess={handleEditSuccess}
        />
      )}

      {/* EditWorkOrderModal */}
      {editWork && !isWarehouseman && (
        <EditWorkOrderModal
          open={editModalOpen}
          onOpenChange={handleEditModalOpenChange}
          work={editWork}
          onSuccess={handleEditSuccess}
          permissions={workRequestPermissions}
          isForeman={isForeman}
          isWarehouseman={false}
        />
      )}

      {/* ViewCreatedWorkModal */}
      {viewCreatedWork && (
        <ViewCreatedWorkModal
          open={viewCreatedModalOpen}
          onOpenChange={(open) => {
            setViewCreatedModalOpen(open);
            if (!open) {
              setViewCreatedWork(null);
            }
          }}
          work={viewCreatedWork}
        />
      )}

      {/* CreateWorkModal */}
      <CreateWorkModal
        open={createWorkModalOpen}
        onOpenChange={setCreateWorkModalOpen}
        onSuccess={handleCreateWorkSuccess}
      />

      {/* RequestMoneyModal */}
      <RequestMoneyModal
        open={requestMoneyModalOpen}
        onOpenChange={setRequestMoneyModalOpen}
        selectedWorks={selectedWorks}
        onSuccess={handleRequestMoneySuccess}
      />
    </div>
  );
};

export default TasksBoardPage;
