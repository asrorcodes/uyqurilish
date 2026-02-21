import { useState, useMemo, useCallback, useEffect, useRef } from "react";
import { BoardFilters, type ViewMode } from "./BoardFilters";
import { KanbanBoard } from "./KanbanBoard";
import { WorksTable } from "./WorksTable";
import { MoveToProgressModal } from "./MoveToProgressModal";
import { EditWorkOrderModal } from "./EditWorkOrderModal";
import { ViewCreatedWorkModal } from "./ViewCreatedWorkModal";
import { CreateWorkModal } from "./CreateWorkModal";
import { RequestMoneyModal } from "./RequestMoneyModal";
import { useAppToast } from "@/components/common/Toast";
import { updateWorkStatus, archiveCreatedWorks } from "../api/boardApi";
import { getPermissionsFromStorage } from "@/shared/common/permissionApi";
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

type PermissionItem = {
  name?: string;
  permission?: {
    isRequestMoney?: boolean;
    isCreate?: boolean;
    isUpdateStatus?: boolean;
    isUpdateChildStatus?: boolean;
    isUpdate?: boolean;
    isDelete?: boolean;
  };
};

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
  const tableSize = 20; // Fixed size for lazy loading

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

  // Board ma'lumotlarini API orqali yuklaymiz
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

  // Jadval uchun ma'lumot – board cache'dan (API alohida so'rov yuborilmaydi)
  const tableDataFromBoard = useMemo(() => {
    const combined: BoardWorkItem[] = [
      ...created,
      ...inProgress,
      ...finished,
      ...(showArchived ? archived : []),
    ];
    return combined.map(boardWorkItemToTableItem);
  }, [created, inProgress, finished, archived, showArchived]);

  // Filters'larni localStorage'да сақлаш / ўқиш
  // Key: 'board-filters'
  // Initial load - localStorage'dan filterlarni yuklash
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

  // Filters o'zgarganda localStorage'ga saqlash
  useEffect(() => {
    if (typeof window === "undefined") return;

    try {
      // Faqat bo'sh bo'lmagan filterlarni saqlash
      const hasFilters = Object.keys(filters).length > 0;
      if (hasFilters) {
        window.localStorage.setItem("board-filters", JSON.stringify(filters));
      } else {
        // Agar filterlar bo'sh bo'lsa, localStorage'dan o'chirish
        window.localStorage.removeItem("board-filters");
      }
    } catch (error) {
      console.error("Error saving board filters to localStorage:", error);
    }
  }, [filters]);

  // selectedCategoryIds'ni localStorage'da saqlash va yuklash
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

  // selectedCategoryIds o'zgarganda localStorage'ga saqlash
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!categoryFilterInitialized) return; // Avtomatik to'ldirilgunga qadar saqlamaymiz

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

  // CREATED ustunidagi kategoriya filtri uchun default holat:
  // birinchi marta kategoriyalar kelganda, agar localStorage'da saqlangan kategoriyalar bo'lmasa,
  // barcha kategoriyalar tanlab qo'yiladi.
  // Keyin foydalanuvchi o'zgartirgandan so'ng, qayta avtomatik to'ldirilmaydi.
  useEffect(() => {
    if (!categoryFilterInitialized && categories && categories.length > 0) {
      // localStorage'da saqlangan kategoriyalar bo'lsa, ularni ishlatamiz
      const stored = window.localStorage.getItem("board-selected-category-ids");
      if (stored) {
        try {
          const parsed = JSON.parse(stored) as number[];
          if (Array.isArray(parsed) && parsed.length > 0) {
            // localStorage'dan yuklangan kategoriyalar mavjud kategoriyalar ichida bo'lishi kerak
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
      // Agar localStorage'da ma'lumot bo'lmasa yoki noto'g'ri bo'lsa, barcha kategoriyalarni tanlaymiz
      setSelectedCategoryIds(categories.map((c) => c.id));
      setCategoryFilterInitialized(true);
    }
  }, [categories, categoryFilterInitialized]);

  // Permissions localStorage dan (login da bir marta saqlangan)
  useEffect(() => {
    const res = getPermissionsFromStorage();
    const list = (res?.data || []) as PermissionItem[];
    const workRequestItem = list.find((p) => p?.name === "workrequest");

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
  }, []);

  const handleFiltersChange = useCallback((nextFilters: BoardFiltersType) => {
    setFilters(nextFilters);
  }, []);

  const handleCardClick = useCallback(
    (work: BoardWorkItem) => {
      // WAREHOUSEMAN: birinchi ustun (Жараёнда) orders API dan - detail GET /works/boards/orders/{id}
      if (isWarehouseman && work.status === "CREATED") {
        setEditWork(work);
        setEditModalOpen(true);
        return;
      }
      // Oddiy user: CREATED ustunidagi kartalar uchun ViewCreatedWorkModal (requires API)
      if (work.status === "CREATED") {
        setViewCreatedWork(work);
        setViewCreatedModalOpen(true);
      } else {
        // IN_PROGRESS va FINISHED ustunlaridagi kartalar uchun EditWorkOrderModal ochiladi
        setEditWork(work);
        setEditModalOpen(true);
      }
    },
    [isWarehouseman],
  );

  // Modal ichidagi "Сақлаш" bosilganda board ma'lumotlarini yangilaymiz
  // Asosiy POST so'rov MoveToProgressModal ichida /works/boards/orders ga yuboriladi
  const handleMoveToProgress = useCallback(
    async (_data: MoveToProgressRequest) => {
      try {
        setMoveModalOpen(false);
        setSelectedWork(null);
        // Board ma'lumotlarini qayta yuklaymiz (loading ko'rsatmasdan)
        await refetch(false);
      } catch (error) {
        console.error("Error refreshing board after move to progress:", error);
        throw error;
      }
    },
    [refetch],
  );

  // Ruxsatni har doim localStorage dan o'qiymiz (state kech yangilanishi xatolik bermasin)
  const getWorkRequestPermissions = useCallback(() => {
    const res = getPermissionsFromStorage();
    const list = res?.data ?? [];
    const item = list.find((p) => p?.name === "workrequest");
    const perm = item?.permission;
    return {
      isCreate: Boolean(perm?.isCreate),
      isUpdateStatus: Boolean(perm?.isUpdateStatus),
      isUpdateChildStatus: Boolean(perm?.isUpdateChildStatus),
    };
  }, []);

  // Drag bilan status o'zgarganda kartani ustunlar orasida ko'chiramiz
  const handleStatusChange = useCallback(
    (work: BoardWorkItem, newStatus: BoardStatus, insertIndex?: number) => {
      // CREATED -> IN_PROGRESS: faqat modalni ochamiz, real POST modal ichida bo'ladi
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

      // IN_PROGRESS -> CREATED: ruxsat берилмайди (Жараёнда -> Яратилди move бўлмаслиги керак)
      if (work.status === "IN_PROGRESS" && newStatus === "CREATED") {
        return;
      }

      // CREATED ustunida reordering - faqat UI'da ko'rsatamiz, API chaqirmaymiz
      if (
        work.status === "CREATED" &&
        newStatus === "CREATED" &&
        insertIndex !== undefined
      ) {
        // Reordering within CREATED column - just update UI locally
        handleReorderApi("CREATED", work.id, insertIndex);
        return;
      }

      // Qolgan kombinatsiyalarni hook orqali backend bilan yangilaymiz
      // Permission: IN_PROGRESS <-> FINISHED. WAREHOUSEMAN: Кутилмоқда → Якунланди (PATCH COMPLETED) har doim ruxsat
      const isMoveToFinished =
        work.status === "IN_PROGRESS" && newStatus === "FINISHED";
      const isMoveToInProgress =
        work.status === "FINISHED" && newStatus === "IN_PROGRESS";
      if (isMoveToFinished || isMoveToInProgress) {
        const allowedForWarehouseman = isWarehouseman && isMoveToFinished; // WAREHOUSEMAN: faqat Кутилмоқда → Якунланди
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
    // Refresh board data after successful update
    refetch();
  }, [refetch]);

  // Handle category filter change from CREATED column header
  // Bu filter faqat \"Яратилди\" ustunini frontend'da filter qiladi,
  // backend API filterlariga ta'sir qilmaydi
  const handleCategoryFilterChange = useCallback((categoryIds: number[]) => {
    setSelectedCategoryIds(categoryIds);
  }, []);

  // Handle add new work (Plus icon click)
  const handleAddNew = useCallback(() => {
    setCreateWorkModalOpen(true);
  }, []);

  // Handle create work success
  const handleCreateWorkSuccess = useCallback(() => {
    refetch();
  }, [refetch]);

  // Handle duplicate work
  const handleDuplicate = useCallback((_work: BoardWorkItem) => {
    // TODO: Implement duplicate API call
    // toast.success('Muvaffaqiyatli', 'Иш дубликат қилинди');
  }, []);

  // FOREMAN: arxivlash yo'q; WAREHOUSEMAN: faqat Кутилмоқда (IN_PROGRESS) ustunida arxivlash yo'q
  const canArchive = useCallback(
    (work: BoardWorkItem) => {
      if (isForeman) return false;
      if (isWarehouseman && work.status === "IN_PROGRESS") return false;
      return true;
    },
    [isForeman, isWarehouseman],
  );

  // Handle archive work
  const handleArchive = useCallback(
    async (work: BoardWorkItem) => {
      try {
        // Use updateWorkStatus to archive (only for IN_PROGRESS and FINISHED)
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

  // Handle delete work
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
          // Agar boshqa ustunda allaqachon tanlov bo'lsa – yangi ustundan tanlashga ruxsat bermaymiz
          if (selectedStatus && selectedStatus !== work.status) {
            return prev;
          }

          // Hali status tanlanmagan yoki shu ustun bo'lsa:
          if (prev.includes(work.id)) return prev;
          return [...prev, work.id];
        }
        // Belgidan chiqarish
        return prev.filter((id) => id !== work.id);
      });
      if (selected) {
        // Agar hali status belgilanmagan bo'lsa, tanlangan ustunni eslab qolamiz
        if (!selectedStatus) {
          setSelectedStatus(work.status);
        }
      }
    },
    [selectedStatus],
  );

  // Handle complete selected works
  const handleCompleteSelected = useCallback(async () => {
    if (selectedWorkIds.length === 0 || selectedStatus !== "IN_PROGRESS") {
      return;
    }

    try {
      // Barcha tanlangan ishlarni COMPLETED statusiga o'zgartirish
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

  // Handle archive selected works
  const handleArchiveSelected = useCallback(async () => {
    if (selectedWorkIds.length === 0) {
      return;
    }

    try {
      // CREATED status uchun alohida API endpoint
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

      // IN_PROGRESS va FINISHED status uchun eski logika
      if (selectedStatus !== "IN_PROGRESS" && selectedStatus !== "FINISHED") {
        toast.error(
          "Хатолик",
          'Фақат "Яратилди", "Жараёнда" ва "Якунланди" ишларни архивлаш мумкин',
        );
        return;
      }

      // Barcha tanlangan ishlarni ARCHIVED statusiga o'zgartirish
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

  // Ref to avoid re-running effect when context identity changes (prevents infinite loop)
  const boardHeaderRef = useRef(boardHeader);
  boardHeaderRef.current = boardHeader;

  // Update board header context when selected work IDs change (do NOT depend on boardHeader)
  useEffect(() => {
    const header = boardHeaderRef.current;
    if (header) {
      header.setSelectedCount(selectedWorkIds.length);
      header.setSelectedStatus(selectedStatus);
      // WAREHOUSEMAN: Жараёнда (CREATED) ustunidagi tanlangan ID lar — MainLayout "Resurs so'rash" uchun
      if (selectedStatus === "CREATED" && selectedWorkIds.length > 0) {
        header.setSelectedWorkIdsForResourceRequest(selectedWorkIds);
      } else {
        header.setSelectedWorkIdsForResourceRequest([]);
      }
    }
    // Agar hech narsa tanlanmagan bo'lsa, ustunni ham tozalaymiz
    if (selectedWorkIds.length === 0 && selectedStatus !== null) {
      setSelectedStatus(null);
    }
  }, [selectedWorkIds, selectedStatus]);

  // Get selected works based on selected IDs and status
  const selectedWorks = useMemo(() => {
    if (!selectedStatus || selectedWorkIds.length === 0) return [];

    const allWorks = [
      ...(selectedStatus === "CREATED" ? created : []),
      ...(selectedStatus === "IN_PROGRESS" ? inProgress : []),
      ...(selectedStatus === "FINISHED" ? finished : []),
    ];

    return allWorks.filter((work) => selectedWorkIds.includes(work.id));
  }, [selectedWorkIds, selectedStatus, created, inProgress, finished]);

  // Handle request money
  const handleRequestMoney = useCallback(() => {
    if (selectedWorks.length === 0) {
      toast.error("Хатолик", "Ишлар танланмаган");
      return;
    }
    setRequestMoneyModalOpen(true);
  }, [selectedWorks, toast]);

  // Handle request money success
  const handleRequestMoneySuccess = useCallback(() => {
    setSelectedWorkIds([]);
    setSelectedStatus(null);
    refetch();
  }, [refetch]);

  // Agar barcha tanlangan ishlarning progressi 100 bo'lsa → pul so'rash disable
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

  // Use refs to store latest function references without causing re-renders
  const handleCompleteSelectedRef = useRef(handleCompleteSelected);
  const handleArchiveSelectedRef = useRef(handleArchiveSelected);
  const handleRequestMoneyRef = useRef(handleRequestMoney);
  const toastRef = useRef(toast);

  // Update refs when functions change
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

  // Set action handlers in context once (setActions is stable; use ref to avoid loop)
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

  // Handle refresh – board va jadval bir xil cache'dan foydalanadi, refetch() ikkalasini yangilaydi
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
            columnTitleOverrides={
              isWarehouseman
                ? { CREATED: "Жараёнда", IN_PROGRESS: "Кутилмоқда" }
                : isForeman
                  ? { FINISHED: "Кутилмоқда" }
                  : undefined
            }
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

      {/* MoveToProgressModal - CREATED ustunidagi kartalar uchun */}
      {selectedWork && (
        <MoveToProgressModal
          open={moveModalOpen}
          onOpenChange={handleModalOpenChange}
          work={selectedWork}
          onConfirm={handleMoveToProgress}
          permissions={workRequestPermissions}
        />
      )}

      {/* EditWorkOrderModal - IN_PROGRESS va FINISHED ustunlaridagi kartalar uchun */}
      {editWork && (
        <EditWorkOrderModal
          open={editModalOpen}
          onOpenChange={handleEditModalOpenChange}
          work={editWork}
          onSuccess={handleEditSuccess}
          permissions={workRequestPermissions}
          isForeman={isForeman}
          isWarehouseman={isWarehouseman}
        />
      )}

      {/* ViewCreatedWorkModal - CREATED ustunidagi kartalar uchun (faqat ko'rish) */}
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

      {/* CreateWorkModal - Янги иш яратиш */}
      <CreateWorkModal
        open={createWorkModalOpen}
        onOpenChange={setCreateWorkModalOpen}
        onSuccess={handleCreateWorkSuccess}
      />

      {/* RequestMoneyModal - Пул сўраш */}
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
