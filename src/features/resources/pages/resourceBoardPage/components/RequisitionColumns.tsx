import { memo, useCallback, useMemo } from 'react';
import { Clock, Package, CheckCircle2, Package as PackageIcon } from 'lucide-react';
import type { ResourceRequisitionItem, ColumnStatus } from '../types';
import { RequisitionItemCard } from './RequisitionItemCard';

interface RequisitionColumnsProps {
  requisitionId: number;
  groups: {
    request?: ResourceRequisitionItem[];
    pending?: ResourceRequisitionItem[];
    done?: ResourceRequisitionItem[];
  };
  onMoveToPending: (requisitionId: number, item: ResourceRequisitionItem) => void;
  onMoveToDone: (requisitionId: number, item: ResourceRequisitionItem) => void;
  onAcceptPending?: (requisitionId: number, item: ResourceRequisitionItem) => void;
  onRejectPending?: (requisitionId: number, item: ResourceRequisitionItem) => void;
  canMoveToPending?: boolean;
  draggedItem: {
    item: ResourceRequisitionItem;
    requisitionId: number;
    fromStatus: ColumnStatus;
  } | null;
  dragOverColumn: ColumnStatus | null;
  onDragItemChange: (item: {
    item: ResourceRequisitionItem;
    requisitionId: number;
    fromStatus: ColumnStatus;
  } | null) => void;
  onDragOverColumnChange: (column: ColumnStatus | null) => void;
}

export const RequisitionColumns = memo(function RequisitionColumns({
  requisitionId,
  groups,
  onMoveToPending,
  onMoveToDone,
  onAcceptPending,
  onRejectPending,
  canMoveToPending = true,
  draggedItem,
  dragOverColumn,
  onDragItemChange,
  onDragOverColumnChange,
}: RequisitionColumnsProps) {
  const totalItems = useMemo(
    () =>
      (groups.request?.length || 0) +
      (groups.pending?.length || 0) +
      (groups.done?.length || 0),
    [groups.request?.length, groups.pending?.length, groups.done?.length]
  );

  const renderColumn = useCallback(
    (
      label: string,
      items: ResourceRequisitionItem[] | undefined,
      fromStatus: ColumnStatus
    ) => {
      const handleDragStart = (e: React.DragEvent, item: ResourceRequisitionItem) => {
        e.dataTransfer.setData('itemId', String(item.id));
        e.dataTransfer.setData(
          'application/json',
          JSON.stringify({ item, requisitionId, fromStatus })
        );
        e.dataTransfer.effectAllowed = 'move';
        onDragItemChange({ item, requisitionId, fromStatus });
      };

      const handleDragEnd = () => {
        onDragItemChange(null);
        onDragOverColumnChange(null);
      };

      const handleDragOver = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (draggedItem) {
          const { fromStatus: sourceStatus } = draggedItem;

          if (sourceStatus === 'request' && fromStatus === 'pending' && canMoveToPending) {
            e.dataTransfer.dropEffect = 'move';
            onDragOverColumnChange(fromStatus);
            return;
          }

          if (sourceStatus === 'pending' && fromStatus === 'done') {
            e.dataTransfer.dropEffect = 'move';
            onDragOverColumnChange(fromStatus);
            return;
          }
        }

        e.dataTransfer.dropEffect = 'none';
        onDragOverColumnChange(null);
      };

      const handleDragLeave = (e: React.DragEvent) => {
        const target = e.currentTarget as HTMLElement;
        const rect = target.getBoundingClientRect();
        const x = e.clientX;
        const y = e.clientY;

        if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
          onDragOverColumnChange(null);
        }
      };

      const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        onDragOverColumnChange(null);

        const raw = e.dataTransfer.getData('application/json');
        if (!raw) {
          console.error('No drag data found');
          onDragItemChange(null);
          return;
        }

        try {
          const parsed = JSON.parse(raw);
          const { item, requisitionId: reqId, fromStatus: sourceStatus } = parsed;

          if (!item || !reqId || !sourceStatus) {
            console.error('Invalid drag data:', parsed);
            onDragItemChange(null);
            return;
          }

          if (sourceStatus === 'request' && fromStatus === 'pending' && canMoveToPending) {
            onMoveToPending(reqId, item);
          } else if (sourceStatus === 'pending' && fromStatus === 'done') {
            onMoveToDone(reqId, item);
          }

          onDragItemChange(null);
        } catch (error) {
          console.error('Error parsing drag data:', error);
          onDragItemChange(null);
        }
      };

      const isDragOver = dragOverColumn === fromStatus;
      const canAcceptDrop =
        draggedItem &&
        ((draggedItem.fromStatus === 'request' && fromStatus === 'pending' && canMoveToPending) ||
          (draggedItem.fromStatus === 'pending' && fromStatus === 'done'));

      const getColumnIcon = () => {
        if (fromStatus === 'request') {
          return <Clock className="size-4 text-orange-500" />;
        } else if (fromStatus === 'pending') {
          return <Package className="size-4 text-blue-500" />;
        } else {
          return <CheckCircle2 className="size-4 text-green-500" />;
        }
      };

      const getColumnBg = () => {
        if (isDragOver && canAcceptDrop) {
          return 'bg-blue-100 border-2 border-blue-400 border-dashed';
        }
        if (fromStatus === 'request') {
          return 'bg-orange-50/50 border border-orange-200/50';
        } else if (fromStatus === 'pending') {
          return 'bg-blue-50/50 border border-blue-200/50';
        } else {
          return 'bg-green-50/50 border border-green-200/50';
        }
      };

      return (
        <div
          className={`space-y-3 min-h-[120px] transition-all duration-200 rounded-xl p-4 ${getColumnBg()}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="flex items-center gap-2 mb-2">
            {getColumnIcon()}
            <p className="text-sm font-semibold text-gray-700">{label}</p>
            {items && items.length > 0 && (
              <span className="ml-auto px-2 py-0.5 bg-white/70 rounded-full text-xs font-medium text-gray-600">
                {items.length}
              </span>
            )}
          </div>
          {items && items.length > 0 ? (
            items.map((item) => (
              <RequisitionItemCard
                key={item.id}
                item={item}
                fromStatus={fromStatus}
                requisitionId={requisitionId}
                onDragStart={handleDragStart}
                onDragEnd={handleDragEnd}
                onMoveToPending={onMoveToPending}
                onAcceptPending={onAcceptPending}
                onRejectPending={onRejectPending}
                canMoveToPending={canMoveToPending}
                draggedItem={draggedItem}
              />
            ))
          ) : (
            <div className="text-center py-6">
              <p className="text-xs text-gray-400 italic">Bo&apos;sh</p>
            </div>
          )}
        </div>
      );
    },
    [
      draggedItem,
      dragOverColumn,
      onDragItemChange,
      onDragOverColumnChange,
      onMoveToPending,
      onMoveToDone,
      onAcceptPending,
      onRejectPending,
      canMoveToPending,
      requisitionId,
    ]
  );

  if (totalItems === 0) {
    return (
      <div className="text-center py-8">
        <PackageIcon className="size-12 text-gray-300 mx-auto mb-3" />
        <p className="text-sm text-gray-500 font-medium">Ma&apos;lumotlar topilmadi</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-3 gap-5">
      {renderColumn('Request', groups.request, 'request')}
      {renderColumn('Pending', groups.pending, 'pending')}
      {renderColumn('Done', groups.done, 'done')}
    </div>
  );
});
