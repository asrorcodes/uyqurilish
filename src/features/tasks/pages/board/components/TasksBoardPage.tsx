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
    isConfirm: boolean;
  } | null>(null);

  // Board ma'lumotlarini API orqali yuklaymiz
  const {
    created,
    inProgress,
    finished,
    categories,
    handleStatusChange: handleStatusChangeApi,
    handleReorder: handleReorderApi,
    refetch,
  } = useBoardData(filters);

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
            isConfirm: Boolean(workRequestItem.permission.isConfirm),
          });
        } else {
          // Agar permission yo'q bo'lsa, barcha false
          setWorkRequestPermissions({
            isRequestMoney: false,
            isCreate: false,
            isConfirm: false,
          });
        }
      } catch (error) {
        console.error('Error loading permissions:', error);
        // Xatolik bo'lsa, barcha false
        setWorkRequestPermissions({
          isRequestMoney: false,
          isCreate: false,
          isConfirm: false,
        });
      }
    };

    fetchPermissions();
  }, []);

  const hasActiveFilters = useMemo(() => {
    return !!(
      filters.search ||
      filters.buildingIds ||
      filters.buildingSectionIds ||
      filters.workCategoryIds ||
      filters.startDate ||
      filters.endDate
    );
  }, [filters]);

  const handleClearFilters = useCallback(() => {
    setFilters({});
  }, []);

  const handleCardClick = useCallback((work: BoardWorkItem) => {
    // CREATED ustunidagi kartalar uchun ViewCreatedWorkModal ochiladi (faqat ko'rish)
    if (work.status === 'CREATED') {
      console.log('if', work);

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
        // Permission tekshiruvi: agar barcha permission'lar true bo'lmasa, bloklash
        if (
          !workRequestPermissions ||
          !workRequestPermissions.isRequestMoney ||
          !workRequestPermissions.isCreate ||
          !workRequestPermissions.isConfirm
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
      // Permission tekshiruvi: IN_PROGRESS va FINISHED ustunlarida o'zgartirishlar uchun
      if (
        (work.status === 'IN_PROGRESS' || work.status === 'FINISHED') &&
        (!workRequestPermissions ||
          !workRequestPermissions.isRequestMoney ||
          !workRequestPermissions.isCreate ||
          !workRequestPermissions.isConfirm)
      ) {
        toast.error(
          'Xatolik',
          "Жараёнда va Якунланди ustunlarida o'zgartirishlar uchun ruxsat yo'q"
        );
        return;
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
      workCategoryId: categoryIds.length > 0 ? categoryIds[0] : null,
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
      {/* Filters */}
      <BoardFilters
        filters={filters}
        onFiltersChange={setFilters}
        onClearFilters={handleClearFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {/* Oddiy, API-siz Kanban UI (static ma'lumotлар bilan) */}
      <div className="flex-1 overflow-hidden px-4 pb-4 pt-3">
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
