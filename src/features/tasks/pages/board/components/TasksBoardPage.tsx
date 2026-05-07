/**
 * TasksBoardPage — ишлар доскаси асосий саҳифаси.
 *
 * Вазифалари:
 * - Канбан доска ёки жадвал кўринишида ишларни кўрсатиш
 * - Фильтрлар, категория танлаш, статус ўзгартириш (drag&drop)
 * - Иш картасига босилганда ролга қараб модал очиш (таҳрир / кўриш / омборчи)
 * - Танланган ишлар учун якунлаш, архивлаш, пул сўраш
 * - Фильтр ва категория танловларини localStorage да сақлаш
 *
 * Барча рухсатлар useBoardPermissions, танлов useBoardSelection, модал useWorkModal,
 * фильтр useBoardFiltersState / useBoardCategoryFilter, амаллар useBoardWorkActions да.
 *
 * Перформанс:
 * - Lazy modallar faqat kerak bo‘lganda mount (chunk yuklanishi kechikadi).
 * - `selectedIdSet` — tanlovda Set.has O(1).
 * - Jadval ma’lumoti faqat `viewMode === "table"` bo‘lganda hisoblanadi.
 * - Notification deep link: `useBoardNotificationDeepLinks`.
 */
import { useState, useMemo, useCallback, useRef, lazy, Suspense } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { BoardFilters, type ViewMode } from "./BoardFilters";
import { KanbanBoard } from "./KanbanBoard";
import { WorksTable } from "./WorksTable";

const WorkModal = lazy(() =>
  import("./modals/WorkModal").then((m) => ({ default: m.WorkModal })),
);
const CreateWorkModal = lazy(() =>
  import("./modals/create-work").then((m) => ({ default: m.CreateWorkModal })),
);
const RequestMoneyModal = lazy(() =>
  import("./modals/request-money").then((m) => ({
    default: m.RequestMoneyModal,
  })),
);
const AnalyticsModal = lazy(() =>
  import("./modals/AnalyticsModal").then((m) => ({
    default: m.AnalyticsModal,
  })),
);
import type {
  BoardWorkItem,
  BoardStatus,
  MoveToProgressRequest,
} from "../types";
import { useBoardData } from "../hooks/useBoardData";
import { useBoardPermissions } from "../hooks/useBoardPermissions";
import { useBoardFiltersState } from "../hooks/useBoardFiltersState";
import { useBoardCategoryFilter } from "../hooks/useBoardCategoryFilter";
import { useBoardWorkStatusFilter } from "../hooks/useBoardWorkStatusFilter";
import { useWorkModal } from "../hooks/useWorkModal";
import { useBoardSelection } from "../hooks/useBoardSelection";
import { useBoardWorkActions } from "../hooks/useBoardWorkActions";
import { useBoardNotificationDeepLinks } from "../hooks/useBoardNotificationDeepLinks";
import { useAppToast } from "@/components/common/toast";
import { useBoardHeader } from "../context/BoardHeaderContext";
import { BoardErrorState, BoardModalChunkFallback } from "./ui";
import { prefetchCreateWorkLookup } from "./modals/create-work/hooks";

const TABLE_SIZE = 20;

