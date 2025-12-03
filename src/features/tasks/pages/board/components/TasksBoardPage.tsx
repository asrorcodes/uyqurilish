import { useState, useMemo, useCallback } from 'react';
import { BoardFilters } from './BoardFilters';
import { KanbanBoard } from './KanbanBoard';
import { MoveToProgressModal } from './MoveToProgressModal';
import { moveToProgress } from '../api/boardApi';
import type {
  BoardFilters as BoardFiltersType,
  BoardWorkItem,
  MoveToProgressRequest,
} from '../types';
import {
  MOCK_CREATED,
  MOCK_IN_PROGRESS,
  MOCK_FINISHED,
} from '../utils/constants';

const TasksBoardPage = () => {
  const [filters, setFilters] = useState<BoardFiltersType>({});
  const [selectedWork, setSelectedWork] = useState<BoardWorkItem | null>(null);
  const [moveModalOpen, setMoveModalOpen] = useState(false);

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
    // Har qanday ustundagi karta uchun MoveToProgressModal ochiladi
    setSelectedWork(work);
    setMoveModalOpen(true);
  }, []);

  const handleMoveToProgress = useCallback(async (data: MoveToProgressRequest) => {
    try {
      await moveToProgress(data);
      // TODO: Refresh board data
      setMoveModalOpen(false);
      setSelectedWork(null);
    } catch (error) {
      console.error('Error moving to progress:', error);
      throw error;
    }
  }, []);

  const handleModalOpenChange = useCallback((open: boolean) => {
    setMoveModalOpen(open);
    if (!open) {
      setSelectedWork(null);
    }
  }, []);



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
          created={MOCK_CREATED}
          inProgress={MOCK_IN_PROGRESS}
          finished={MOCK_FINISHED}
          onCardClick={handleCardClick}
          onCardMenuClick={() => {}}
        />
      </div>

      {/* MoveToProgressModal - har bir kartaga bosilganda ochiladi */}
      {selectedWork && (
        <MoveToProgressModal
          open={moveModalOpen}
          onOpenChange={handleModalOpenChange}
          work={selectedWork}
          onConfirm={handleMoveToProgress}
        />
      )}
    </div>
  );
};

export default TasksBoardPage;

