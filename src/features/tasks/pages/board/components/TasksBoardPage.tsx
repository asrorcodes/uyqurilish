import { useState, useMemo, useCallback, useEffect } from 'react';
import { BoardFilters } from './BoardFilters';
import { KanbanBoard } from './KanbanBoard';
import { MoveToProgressModal } from './MoveToProgressModal';
import { EditWorkOrderModal } from './EditWorkOrderModal';
import { ViewCreatedWorkModal } from './ViewCreatedWorkModal';
import { CreateWorkModal } from './CreateWorkModal';
import { useAppToast } from '@/components/common/Toast';
import { updateWorkStatus } from '../api/boardApi';
import { permissions } from '@/shared/common/permissionApi';
import type {
  BoardFilters as BoardFiltersType,
  BoardWorkItem,
  MoveToProgressRequest,
  BoardStatus,
} from '../types';
import { useBoardData } from '../hooks/useBoardData';
import { Loader2 } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

const TasksBoardPage = () => {
  const toast = useAppToast();
  const [filters, setFilters] = useState<BoardFiltersType>({});
  const [selectedWork, setSelectedWork] = useState<BoardWorkItem | null>(null);
  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editWork, setEditWork] = useState<BoardWorkItem | null>(null);
  const [viewCreatedModalOpen, setViewCreatedModalOpen] = useState(false);
  const [viewCreatedWork, setViewCreatedWork] = useState<BoardWorkItem | null>(
    null
  );
  const [createWorkModalOpen, setCreateWorkModalOpen] = useState(false);
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);
  const [categoryFilterInitialized, setCategoryFilterInitialized] =
    useState(false);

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
    categories,
    loading,
    createdLoading,
    inProgressLoading,
    finishedLoading,
    error,
    handleStatusChange: handleStatusChangeApi,
    handleReorder: handleReorderApi,
    refetch,
  } = useBoardData(filters);

  // Filters'larni localStorage'да сақлаш / ўқиш
  // Key: 'board-filters'
  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      const stored = window.localStorage.getItem('board-filters');
      if (stored) {
        const parsed = JSON.parse(stored) as BoardFiltersType;
        setFilters(parsed);
      }
    } catch (error) {
      console.error('Error reading board filters from localStorage:', error);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    try {
      window.localStorage.setItem('board-filters', JSON.stringify(filters));
    } catch (error) {
      console.error('Error saving board filters to localStorage:', error);
    }
  }, [filters]);

  // CREATED ustunidagi kategoriya filtri uchun default holat:
  // birinchi marta kategoriyalar kelganda, barcha kategoriyalar tanlab qo'yiladi.
  // Keyin foydalanuvchi o'zgartirgandan so'ng, qayta avtomatik to'ldirilmaydi.
  useEffect(() => {
    if (!categoryFilterInitialized && categories && categories.length > 0) {
      setSelectedCategoryIds(categories.map((c) => c.id));
      setCategoryFilterInitialized(true);
    }
  }, [categories, categoryFilterInitialized]);


  // Fetch permissions for workrequest
  useEffect(() => {
    const fetchPermissions = async () => {
      try {
        const res = await permissions();
        const list = res?.data || [];
        const workRequestItem = list.find(
          (p: any) => p?.name === 'workrequest'
        );

        if (workRequestItem?.permission) {
          setWorkRequestPermissions({
            isRequestMoney: Boolean(workRequestItem.permission.isRequestMoney),
            isCreate: Boolean(workRequestItem.permission.isCreate),
            isUpdateStatus: Boolean(workRequestItem.permission.isUpdateStatus),
            isUpdateChildStatus: Boolean(workRequestItem.permission.isUpdateChildStatus),
            isUpdate: Boolean(workRequestItem.permission.isUpdate),
            isDelete: Boolean(workRequestItem.permission.isDelete),
          });
        } else {
          // Agar permission yo'q bo'lsa, barcha false
          setWorkRequestPermissions({
            isRequestMoney: false,
            isCreate: false,
            isUpdateStatus: false,
            isUpdateChildStatus: false,
            isUpdate: false,
            isDelete: false,
          });
        }
      } catch (error) {
        console.error('Error loading permissions:', error);
        // Xatolik bo'lsa, barcha false
        setWorkRequestPermissions({
          isRequestMoney: false,
          isCreate: false,
          isUpdateStatus: false,
          isUpdateChildStatus: false,
          isUpdate: false,
          isDelete: false,
        });
      }
    };

    fetchPermissions();
  }, []);

  const hasActiveFilters = useMemo(
    () =>
      !!(
      filters.search ||
      filters.buildingIds ||
      filters.buildingSectionIds ||
      filters.workCategoryIds ||
      filters.startDate ||
      filters.endDate
      ),
    [filters]
    );

  const handleClearFilters = useCallback(() => {
    setFilters({});
  }, []);

  const handleFiltersChange = useCallback(
    (nextFilters: BoardFiltersType) => {
      setFilters(nextFilters);
    },
    []
  );

  const handleCardClick = useCallback((work: BoardWorkItem) => {
    // CREATED ustunidagi kartalar uchun ViewCreatedWorkModal ochiladi (faqat ko'rish)
    if (work.status === 'CREATED') {
      setViewCreatedWork(work);
      setViewCreatedModalOpen(true);
    } else {
      // IN_PROGRESS va FINISHED ustunlaridagi kartalar uchun EditWorkOrderModal ochiladi
      setEditWork(work);
      setEditModalOpen(true);
    }
  }, []);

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
        console.error('Error refreshing board after move to progress:', error);
        throw error;
      }
    },
    [refetch]
  );

  // Drag bilan status o'zgarganda kartani ustunlar orasida ko'chiramiz
  const handleStatusChange = useCallback(
    (work: BoardWorkItem, newStatus: BoardStatus, insertIndex?: number) => {
      // CREATED -> IN_PROGRESS: faqat modalni ochamiz, real POST modal ichida bo'ladi
      if (work.status === 'CREATED' && newStatus === 'IN_PROGRESS') {
        // Permission tekshiruvi: isCreate va isUpdateStatus true bo'lishi kerak
        if (
          !workRequestPermissions ||
          !workRequestPermissions.isCreate ||
          !workRequestPermissions.isUpdateStatus
        ) {
          toast.error(
            'Xatolik',
            "Яратилди -> Жараёнда o'tkazish uchun ruxsat yo'q"
          );
          return;
        }
        setSelectedWork({ ...work, status: 'IN_PROGRESS' });
        setMoveModalOpen(true);
        return;
      }

      // IN_PROGRESS -> CREATED: ruxsat берилмайди (Жараёнда -> Яратилди move бўлмаслиги керак)
      if (work.status === 'IN_PROGRESS' && newStatus === 'CREATED') {
        return;
      }

      // CREATED ustunida reordering - faqat UI'da ko'rsatamiz, API chaqirmaymiz
      if (
        work.status === 'CREATED' &&
        newStatus === 'CREATED' &&
        insertIndex !== undefined
      ) {
        // Reordering within CREATED column - just update UI locally
        handleReorderApi('CREATED', work.id, insertIndex);
        return;
      }

      // Qolgan kombinatsiyalarni hook orqali backend bilan yangilaymiz
      // Permission tekshiruvi: IN_PROGRESS <-> FINISHED uchun isUpdateChildStatus true bo'lishi kerak
      if (
        (work.status === 'IN_PROGRESS' && newStatus === 'FINISHED') ||
        (work.status === 'FINISHED' && newStatus === 'IN_PROGRESS')
      ) {
        if (
          !workRequestPermissions ||
          !workRequestPermissions.isUpdateChildStatus
      ) {
        toast.error(
          'Xatolik',
            "Жараёнда <-> Якунланди o'zgartirishlar uchun ruxsat yo'q"
        );
        return;
        }
      }
      handleStatusChangeApi(work, newStatus, insertIndex);
    },
    [handleStatusChangeApi, workRequestPermissions, toast]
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

  // Handle archive work
  const handleArchive = useCallback(
    async (work: BoardWorkItem) => {
      try {
        // Use updateWorkStatus to archive (only for IN_PROGRESS and FINISHED)
        if (work.status === 'IN_PROGRESS' || work.status === 'FINISHED') {
          await updateWorkStatus(work.id, 'ARCHIVED');
          toast.success('Muvaffaqiyatli', 'Иш архивланди');
          await refetch();
        } else {
          toast.error(
            'Xatolik',
            'Фақат "Жараёнда" ва "Якунланди" ишларни архивлаш мумкин'
          );
        }
      } catch (error: any) {
        console.error('Error archiving work:', error);
        toast.error(
          'Xatolik',
          error?.response?.data?.message || 'Архивлашда хатолик'
        );
      }
    },
    [refetch, toast]
  );

  // Handle delete work
  const handleDelete = useCallback(
    async (_work: BoardWorkItem) => {
      // TODO: Implement delete API call
      toast.error('Xatolik', 'Ўчириш функционали хали амалга оширилмаган');
    },
    [toast]
  );

  return (
    <div className="h-full flex flex-col bg-slate-50">
      {/* Filters – sticky navbar */}
      <div className="sticky top-0 z-20 bg-slate-50">
        <BoardFilters
          filters={filters}
          onFiltersChange={handleFiltersChange}
          onClearFilters={handleClearFilters}
          hasActiveFilters={hasActiveFilters}
        />
      </div>

      {/* Kanban board yoki loader */}
      <div className="flex-1 overflow-hidden px-4 pb-4 pt-3 relative">
        {loading ? (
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
                Xatolik yuz berdi
              </div>
              <div className="text-sm text-gray-600">{error}</div>
              <button
                onClick={() => refetch()}
                className="px-4 py-2 bg-[#635bff] text-white rounded-lg hover:bg-[#5548d9] transition-colors text-sm font-medium"
              >
                Qayta yuklash
              </button>
            </div>
          </div>
        ) : (
        <KanbanBoard
          categories={categories}
          created={created}
          inProgress={inProgress}
          finished={finished}
          createdLoading={createdLoading}
          inProgressLoading={inProgressLoading}
          finishedLoading={finishedLoading}
          onCardClick={handleCardClick}
          onStatusChange={handleStatusChange}
          selectedCategoryIds={selectedCategoryIds}
          onCategoryFilterChange={handleCategoryFilterChange}
          onDuplicate={handleDuplicate}
          onArchive={handleArchive}
          onDelete={handleDelete}
          onAddNew={handleAddNew}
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
    </div>
  );
};

export default TasksBoardPage;
