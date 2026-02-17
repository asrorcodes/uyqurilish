/**
 * Resource Board asosiy kontenti:
 * - Yuklanish holati (spinner)
 * - Bo'sh holat (ma'lumot yo'q)
 * - So'rovlar ro'yxati (RequisitionCard) + infinite scroll
 */
import { memo } from 'react';
import { RequisitionCard } from './RequisitionCard';
import type {
  ResourceRequisitionWithUI,
  ResourceRequisitionItem,
  ColumnStatus,
} from '../types';

interface ResourceBoardContentProps {
  isLoading: boolean;
  requisitions: ResourceRequisitionWithUI[];
  totalCount: number;
  isLoadingItems: (requisitionId: number) => boolean;
  /** Infinite scroll uchun sentinel ref */
  infiniteScrollRef: React.RefObject<HTMLDivElement | null>;
  onToggle: (id: number) => void;
  onLoadItems: (id: number) => void | Promise<void>;
  onMoveToPending: (requisitionId: number, item: ResourceRequisitionItem) => void;
  onMoveToDone: (
    requisitionId: number,
    item: ResourceRequisitionItem,
    targetStatus: ColumnStatus
  ) => void;
  onAcceptPending?: (requisitionId: number, item: ResourceRequisitionItem) => void;
  onRejectPending?: (requisitionId: number, item: ResourceRequisitionItem) => void;
  onEditInProgress: (requisitionId: number, item: ResourceRequisitionItem) => void;
  onArchive: (requisitionId: number) => void;
  onViewItem: (requisitionId: number, item: ResourceRequisitionItem) => void;
  onImageClick: (imageUrl: string) => void;
  canMoveToPending: boolean;
  canUpdateChildStatus: boolean;
  draggedItem: {
    item: ResourceRequisitionItem;
    requisitionId: number;
    fromStatus: ColumnStatus;
  } | null;
  dragOverColumn: ColumnStatus | null;
  onDragItemChange: (v: {
    item: ResourceRequisitionItem;
    requisitionId: number;
    fromStatus: ColumnStatus;
  } | null) => void;
  onDragOverColumnChange: (v: ColumnStatus | null) => void;
}

export const ResourceBoardContent = memo(function ResourceBoardContent({
  isLoading,
  requisitions,
  totalCount,
  isLoadingItems,
  infiniteScrollRef,
  onToggle,
  onLoadItems,
  onMoveToPending,
  onMoveToDone,
  onAcceptPending,
  onRejectPending,
  onEditInProgress,
  onArchive,
  onViewItem,
  onImageClick,
  canMoveToPending,
  canUpdateChildStatus,
  draggedItem,
  dragOverColumn,
  onDragItemChange,
  onDragOverColumnChange,
}: ResourceBoardContentProps) {
  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="size-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          <p className="text-sm text-gray-500">Юкланмоқда...</p>
        </div>
      </div>
    );
  }

  if (requisitions.length === 0) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <p className="text-gray-500">Маълумот топилмади</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {requisitions.map((req) => (
        <RequisitionCard
          key={req.id}
          requisition={req}
          onToggle={onToggle}
          onLoadItems={onLoadItems}
          onMoveToPending={onMoveToPending}
          onMoveToDone={onMoveToDone}
          onAcceptPending={canUpdateChildStatus ? onAcceptPending : undefined}
          onRejectPending={canUpdateChildStatus ? onRejectPending : undefined}
          onEditInProgress={onEditInProgress}
          onArchive={onArchive}
          onViewItem={onViewItem}
          canMoveToPending={canMoveToPending}
          draggedItem={draggedItem}
          dragOverColumn={dragOverColumn}
          onDragItemChange={onDragItemChange}
          onDragOverColumnChange={onDragOverColumnChange}
          handleImageClick={onImageClick}
          isLoadingItems={isLoadingItems(req.id)}
        />
      ))}

      {/* Infinite scroll: pastga scroll qilganda yangi sahifa yuklanadi */}
      {requisitions.length < totalCount && (
        <div
          ref={infiniteScrollRef}
          className="flex items-center justify-center py-4"
        >
          {isLoading && requisitions.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="size-5 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
              <span className="text-sm text-gray-500">Юкланмоқда...</span>
            </div>
          )}
        </div>
      )}
    </>
  );
});
