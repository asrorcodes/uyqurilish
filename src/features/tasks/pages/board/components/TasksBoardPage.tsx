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
 * Перформанс (юклаш / модаллар / танлов):
 * - Оғир модаллар (WorkModal, CreateWorkModal, RequestMoneyModal) lazy + Suspense — биринчи
 *   юкланишда asosiy JS кичикроқ; модал ochilganda алоҳида chunk юкланади.
 * - Tanlangan ishlar uchun `selectedIdSet` (Set) — har kartada `includes` O(n) ўрнига `has` O(1).
 * - `WorksTable` фақат ViewCreatedWorkModal ни `./modals/view-created-work` дан олади — `./modals`
 *   barrel бутун модалларни асосий bundlega tortmasин (Vite алоҳида chunk учун; import yo‘li muhim).
 */
import {
  useState,
  useMemo,
  useCallback,
  useEffect,
  useRef,
  lazy,
  Suspense,
} from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { BoardFilters, type ViewMode } from "./BoardFilters";
import { KanbanBoard } from "./KanbanBoard";
import { WorksTable } from "./WorksTable";

/**
 * Lazy modallar: sahifa birinchi marta ochilganda bu modullar yuklanmaydi — faqat kerak bo‘lganda
 * (chunk yuklanishi). Suspense fallback=null: foydalanuvchi modaldan oldin qisqa vaqt “bo‘sh” ko‘rishi mumkin,
 * lekin birinchi paint tezroq bo‘ladi.
 */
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
import type {
  BoardWorkItem,
  BoardStatus,
  MoveToProgressRequest,
} from "../types";
import { useBoardData } from "../hooks/useBoardData";
import { useBoardPermissions } from "../hooks/useBoardPermissions";
import { useBoardFiltersState } from "../hooks/useBoardFiltersState";
import { useBoardCategoryFilter } from "../hooks/useBoardCategoryFilter";
import { useWorkModal } from "../hooks/useWorkModal";
import { useBoardSelection } from "../hooks/useBoardSelection";
import { useBoardWorkActions } from "../hooks/useBoardWorkActions";
import { boardWorkItemToTableItem } from "../utils/boardTableUtils";
import { useAppToast } from "@/components/common/Toast";
import { useBoardHeader } from "../context/BoardHeaderContext";
import { BoardLoadingState, BoardErrorState } from "./ui";
import { getWorkOrder } from "../api/boardApi";
import type { WorkOrderDetail } from "../api/boardApi";

const TABLE_SIZE = 20;

