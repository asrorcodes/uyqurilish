import { memo, useCallback, useRef } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { KanbanCard } from './KanbanCard';
import type { BoardWorkItem, BoardStatus } from '../types';

interface KanbanColumnProps {
  status: BoardStatus;
  title: string;
  works: BoardWorkItem[];
  onCardClick?: (work: BoardWorkItem) => void;
  onCardMenuClick?: (work: BoardWorkItem) => void;
  onAddNew?: () => void;
  onDrop?: (work: BoardWorkItem, newStatus: BoardStatus) => void;
  canDrop?: boolean;
}

export const KanbanColumn = memo(({
  status,
  title,
  works,
  onCardClick,
  onCardMenuClick,
  onAddNew,
  onDrop,
  canDrop = false,
}: KanbanColumnProps) => {
  const containerRef = useRef<HTMLDivElement>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    if (canDrop) {
      e.preventDefault();
      e.currentTarget.classList.add('bg-gray-50');
    }
  }, [canDrop]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.currentTarget.classList.remove('bg-gray-50');
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.currentTarget.classList.remove('bg-gray-50');
    
    if (canDrop && onDrop) {
      const workId = e.dataTransfer.getData('workId');
      const work = works.find((w) => w.id === Number(workId));
      if (work) {
        onDrop(work, status);
      }
    }
  }, [canDrop, onDrop, works, status]);

  const handleDragStart = useCallback((e: React.DragEvent, work: BoardWorkItem) => {
    if (canDrop && status !== 'CREATED') {
      e.dataTransfer.setData('workId', String(work.id));
      e.dataTransfer.effectAllowed = 'move';
    }
  }, [canDrop, status]);

  return (
    <div className="flex-1 min-w-[320px] flex flex-col">
      {/* Column header */}
      <div className="flex items-center justify-between mb-3 px-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[13px] font-semibold text-gray-700 tracking-wide uppercase">
            {title}
          </h2>
          <span className="inline-flex items-center justify-center rounded-full bg-gray-200 text-gray-700 text-xs font-semibold min-w-[24px] h-6">
            {works.length}
          </span>
        </div>
      </div>

      {/* Cards container (drop zone) */}
      <div
        ref={containerRef}
        className="flex-1 rounded-2xl bg-gray-50 border border-dashed border-gray-200 px-2.5 py-3 space-y-2 overflow-y-auto transition-colors"
        onDragOver={canDrop ? handleDragOver : undefined}
        onDragLeave={canDrop ? handleDragLeave : undefined}
        onDrop={canDrop ? handleDrop : undefined}
      >
        {works.map((work) => (
          <div
            key={work.id}
            draggable={canDrop && status !== 'CREATED'}
            onDragStart={(e) => handleDragStart(e, work)}
          >
            <KanbanCard
              work={work}
              onCardClick={onCardClick}
              onMenuClick={onCardMenuClick}
            />
          </div>
        ))}
      </div>

      {/* Add new button */}
      {onAddNew && (
        <Button
          variant="ghost"
          className="w-full mt-3 justify-start px-2 text-gray-500 hover:text-gray-900 hover:bg-transparent text-sm font-medium"
          onClick={onAddNew}
        >
          <Plus className="size-4 mr-2" />
          Янги қўшиш
        </Button>
      )}
    </div>
  );
});

KanbanColumn.displayName = 'KanbanColumn';

