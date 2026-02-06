import { memo, useMemo, useCallback } from 'react';
import { ChevronRight, ChevronDown, Archive } from 'lucide-react';
import type {
  ResourceRequisitionWithUI,
  ColumnStatus,
  ResourceRequisitionItem,
} from '../types';
import { RequisitionColumns } from './RequisitionColumns';
import { utils } from '../utils';

interface RequisitionCardProps {
  requisition: ResourceRequisitionWithUI;
  onToggle: (id: number) => void;
  onLoadItems: (id: number) => void;
  onMoveToPending: (
    requisitionId: number,
    item: ResourceRequisitionItem
  ) => void;
  onMoveToDone: (
    requisitionId: number,
    item: ResourceRequisitionItem,
    targetStatus: ColumnStatus
  ) => void;
  onAcceptPending?: (
    requisitionId: number,
    item: ResourceRequisitionItem
  ) => void;
  onRejectPending?: (
    requisitionId: number,
    item: ResourceRequisitionItem
  ) => void;
  onEditInProgress?: (
    requisitionId: number,
    item: ResourceRequisitionItem
  ) => void;
  onArchive?: (requisitionId: number) => void;
  canMoveToPending?: boolean;
  draggedItem: {
    item: ResourceRequisitionItem;
    requisitionId: number;
    fromStatus: ColumnStatus;
  } | null;
  dragOverColumn: ColumnStatus | null;
  onDragItemChange: (
    item: {
      item: ResourceRequisitionItem;
      requisitionId: number;
      fromStatus: ColumnStatus;
    } | null
  ) => void;
  onDragOverColumnChange: (column: ColumnStatus | null) => void;
  handleImageClick?: (imageUrl: string) => void;
}

export const RequisitionCard = memo(function RequisitionCard({
  requisition,
  onToggle,
  onLoadItems,
  onMoveToPending,
  onMoveToDone,
  onAcceptPending,
  onRejectPending,
  onEditInProgress,
  onArchive,
  canMoveToPending = true,
  draggedItem,
  dragOverColumn,
  onDragItemChange,
  onDragOverColumnChange,
  handleImageClick,
}: RequisitionCardProps) {
  const title = useMemo(
    () =>
      requisition.comment && requisition.comment.trim()
        ? requisition.comment
        : `Сўров #${requisition.id}`,
    [requisition.comment, requisition.id]
  );

  const subtitle = useMemo(
    () => `${requisition.date ?? ''} • ${requisition.count} та сўров`,
    [requisition.date, requisition.count]
  );

  const statusBadgeClass = useMemo(
    () => utils.getStatusBadgeClass(requisition.status),
    [requisition.status]
  );

  const buildingName = useMemo(() => `${requisition.buildingName ?? ''}`, []);

  // Check if all items are in "done" column
  //   const allItemsDone = useMemo(() => {
  //     if (!requisition.groups) return false;
  //     const { request, inProgress, send, done } = requisition.groups;
  //     const totalItems =
  //       (request?.items?.length || 0) +
  //       (inProgress?.items?.length || 0) +
  //       (send?.items?.length || 0) +
  //       (done?.items?.length || 0);
  //     return totalItems > 0 && totalItems === (done?.items?.length || 0);
  //   }, [requisition.groups]);

  const handleArchive = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onArchive) {
        onArchive(requisition.id);
      }
    },
    [onArchive, requisition.id]
  );

  const handleToggle = useCallback(() => {
    onToggle(requisition.id);
    if (!requisition.isExpanded && !requisition.groups) {
      onLoadItems(requisition.id);
    }
  }, [
    requisition.id,
    requisition.isExpanded,
    requisition.groups,
    onToggle,
    onLoadItems,
  ]);

  const statusLabels: Record<string, string> = {
    REQUEST: 'Яратилган',
    REJECTED: 'Рад этилган',
    IN_PROGRESS: 'Жараёнда',
    SEND: 'Юборилган',
    ACCEPTED: 'Қабул қилинган',
  };

  return (
    <div className="bg-white border border-gray-200 overflow-hidden w-full shadow-sm hover:shadow-md transition-all duration-200">
      {/* Header */}
      <div
        onClick={handleToggle}
        className="flex items-center justify-between px-5 hover:bg-gradient-to-r hover:from-gray-50 hover:to-white transition-all cursor-pointer"
      >
        <div className="flex items-center gap-4 flex-1">
          <button className="text-gray-400 hover:text-gray-600 transition-all hover:scale-110">
            {requisition.isExpanded ? (
              <ChevronDown className="size-5 transition-transform" />
            ) : (
              <ChevronRight className="size-5 transition-transform" />
            )}
          </button>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-gray-900 text-base">
              {buildingName}
              {' | '} {title}
              <span className="text-gray-400 font-normal">|</span>{' '}
              <span className="text-sm text-gray-500 font-normal">
                {subtitle}
              </span>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {requisition.status === 'ACCEPTED' && onArchive && (
            <button
              onClick={handleArchive}
              className="p-1.5 rounded-md bg-amber-50 hover:bg-amber-100 transition-colors group"
              title="Архивга ўтказиш"
            >
              <Archive className="size-4 text-amber-600 group-hover:text-amber-700" />
            </button>
          )}
          <span
            className={`px-2 text-xs font-semibold rounded-full border-2 shadow-sm ${statusBadgeClass}`}
          >
            {statusLabels[requisition.status]}
          </span>
        </div>
      </div>

      {/* Expanded items by status */}
      {requisition.isExpanded && requisition.groups && (
        <div className="border-t border-gray-200 bg-gradient-to-br from-gray-50/50 to-white">
          <div className="p-3">
            <RequisitionColumns
              requisitionId={requisition.id}
              groups={requisition.groups}
              onMoveToPending={onMoveToPending}
              onMoveToDone={onMoveToDone}
              onAcceptPending={onAcceptPending}
              onRejectPending={onRejectPending}
              onEditInProgress={onEditInProgress}
              canMoveToPending={canMoveToPending}
              draggedItem={draggedItem}
              dragOverColumn={dragOverColumn}
              onDragItemChange={onDragItemChange}
              onDragOverColumnChange={onDragOverColumnChange}
              handleImageClick={handleImageClick}
            />
          </div>
        </div>
      )}
    </div>
  );
});