/** WorkOrderDetail dan BoardWorkItem yasash (notification orqali modal ochish uchun) */
function workOrderDetailToBoardItem(d: WorkOrderDetail): BoardWorkItem {
  const status: BoardStatus =
    d.status === "COMPLETED" || d.status === "PENDING"
      ? "FINISHED"
      : "IN_PROGRESS";
  return {
    id: d.id,
    workType: d.workType,
    workTypeId: 0,
    workCode: d.workCode,
    categoryName: d.workCategory ?? "",
    bossName: d.bossName,
    boosId: d.bossId,
    unit: d.unit,
    unitId: 0,
    amount: d.amount,
    moneyType: "",
    moneyTypeId: 0,
    unitPrice: d.unitPrice,
    status,
    buildingName: d.buildingName ?? "",
    buildingId: 0,
    buildingSectionName: d.buildingSection ?? "",
    buildingSectionId: 0,
    requiredWorkId: d.requiredWorkId,
    start: d.start ?? "",
    end: d.end ?? "",
    comment: d.comment ?? null,
    totalPrice: d.unitPrice * d.amount,
    buildingColor: null,
    originalStatus: d.status,
    files: d.files ?? [],
    images: d.images ?? [],
  };
}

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
  const [isRefreshing, setIsRefreshing] = useState(false);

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

  const { selectedCategoryIds, handleCategoryFilterChange } =
    useBoardCategoryFilter(categories);

  const { openWorkModal, closeActiveWorkModal, activeWork, activeWorkMode } =
    useWorkModal();

  // Notification орқали келган CREATED / IN_PROGRESS ишларини автоматик очиш учун
  const [notificationCreatedId, setNotificationCreatedId] = useState<
    number | null
  >(null);
  const [notificationEditId, setNotificationEditId] = useState<number | null>(
    null,
  );

  // Location state дан ID'ларни олиб, локал state'ларга сақлаймиз
  useEffect(() => {
    const state = (location.state || {}) as {
      openCreatedFromNotificationId?: number;
      openEditFromNotificationId?: number;
    };

    let shouldClearState = false;

    if (state.openCreatedFromNotificationId) {
      setNotificationCreatedId(state.openCreatedFromNotificationId);
      shouldClearState = true;
    }

    if (state.openEditFromNotificationId) {
      setNotificationEditId(state.openEditFromNotificationId);
      shouldClearState = true;
    }

    if (shouldClearState) {
      // setState asinxron — URL state'ни keyingi tick'da tozalaymiz, shunda notificationEditId yangilangan bo'ladi
      const path = location.pathname + location.search;
      const timer = setTimeout(() => {
        navigate(path, { replace: true, state: {} });
      }, 0);
      return () => clearTimeout(timer);
    }
  }, [location.state, location.pathname, location.search, navigate]);

  // CREATED notification: ViewCreatedWorkModal ни очиш
  useEffect(() => {
    if (!notificationCreatedId) return;
    const work = created.find((w) => w.id === notificationCreatedId);
    if (!work) return;

    openWorkModal(work, "viewCreated");
    setNotificationCreatedId(null);
  }, [notificationCreatedId, created, openWorkModal]);

  // Refetch atigi bir marta (ish topilmasa) — cheksiz refetch oldini olish
  const notificationEditRefetchedRef = useRef(false);
  const notificationEditFetchByApiRef = useRef(false);

  // MoveToProgress / closed-work: EditWorkOrderModal (Жараёнда ёки Якунланди)
  // sourceId — work order id; board ro'yxatida topilmasa GET /works/boards/orders/{id} orqali yuklanadi
  useEffect(() => {
    if (!notificationEditId) return;

    const byId = (w: { id: number; requiredWorkId?: number }) =>
      w.id === notificationEditId || w.requiredWorkId === notificationEditId;

    const workInProgress = inProgress.find(byId) || finished.find(byId);

    if (workInProgress) {
      openWorkModal(workInProgress, "edit");
      setNotificationEditId(null);
      notificationEditRefetchedRef.current = false;
      notificationEditFetchByApiRef.current = false;
      return;
    }

    // Board ro'yxatida yo'q — avval bir marta refetch
    if (!notificationEditRefetchedRef.current) {
      notificationEditRefetchedRef.current = true;
      refetch();
      return;
    }

    // Refetch dan keyin ham topilmasa — GET /works/boards/orders/{id} orqali yuklab, modalni ochamiz
    if (!notificationEditFetchByApiRef.current) {
      notificationEditFetchByApiRef.current = true;
      const idToFetch = notificationEditId;
      getWorkOrder(idToFetch)
        .then((detail) => {
          const syntheticWork = workOrderDetailToBoardItem(detail);
          openWorkModal(syntheticWork, "edit");
          setNotificationEditId(null);
          notificationEditRefetchedRef.current = false;
          notificationEditFetchByApiRef.current = false;
        })
        .catch(() => {
          toast.error("Хатолик", "Иш маълумотлари юкланмади");
          setNotificationEditId(null);
          notificationEditRefetchedRef.current = false;
          notificationEditFetchByApiRef.current = false;
        });
    }
  }, [notificationEditId, inProgress, finished, openWorkModal, refetch, toast]);

  const {
    selectedWorkIds,
    selectedStatus,
    selectedBuildingName,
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
    onOpenRequestMoneyModal: () => setRequestMoneyModalOpen(true),
    isForeman,
    isAdmin,
  });

  const { canArchive, handleArchive, handleDelete } = useBoardWorkActions({
    refetch,
    handleDeleteCreatedWork,
    handleDeleteWorkOrder,
    isForeman,
    isWarehouseman,
  });

  const tableDataFromBoard = useMemo(() => {
    const combined: BoardWorkItem[] = [
      ...created,
      ...inProgress,
      ...finished,
      ...(showArchived ? archived : []),
    ];
    return combined.map(boardWorkItemToTableItem);
  }, [created, inProgress, finished, archived, showArchived]);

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
      // WAREHOUSEMAN: Жараёнда -> Кутилмоқда va Кутилмоқда -> Якунланди o'tkazish taqiqlanади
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
        if (!perm.isUpdateChildStatus) {
          toast.error(
            "Хатолик",
            "Жараёнда <-> Якунланди ўзгартиришлар учун рухсат йўқ",
          );
          return;
        }
      }

      // Жараёнда → Якунланди: аввал EditWorkOrderModal очилади,
      // статус фақат модалда \"Саклаш\" босилганда PUT орқали COMPLETED га ўтиши керак.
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
    ],
  );

  const handleEditSuccess = useCallback(() => {
    closeActiveWorkModal();
    toast.success("Муваффақиятли", "Иш статуси муваффақиятли якунланди");
    refetch();
  }, [refetch, closeActiveWorkModal, toast]);

  const handleAddNew = useCallback(() => {
    setCreateWorkModalOpen(true);
  }, []);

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

  /**
   * Tanlangan ish ID lari — Set ko‘rinishida. KanbanColumn har kartada `selectedIds.includes(id)`
   * qilsa, har bir karta uchun massiv bo‘ylab qidirish O(n) bo‘ladi; Set.has(id) esa O(1).
   * Buxgalterda checkbox yo‘q — undefined qaytaramiz.
   */
  const selectedIdSet = useMemo(
    () => (isAccountant ? undefined : new Set(selectedWorkIds)),
    [isAccountant, selectedWorkIds],
  );

  /** Ролга қараб устун номларини ўзгартириш: омборчида CREATED/IN_PROGRESS номи бошқача, фореманда FINISHED "ЯКУНЛАНДИ" */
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
      // FOREMAN uchun: FINISHED ustunini "Яkunlandi" deb ataymiz (endi "Кутилмоқда" emas)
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
            size={TABLE_SIZE}
            searchQuery={filters.search}
            dataFromBoard={tableDataFromBoard}
          />
        ) : loading ? (
          <BoardLoadingState />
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
            selectedIdSet={isAccountant ? undefined : selectedIdSet}
            onToggleSelect={isAccountant ? undefined : handleToggleSelectWork}
            selectedStatus={selectedStatus}
            selectedBuildingName={selectedBuildingName}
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

      {/* lazy modallar — yuqoridagi izoh; bir vaqtning o‘zida bitta Suspense yetarli */}
      <Suspense fallback={null}>
        {/* Yakka ish modali: MoveToProgress / Warehouseman / Edit / ViewCreated */}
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

        <CreateWorkModal
          open={createWorkModalOpen}
          onOpenChange={setCreateWorkModalOpen}
          onSuccess={handleCreateWorkSuccess}
        />

        <RequestMoneyModal
          open={requestMoneyModalOpen}
          onOpenChange={setRequestMoneyModalOpen}
          selectedWorks={selectedWorks}
          onSuccess={handleRequestMoneySuccess}
        />
      </Suspense>
    </div>
  );
};

export default TasksBoardPage;
