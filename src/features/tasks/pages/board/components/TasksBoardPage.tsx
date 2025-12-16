import { useState, useMemo, useCallback, useEffect } from 'react';
import { BoardFilters } from './BoardFilters';
import { KanbanBoard } from './KanbanBoard';
import { MoveToProgressModal } from './MoveToProgressModal';
import { EditWorkOrderModal } from './EditWorkOrderModal';
import { ViewCreatedWorkModal } from './ViewCreatedWorkModal';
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
  const [selectedCategoryIds, setSelectedCategoryIds] = useState<number[]>([]);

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

  // Debug: filters o'zgarishini kuzatish
  useEffect(() => {
    console.log('[TasksBoardPage] filters changed:', filters);
  }, [filters]);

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

  // Debug: BoardFilters dan kelayotgan onFiltersChange ni log qilish
  const handleFiltersChange = useCallback(
    (nextFilters: BoardFiltersType) => {
      console.log('[TasksBoardPage] onFiltersChange called:', {
        prevFilters: filters,
        nextFilters,
      });
      setFilters(nextFilters);
    },
    [filters]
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

  // Handle category filter change from column header
  const handleCategoryFilterChange = useCallback((categoryIds: number[]) => {
    setSelectedCategoryIds(categoryIds);
    // Update filters with first selected category (or null if empty)
    // API supports single categoryId, so we use the first one
    setFilters((prev) => ({
      ...prev,
      workCategoryIds: categoryIds.map((c) => c.toString()) || null,
    }));
  }, []);

  // Handle duplicate work
  const handleDuplicate = useCallback((work: BoardWorkItem) => {
    // TODO: Implement duplicate API call
    console.log('Duplicate work:', work);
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
    async (work: BoardWorkItem) => {
      // TODO: Implement delete API call
      console.log('Delete work:', work);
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
      <div className="flex-1 overflow-hidden px-4 pb-4 pt-3">
        {loading ? (
          <div className="h-full flex items-center justify-center gap-3 text-sm text-gray-600">
            <Loader2 className="h-6 w-6 animate-spin text-[#635bff]" />
            <span>Маълумот юкланмоқда...</span>
          </div>
        ) : error ? (
          <div className="h-full flex items-center justify-center text-sm text-red-600">
            {error}
          </div>
        ) : (
        <KanbanBoard
          categories={categories}
          created={created}
          inProgress={inProgress}
          finished={finished}
          onCardClick={handleCardClick}
          onStatusChange={handleStatusChange}
          selectedCategoryIds={selectedCategoryIds}
          onCategoryFilterChange={handleCategoryFilterChange}
          onDuplicate={handleDuplicate}
          onArchive={handleArchive}
          onDelete={handleDelete}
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
    </div>
  );
};

export default TasksBoardPage;
