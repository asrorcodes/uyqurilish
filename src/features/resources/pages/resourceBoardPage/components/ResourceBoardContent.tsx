/**
 * Resource Board asosiy kontenti:
 * - Yuklanish holati (spinner)
 * - Bo'sh holat (ma'lumot yo'q)
 * - So'rovlar ro'yxati (RequisitionCard) + infinite scroll
 */
import { memo } from "react";
import { RequisitionCard } from "./RequisitionCard";
import type {
  ResourceRequisitionWithUI,
  ResourceRequisitionItem,
  ColumnStatus,
} from "../types";

interface ResourceBoardContentProps {
  isLoading: boolean;
  requisitions: ResourceRequisitionWithUI[];
  totalCount: number;
  isLoadingItems: (requisitionId: number) => boolean;
  /** Infinite scroll uchun sentinel ref */
  infiniteScrollRef: React.RefObject<HTMLDivElement | null>;
  onToggle: (id: number) => void;
  onLoadItems: (id: number) => void | Promise<void>;
  onMoveToPending: (
    requisitionId: number,
    item: ResourceRequisitionItem,
  ) => void;
  onMoveToDone: (
    requisitionId: number,
    item: ResourceRequisitionItem,
    targetStatus: ColumnStatus,
  ) => void;
  onAcceptPending?: (
    requisitionId: number,
    item: ResourceRequisitionItem,
  ) => void;
  onRejectPending?: (
    requisitionId: number,
    item: ResourceRequisitionItem,
  ) => void;
  onEditInProgress: (
    requisitionId: number,
    item: ResourceRequisitionItem,
  ) => void;
  onArchive: (requisitionId: number) => void;
  onDelete?: (requisitionId: number) => void;
  isAdmin?: boolean;
  isWarehouseman?: boolean;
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
  onDragItemChange: (
    v: {
      item: ResourceRequisitionItem;
      requisitionId: number;
      fromStatus: ColumnStatus;
    } | null,
  ) => void;
  onDragOverColumnChange: (v: ColumnStatus | null) => void;
  /** Arxiv ustuni: ko'rsatiladigan ro'yxat va yuklanish */
  showArchived?: boolean;
  archivedRequisitions?: ResourceRequisitionWithUI[];
  totalArchivedCount?: number;
  isLoadingArchived?: boolean;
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
  onDelete,
  isAdmin = false,
  isWarehouseman = false,
  onViewItem,
  onImageClick,
  canMoveToPending,
  canUpdateChildStatus,
  draggedItem,
  dragOverColumn,
  onDragItemChange,
  onDragOverColumnChange,
  showArchived = false,
  archivedRequisitions = [],
  isLoadingArchived = false,
}: ResourceBoardContentProps) {
  // showArchived: bitta jadvalda status=ARCHIVED dan kelgan ro'yxat ko'rsatiladi
  const displayList = showArchived ? archivedRequisitions : requisitions;
  const displayLoading = showArchived ? isLoadingArchived : isLoading;

  if (displayLoading && displayList.length === 0) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="flex flex-col items-center gap-3">
          <div className="size-10 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
          <p className="text-sm text-gray-500">
            {showArchived ? "Архив юкланмоқда..." : "Юкланмоқда..."}
          </p>
        </div>
      </div>
    );
  }

  if (displayList.length === 0) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="text-center">
          <p className="text-gray-500">
            {showArchived ? "Архивда сўровлар йўқ" : "Маълумот топилмади"}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      <table className="w-full border-collapse bg-white shadow-sm">
        <thead className="sticky top-0 z-10 shadow-sm">
          <tr className="border-b border-gray-200 bg-gray-50 backdrop-blur-sm">
            <th className="w-10 py-3 px-2 text-left" aria-label="Expand" />
            <th className="w-14 py-3 px-2 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
              N#
            </th>
            <th className="py-3 px-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
              Сўров №
            </th>
            <th className="py-3 px-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
              Объект
            </th>
            <th className="py-3 px-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider min-w-[120px]">
              Изоҳ
            </th>
            <th className="py-3 px-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
              Яратилган
            </th>
            <th className="py-3 px-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
              Етказиш сана
            </th>
            <th className="py-3 px-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
              Сони
            </th>
            <th className="py-3 px-3 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider whitespace-nowrap">
              Статус
            </th>
            <th className="w-24 py-3 px-2 text-center text-xs font-semibold text-gray-600 uppercase tracking-wider">
              Амаллар
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-200">
          {displayList.map((req, index) => (
            <RequisitionCard
              key={req.id}
              rowIndex={index + 1}
              requisition={req}
              onToggle={onToggle}
              onLoadItems={onLoadItems}
              onMoveToPending={showArchived ? () => {} : onMoveToPending}
              onMoveToDone={showArchived ? () => {} : onMoveToDone}
              onAcceptPending={
                showArchived
                  ? undefined
                  : canUpdateChildStatus
                    ? onAcceptPending
                    : undefined
              }
              onRejectPending={
                showArchived
                  ? undefined
                  : canUpdateChildStatus
                    ? onRejectPending
                    : undefined
              }
              onEditInProgress={showArchived ? undefined : onEditInProgress}
              onArchive={showArchived ? undefined : onArchive}
              onDelete={showArchived ? undefined : onDelete}
              isAdmin={isAdmin}
              isWarehouseman={isWarehouseman}
              onViewItem={onViewItem}
              canMoveToPending={showArchived ? false : canMoveToPending}
              draggedItem={showArchived ? null : draggedItem}
              dragOverColumn={showArchived ? null : dragOverColumn}
              onDragItemChange={showArchived ? () => {} : onDragItemChange}
              onDragOverColumnChange={
                showArchived ? () => {} : onDragOverColumnChange
              }
              handleImageClick={onImageClick}
              isLoadingItems={isLoadingItems(req.id)}
            />
          ))}
        </tbody>
      </table>

      {/* Infinite scroll – faqat arxiv bo'lmaganda */}
      {!showArchived && requisitions.length < totalCount && (
        <div
          ref={infiniteScrollRef}
          className="flex items-center justify-center py-4 bg-white border-t border-gray-200"
        >
          {isLoading && requisitions.length > 0 && (
            <div className="flex items-center gap-2">
              <div className="size-5 border-2 border-blue-200 border-t-blue-600 rounded-full animate-spin" />
              <span className="text-sm text-gray-500">Юкланмоқда...</span>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
