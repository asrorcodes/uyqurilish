import { memo, useCallback, useMemo } from 'react';
import { KanbanColumn } from './KanbanColumn';
import type { BoardWorkItem, BoardStatus } from '../types';
import { COLUMN_CONFIG } from '../utils/constants';
import type { WorkCategoryItem } from '../../work-categories/types/workCategory';

interface KanbanBoardProps {
  created: BoardWorkItem[];
  inProgress: BoardWorkItem[];
  finished: BoardWorkItem[];
  categories: WorkCategoryItem[];
  onCardClick?: (work: BoardWorkItem) => void;
  onMoveToProgress?: (work: BoardWorkItem) => void;
  onStatusChange?: (work: BoardWorkItem, newStatus: BoardStatus, insertIndex?: number) => void;
  onAddNew?: (status: BoardStatus) => void;
  selectedCategoryIds?: number[];
  onCategoryFilterChange?: (categoryIds: number[]) => void;
  onDuplicate?: (work: BoardWorkItem) => void;
  onArchive?: (work: BoardWorkItem) => void;
  onDelete?: (work: BoardWorkItem) => void;
}

export const KanbanBoard = memo(({
  created,
  inProgress,
  finished,
  categories,
  onCardClick,
  onMoveToProgress,
  onStatusChange,
  onAddNew,
  selectedCategoryIds = [],
  onCategoryFilterChange,
  onDuplicate,
  onArchive,
  onDelete,
}: KanbanBoardProps) => {
  const handleCardClick = useCallback((work: BoardWorkItem) => {
    if (work.status === 'CREATED' && onMoveToProgress) {
      onMoveToProgress(work);
    } else {
      onCardClick?.(work);
    }
  }, [onMoveToProgress, onCardClick]);

  const handleDrop = useCallback((work: BoardWorkItem, newStatus: BoardStatus, insertIndex?: number) => {
    if (onStatusChange) {
      onStatusChange(work, newStatus, insertIndex);
    }
  }, [onStatusChange]);

  // Memoize column data mapping
  const columnData = useMemo(() => ({
    CREATED: created,
    IN_PROGRESS: inProgress,
    FINISHED: finished,
  }), [created, inProgress, finished]);

  return (
    <div className="flex gap-4 h-full overflow-x-auto pb-4">
      {COLUMN_CONFIG.map(({ status, title, color }) => {
        const isCreated = status === 'CREATED';
        const works = columnData[status];
        
        return (
          <KanbanColumn
            key={status}
            color={color}
            status={status}
            title={title}
            works={works}
            categories={categories}
            onCardClick={isCreated ? handleCardClick : onCardClick}
            onDrop={handleDrop} // All columns can accept drops (including reordering within same column)
            onAddNew={onAddNew ? () => onAddNew(status) : undefined}
            canDrop={true} // All columns can accept drops for reordering
            selectedCategoryIds={isCreated ? selectedCategoryIds : undefined}
            onCategoryFilterChange={isCreated ? onCategoryFilterChange : undefined}
            onDuplicate={onDuplicate}
            onArchive={onArchive}
            onDelete={onDelete}
          />
        );
      })}
    </div>
  );
});

KanbanBoard.displayName = 'KanbanBoard';

