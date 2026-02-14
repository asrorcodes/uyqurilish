import { memo, useCallback } from 'react';
import { Loader2, Archive } from 'lucide-react';
import { MoneyKanbanCard } from './MoneyKanbanCard';
import type { MoneyRequisitionItem, MoneyRequisitionStatus } from '../types';

interface MoneyKanbanColumnProps {
  status: MoneyRequisitionStatus;
  title: string;
  items: MoneyRequisitionItem[];
  isLoading?: boolean;
  color?: string;
  onCardClick?: (item: MoneyRequisitionItem) => void;
  onArchive?: (item: MoneyRequisitionItem) => void;
  onDrop?: (item: MoneyRequisitionItem, newStatus: MoneyRequisitionStatus) => void;
  onDragStart?: (e: React.DragEvent, item: MoneyRequisitionItem) => void;
  showArchived?: boolean;
  onShowArchivedChange?: (show: boolean) => void;
}

export const MoneyKanbanColumn = memo(function MoneyKanbanColumn({
  status,
  title,
  items,
  isLoading,
  color = 'bg-gray-50',
  onCardClick,
  onArchive,
  onDrop,
  onDragStart,
  showArchived = false,
  onShowArchivedChange,
}: MoneyKanbanColumnProps) {
  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
  }, []);

  const handleDrop = useCallback(
    (e: React.DragEvent) => {
      e.preventDefault();
      if (!onDrop) return;
      try {
        const raw = e.dataTransfer.getData('application/json');
        if (!raw) return;
        const item = JSON.parse(raw) as MoneyRequisitionItem;
        if (item.status === status) return;
        onDrop(item, status);
      } catch {
        // ignore
      }
    },
    [onDrop, status]
  );

  return (
    <div
      className={`flex-1 min-w-[300px] flex flex-col rounded-xl ${color} border border-gray-200/60`}
      onDragOver={handleDragOver}
      onDrop={handleDrop}
    >
      <div className="px-4 py-1 border-b border-gray-200/60">
        <div className="flex items-center gap-2 flex-wrap">
          <h2 className="text-sm font-bold text-gray-800">{title}</h2>
          <span className="inline-flex items-center justify-center rounded-full bg-white/80 text-gray-700 text-xs font-semibold min-w-[24px]  shadow-sm">
            {items.length}
          </span>
          {isLoading && (
            <Loader2 className="h-4 w-4 animate-spin text-[#635bff]" />
          )}
          {status === 'ACCEPTED' && onShowArchivedChange && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onShowArchivedChange(!showArchived);
              }}
              className={`flex items-center gap-1.5 px-2.5  rounded-md transition-colors text-xs font-medium ${
                showArchived
                  ? 'bg-[#635bff] text-white hover:bg-[#5548d9] shadow-sm'
                  : 'bg-white/80 text-gray-700 hover:bg-gray-100 border border-gray-300'
              }`}
              title={showArchived ? 'Архивни беритиш' : 'Архивни кўриш'}
            >
              <Archive className="h-3 w-3" />
              <span className="whitespace-nowrap">
                {showArchived ? 'Архивни беритиш' : 'Архивни кўриш'}
              </span>
            </button>
          )}
        </div>
      </div>
      <div className="flex-1 overflow-y-auto p-1 space-y-[2px] min-h-[200px]">
        {isLoading && items.length === 0 ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-8 w-8 animate-spin text-[#635bff]" />
          </div>
        ) : (
          items.map((item) => (
            <MoneyKanbanCard
              key={item.id}
              item={item}
              onCardClick={onCardClick}
              onArchive={onArchive}
              onDragStart={onDragStart}
            />
          ))
        )}
      </div>
    </div>
  );
});
