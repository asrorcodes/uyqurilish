import { useState, useMemo, useCallback } from 'react';
import { BoardFilters } from './BoardFilters';
import { KanbanBoard } from './KanbanBoard';
import { MoveToProgressModal } from './MoveToProgressModal';
import { EditWorkOrderModal } from './EditWorkOrderModal';
import type {
  BoardFilters as BoardFiltersType,
  BoardWorkItem,
  MoveToProgressRequest,
  BoardStatus,
} from '../types';
import { useBoardData } from '../hooks/useBoardData';

const TasksBoardPage = () => {
  const [filters, setFilters] = useState<BoardFiltersType>({});
  const [selectedWork, setSelectedWork] = useState<BoardWorkItem | null>(null);
  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editWork, setEditWork] = useState<BoardWorkItem | null>(null);

  // Board ma'lumotlarini API orqali yuklaymiz
  const {
    created,
    inProgress,
    finished,
    handleStatusChange: handleStatusChangeApi,
    handleReorder: handleReorderApi,
    refetch,
  } = useBoardData(filters);

  const hasActiveFilters = useMemo(() => {
    return !!(
      filters.search ||
      filters.buildingId ||
      filters.buildingSectionId ||
      filters.workCategoryId ||
      filters.startDate ||
      filters.endDate
    );
  }, [filters]);

  const handleClearFilters = useCallback(() => {
    setFilters({});
  }, []);

  const handleCardClick = useCallback((work: BoardWorkItem) => {
    // CREATED ustunidagi kartalar uchun MoveToProgressModal ochiladi
    if (work.status === 'CREATED') {
      setSelectedWork(work);
      setMoveModalOpen(true);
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
        setSelectedWork({ ...work, status: 'IN_PROGRESS' });
        setMoveModalOpen(true);
        return;
      }

      // IN_PROGRESS -> CREATED: ruxsat берилмайди (Жараёнда -> Яратилди move бўлмаслиги керак)
      if (work.status === 'IN_PROGRESS' && newStatus === 'CREATED') {
        return;
      }

      // CREATED ustunida reordering - faqat UI'da ko'rsatamiz, API chaqirmaymiz
      if (work.status === 'CREATED' && newStatus === 'CREATED' && insertIndex !== undefined) {
        // Reordering within CREATED column - just update UI locally
        handleReorderApi('CREATED', work.id, insertIndex);
        return;
      }

      // Qolgan kombinatsiyalarni hook orqali backend bilan yangilaymiz
      handleStatusChangeApi(work, newStatus, insertIndex);
    },
    [handleStatusChangeApi]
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
          created={created}
          inProgress={inProgress}
          finished={finished}
          onCardClick={handleCardClick}
          onCardMenuClick={() => {}}
          onStatusChange={handleStatusChange}
        />
      </div>

      {/* MoveToProgressModal - CREATED ustunidagi kartalar uchun */}
      {selectedWork && (
        <MoveToProgressModal
          open={moveModalOpen}
          onOpenChange={handleModalOpenChange}
          work={selectedWork}
          onConfirm={handleMoveToProgress}
        />
      )}

      {/* EditWorkOrderModal - IN_PROGRESS va FINISHED ustunlaridagi kartalar uchun */}
      {editWork && (
        <EditWorkOrderModal
          open={editModalOpen}
          onOpenChange={handleEditModalOpenChange}
          work={editWork}
          onSuccess={handleEditSuccess}
        />
      )}
    </div>
  );
};

export default TasksBoardPage;