const TasksBoardPage = () => {
  const toast = useAppToast();
  const navigate = useNavigate();
  const location = useLocation();
  const boardHeader = useBoardHeader();
  const {
    workRequestPermissions,
    getWorkRequestPermissions,
    isWarehouseman,
    isForeman,
    isAccountant,
    isAdmin,
  } = useBoardPermissions();

  const { filters, handleFiltersChange } = useBoardFiltersState();
  const [showArchived, setShowArchived] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("board");
  const [createWorkModalOpen, setCreateWorkModalOpen] = useState(false);
  const [requestMoneyModalOpen, setRequestMoneyModalOpen] = useState(false);
  const [analyticsModalOpen, setAnalyticsModalOpen] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const { workStatus: createdWorkStatus, handleWorkStatusChange } =
    useBoardWorkStatusFilter();

  const {
    created,
    inProgress,
    finished,
    archived,
    categories,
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
  } = useBoardData(filters, showArchived, createdWorkStatus);

  const { selectedCategoryIds, handleCategoryFilterChange } =
    useBoardCategoryFilter(categories);

  const { openWorkModal, closeActiveWorkModal, activeWork, activeWorkMode } =
    useWorkModal();

  const toastErrorRef = useRef(toast.error);
  toastErrorRef.current = toast.error;

  const onNotificationToastError = useCallback(
    (title: string, message: string) => {
      toastErrorRef.current(title, message);
    },
    [],
  );

  const onOpenRequestMoneyModal = useCallback(() => {
    setRequestMoneyModalOpen(true);
  }, []);

  const onOpenAnalyticsModal = useCallback(() => {
    setAnalyticsModalOpen(true);
  }, []);

  useBoardNotificationDeepLinks({
    location,
    navigate,
    created,
    inProgress,
    finished,
    refetch,
    openWorkModal,
    toastError: onNotificationToastError,
  });

  const {
    selectedWorkIds,
    selectedStatus,
    selectedBuildingName,
    selectedBuildingId,
    selectedWorks,
    handleToggleSelectWork,
    handleRequestMoneySuccess,
  } = useBoardSelection({
    boardHeader,
    created,
    inProgress,
    finished,
    refetch,
    handleStatusChangeApi,
    onOpenRequestMoneyModal: onOpenRequestMoneyModal,
    onOpenAnalyticsModal: onOpenAnalyticsModal,
    isForeman,
    isAdmin,
  });

  const handleAnalyticsUnselectWork = useCallback(
    (workId: number) => {
      const work = [...created, ...inProgress, ...finished].find(
        (w) => w.id === workId,
      );
      if (work) {
        handleToggleSelectWork(work, false);
      }
    },
    [created, inProgress, finished, handleToggleSelectWork],
  );

  const { canArchive, handleArchive, handleDelete } = useBoardWorkActions({
    refetch,
    handleDeleteCreatedWork,
    handleDeleteWorkOrder,
    isForeman,
    isWarehouseman,
  });

  const handleCardClick = useCallback(
    (work: BoardWorkItem) => {
      if (isWarehouseman) {
        openWorkModal(work, "warehouseman");
        return;
      }
      if (work.status === "CREATED") {
        openWorkModal(work, "viewCreated");
      } else {
        openWorkModal(work, "edit");
      }
    },
    [isWarehouseman, openWorkModal],
  );

  const handleMoveToProgress = useCallback(
    async (_data: MoveToProgressRequest) => {
      try {
        closeActiveWorkModal();
        await refetch(false);
      } catch (error) {
        console.error("Error refreshing board after move to progress:", error);
        throw error;
      }
    },
    [refetch, closeActiveWorkModal],
  );

  const handleStatusChange = useCallback(
    (work: BoardWorkItem, newStatus: BoardStatus, insertIndex?: number) => {
      if (
        isWarehouseman &&
        work.status === "CREATED" &&
        newStatus === "IN_PROGRESS"
      ) {
        return;
      }

      if (
        isWarehouseman &&
        work.status === "IN_PROGRESS" &&
        newStatus === "FINISHED"
      ) {
        openWorkModal(work, "warehouseman");
        return;
      }

      if (work.status === "CREATED" && newStatus === "IN_PROGRESS") {
        const perm = getWorkRequestPermissions();
        if (!perm.isCreate || !perm.isUpdateStatus) {
          toast.error(
            "Хатолик",
            "Яратилди -> Жараёнда ўтказиш учун рухсат йўқ",
          );
          return;
        }
        openWorkModal({ ...work, status: "IN_PROGRESS" }, "moveToProgress");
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
        const perm = getWorkRequestPermissions();
        if (!perm.isUpdateChildStatus && !isAdmin) {
          toast.error(
            "Хатолик",
            "Жараёнда <-> Якунланди ўзгартиришлар учун рухсат йўқ",
          );
          return;
        }
      }

      if (isMoveToFinished) {
        openWorkModal({ ...work, status: "FINISHED" }, "editComplete");
        return;
      }

      handleStatusChangeApi(work, newStatus, insertIndex);
    },
    [
      handleStatusChangeApi,
      handleReorderApi,
      getWorkRequestPermissions,
      openWorkModal,
      toast,
      isWarehouseman,
      isAdmin,
    ],
  );

  const handleEditSuccess = useCallback(() => {
    closeActiveWorkModal();
    toast.success("Муваффақиятли", "Иш статуси муваффақиятли якунланди");
    refetch();
  }, [refetch, closeActiveWorkModal, toast]);

  const handleAddNew = useCallback(() => {
    // Modal lazy chunk'ini va lookup'ni fon rejimida oldindan yuklab,
    // open bo'lgandagi kechikishni kamaytiramiz.
    void import("./modals/create-work");
    void prefetchCreateWorkLookup();
    setCreateWorkModalOpen(true);
  }, [setCreateWorkModalOpen]);

  const handleCreateWorkSuccess = useCallback(() => {
    refetch();
  }, [refetch]);

  const handleDuplicate = useCallback((_work: BoardWorkItem) => {}, []);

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

  const selectedIdSet = useMemo(
    () => (isAccountant ? undefined : new Set(selectedWorkIds)),
    [isAccountant, selectedWorkIds],
  );

  const columnTitleOverrides = useMemo(() => {
    if (isWarehouseman) {
      return {
        CREATED: "Жараёнда",
        IN_PROGRESS: "Кутилмоқда",
        ARCHIVED: "Архив",
      } as Partial<
        Record<"CREATED" | "IN_PROGRESS" | "FINISHED" | "ARCHIVED", string>
      >;
    }
    if (isForeman) {
      return {
        FINISHED: "ЯКУНЛАНДИ",
        ARCHIVED: "Архив",
      } as Partial<
        Record<"CREATED" | "IN_PROGRESS" | "FINISHED" | "ARCHIVED", string>
      >;
    }
    return {
      FINISHED: "ЯКУНЛАНДИ",
      ARCHIVED: "Архив",
    } as Partial<
      Record<"CREATED" | "IN_PROGRESS" | "FINISHED" | "ARCHIVED", string>
    >;
  }, [isWarehouseman, isForeman]);

  const showWorkModalShell = activeWork != null && activeWorkMode != null;

  return (
    <div className="flex h-full min-h-0 flex-col bg-slate-50">
      <div className="sticky top-0 z-20 bg-slate-50">
        <BoardFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onRefresh={handleRefresh}
          isRefreshing={isRefreshing}
        />
      </div>

      <div className="relative min-h-0 flex-1 overflow-x-auto overflow-y-auto px-4 pb-4 pt-3">
        {viewMode === "table" ? (
          <WorksTable
            size={TABLE_SIZE}
            searchQuery={filters.search}
          />
        ) : error ? (
          <BoardErrorState message={error} onRetry={() => refetch()} />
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
            onCardClick={handleCardClick}
            onStatusChange={handleStatusChange}
            selectedCategoryIds={selectedCategoryIds}
            onCategoryFilterChange={handleCategoryFilterChange}
            createdWorkStatus={createdWorkStatus}
            onCreatedWorkStatusChange={handleWorkStatusChange}
            onDuplicate={handleDuplicate}
            onArchive={handleArchive}
            canArchive={canArchive}
            onDelete={handleDelete}
            onAddNew={handleAddNew}
            selectedIds={isAccountant ? undefined : selectedWorkIds}
            selectedIdSet={isAccountant ? undefined : selectedIdSet}
            onToggleSelect={isAccountant ? undefined : handleToggleSelectWork}
            selectedStatus={selectedStatus}
            selectedBuildingName={selectedBuildingName}
            selectedBuildingId={selectedBuildingId}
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

      {showWorkModalShell && (
        <Suspense fallback={<BoardModalChunkFallback />}>
          <WorkModal
            work={activeWork}
            mode={activeWorkMode}
            onClose={closeActiveWorkModal}
            permissions={workRequestPermissions}
            isForeman={!!isForeman}
            isWarehouseman={!!isWarehouseman}
            onMoveToProgressConfirm={handleMoveToProgress}
            onEditSuccess={handleEditSuccess}
          />
        </Suspense>
      )}

      {createWorkModalOpen && (
        <Suspense fallback={<BoardModalChunkFallback />}>
          <CreateWorkModal
            open={createWorkModalOpen}
            onOpenChange={setCreateWorkModalOpen}
            onSuccess={handleCreateWorkSuccess}
          />
        </Suspense>
      )}

      {requestMoneyModalOpen && (
        <Suspense fallback={<BoardModalChunkFallback />}>
          <RequestMoneyModal
            open={requestMoneyModalOpen}
            onOpenChange={setRequestMoneyModalOpen}
            selectedWorks={selectedWorks}
            onSuccess={handleRequestMoneySuccess}
          />
        </Suspense>
      )}

      {analyticsModalOpen && (
        <Suspense fallback={<BoardModalChunkFallback />}>
          <AnalyticsModal
            open={analyticsModalOpen}
            onOpenChange={setAnalyticsModalOpen}
            selectedWorks={selectedWorks}
            onUnselectWork={handleAnalyticsUnselectWork}
            onAddWorks={handleAddNew}
          />
        </Suspense>
      )}
    </div>
  );
};

export default TasksBoardPage;
