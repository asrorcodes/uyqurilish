import { memo, useMemo, useCallback } from 'react';
import { ChevronRight, ChevronDown } from 'lucide-react';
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
  canMoveToPending = true,
  draggedItem,
  dragOverColumn,
  onDragItemChange,
  onDragOverColumnChange,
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

  return (
    <div className="bg-white border border-gray-200 rounded-xl overflow-hidden w-full shadow-sm hover:shadow-md transition-all duration-200">
      {/* Header */}
      <div className="flex items-center justify-between px-5 hover:bg-gradient-to-r hover:from-gray-50 hover:to-white transition-all cursor-pointer">
        <div className="flex items-center gap-4 flex-1">
          <button
            className="text-gray-400 hover:text-gray-600 transition-all hover:scale-110"
            onClick={handleToggle}
          >
            {requisition.isExpanded ? (
              <ChevronDown className="size-5 transition-transform" />
            ) : (
              <ChevronRight className="size-5 transition-transform" />
            )}
          </button>
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-gray-900 text-base">
              {title} <span className="text-gray-400 font-normal">|</span>{' '}
              <span className="text-sm text-gray-500 font-normal">
                {subtitle}  
              </span>
            </div>
          </div>
        </div>
        <span
          className={`px-2 text-xs font-semibold rounded-full border-2 shadow-sm ${statusBadgeClass}`}
        >
          {requisition.status}
        </span>
      </div>

      {/* Expanded items by status */}
      {requisition.isExpanded && requisition.groups && (
        <div className="border-t border-gray-200 bg-gradient-to-br from-gray-50/50 to-white">
          <div className="p-6">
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
            />
          </div>
        </div>
      )}
    </div>
  );
});
