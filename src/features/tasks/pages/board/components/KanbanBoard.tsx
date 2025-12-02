import { KanbanColumn } from './KanbanColumn';
import type { BoardWorkItem, BoardStatus } from '../types';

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

export const KanbanBoard = ({
  created,
  inProgress,
  finished,
  onCardClick,
  onCardMenuClick,
  onMoveToProgress,
  onStatusChange,
  onAddNew,
}: KanbanBoardProps) => {
  const handleCardClick = (work: BoardWorkItem) => {
    if (work.status === 'CREATED' && onMoveToProgress) {
      onMoveToProgress(work);
    } else {
      onCardClick?.(work);
    }
  };

  const handleDrop = (work: BoardWorkItem, newStatus: BoardStatus) => {
    if (work.status !== newStatus && onStatusChange) {
      onStatusChange(work, newStatus);
    }
  };

  return (
    <div className="flex gap-4 h-full overflow-x-auto pb-4">
      {/* CREATED Column */}
      <KanbanColumn
        status="CREATED"
        title="Яратилди"
        works={created}
        onCardClick={handleCardClick}
        onCardMenuClick={onCardMenuClick}
        onAddNew={onAddNew ? () => onAddNew('CREATED') : undefined}
        canDrop={false}
      />

      {/* IN_PROGRESS Column */}
      <KanbanColumn
        status="IN_PROGRESS"
        title="Жараёнда"
        works={inProgress}
        onCardClick={onCardClick}
        onCardMenuClick={onCardMenuClick}
        onDrop={handleDrop}
        onAddNew={onAddNew ? () => onAddNew('IN_PROGRESS') : undefined}
        canDrop={true}
      />

      {/* FINISHED Column */}
      <KanbanColumn
        status="FINISHED"
        title="Якунланди"
        works={finished}
        onCardClick={onCardClick}
        onCardMenuClick={onCardMenuClick}
        onDrop={handleDrop}
        onAddNew={onAddNew ? () => onAddNew('FINISHED') : undefined}
        canDrop={true}
      />
    </div>
  );
};

