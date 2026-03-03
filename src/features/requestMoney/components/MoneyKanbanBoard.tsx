import { memo, useCallback, useMemo } from 'react';
import { MoneyKanbanColumn } from './MoneyKanbanColumn';
import type { MoneyRequisitionItem, MoneyRequisitionStatus } from '../types';

/**
 * MoneyKanbanBoard – пул сўровлари учун оддий канбан борд.
 *
 * Ўзи маълумот юкламайди, фақат:
 * - колонкаларни конфигуратсия қилади (PENDING / ACCEPTED / ARCHIVED);
 * - ҳар бир колонкага тегишли item'ларни ва event handler'ларни узатади.
 */

const COLUMNS: { status: MoneyRequisitionStatus; title: string; color: string }[] = [
  { status: 'PENDING', title: 'Кутилмоқда', color: 'bg-[#FFFBE6]' },
  { status: 'ACCEPTED', title: 'Тасдиқланди', color: 'bg-[#F0FFF4]' },
  { status: 'ARCHIVED', title: 'Архивланди', color: 'bg-[#F8F9FA]' },
];

interface MoneyKanbanBoardProps {
  pending: MoneyRequisitionItem[];
  accepted: MoneyRequisitionItem[];
  archived: MoneyRequisitionItem[];
  pendingLoading?: boolean;
  acceptedLoading?: boolean;
  archivedLoading?: boolean;
  onCardClick?: (item: MoneyRequisitionItem) => void;
  onStatusChange?: (item: MoneyRequisitionItem, newStatus: MoneyRequisitionStatus) => void;
  onArchive?: (item: MoneyRequisitionItem) => void;
  showArchived?: boolean;
  onShowArchivedChange?: (show: boolean) => void;
}

export const MoneyKanbanBoard = memo(function MoneyKanbanBoard({
  pending,
  accepted,
  archived,
  pendingLoading,
  acceptedLoading,
  archivedLoading,
  onCardClick,
  onStatusChange,
  onArchive,
  showArchived = false,
  onShowArchivedChange,
}: MoneyKanbanBoardProps) {
  // Ҳозирча faqat drag event'ни ушлаб туриш; керак бўлса visual feedback қўшиш мумкин
  const handleDragStart = useCallback((_e: React.DragEvent, _item: MoneyRequisitionItem) => {
    // Optional: visual feedback
  }, []);

  // Архив устуни фақат `showArchived=true` бўлганда кўринади
  const visibleColumns = useMemo(() => {
    if (showArchived) return COLUMNS;
    return COLUMNS.filter((col) => col.status !== 'ARCHIVED');
  }, [showArchived]);

  const data = {
    PENDING: pending,
    ACCEPTED: accepted,
    ARCHIVED: archived,
  };
  const loading = {
    PENDING: pendingLoading,
    ACCEPTED: acceptedLoading,
    ARCHIVED: archivedLoading,
  };

  return (
    <div className="flex gap-4 h-full overflow-x-auto pb-4">
      {visibleColumns.map(({ status, title, color }) => (
        <MoneyKanbanColumn
          key={status}
          status={status}
          title={title}
          items={data[status]}
          isLoading={loading[status]}
          color={color}
          onCardClick={onCardClick}
          onArchive={onArchive}
          onDrop={onStatusChange}
          onDragStart={handleDragStart}
          showArchived={showArchived}
          onShowArchivedChange={status === 'ACCEPTED' ? onShowArchivedChange : undefined}
        />
      ))}
    </div>
  );
});
