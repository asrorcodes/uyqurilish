import { memo, useCallback, useMemo } from 'react';
import { KanbanColumn } from './KanbanColumn';
import type { BoardWorkItem, BoardStatus } from '../types';
import { COLUMN_CONFIG } from '../utils/constants';

interface KanbanBoardProps {
  created: BoardWorkItem[];
  inProgress: BoardWorkItem[];
  finished: BoardWorkItem[];
  onCardClick?: (work: BoardWorkItem) => void;
  onCardMenuClick?: (work: BoardWorkItem) => void;
  onMoveToProgress?: (work: BoardWorkItem) => void;
  onStatusChange?: (work: BoardWorkItem, newStatus: BoardStatus) => void;
  onAddNew?: (status: BoardStatus) => void;
}

export const KanbanBoard = memo(({
  created,
  inProgress,
  finished,
  onCardClick,
  onCardMenuClick,
  onMoveToProgress,
  onStatusChange,
  onAddNew,
}: KanbanBoardProps) => {
  const handleCardClick = useCallback((work: BoardWorkItem) => {
    if (work.status === 'CREATED' && onMoveToProgress) {
      onMoveToProgress(work);
    } else {
      onCardClick?.(work);
    }
  }, [onMoveToProgress, onCardClick]);

  const handleDrop = useCallback((work: BoardWorkItem, newStatus: BoardStatus) => {
    if (work.status !== newStatus && onStatusChange) {
      onStatusChange(work, newStatus);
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
      {COLUMN_CONFIG.map(({ status, title }) => {
        const isCreated = status === 'CREATED';
        const works = columnData[status];
        
        return (
          <KanbanColumn
            key={status}
            status={status}
            title={title}
            works={works}
            onCardClick={isCreated ? handleCardClick : onCardClick}
            onCardMenuClick={onCardMenuClick}
            onDrop={!isCreated ? handleDrop : undefined}
            onAddNew={onAddNew ? () => onAddNew(status) : undefined}
            canDrop={!isCreated}
          />
        );
      })}
    </div>
  );
});

KanbanBoard.displayName = 'KanbanBoard';

