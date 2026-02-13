import { memo, useCallback, useMemo } from "react";
import { Package as PackageIcon } from "lucide-react";
import type {
  ResourceRequisitionItem,
  ColumnStatus,
  ResourceRequisitionItemsGroups,
} from "../types";
import { RequisitionItemCard } from "./RequisitionItemCard";

interface RequisitionColumnsProps {
  requisitionId: number;
  groups: ResourceRequisitionItemsGroups;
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
  onEditInProgress?: (
    requisitionId: number,
    item: ResourceRequisitionItem,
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
    } | null,
  ) => void;
  onDragOverColumnChange: (column: ColumnStatus | null) => void;
  handleImageClick?: (imageUrl: string) => void;
  onViewItem?: (requisitionId: number, item: ResourceRequisitionItem) => void;
}

export const RequisitionColumns = memo(function RequisitionColumns({
  requisitionId,
  groups,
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
  handleImageClick,
  onViewItem,
}: RequisitionColumnsProps) {
  // Permissions from backend per column
  const canRequestToInProgress = useMemo(
    () => !!groups.request.permissions?.made_resources && canMoveToPending,
    [groups.request.permissions?.made_resources, canMoveToPending],
  );

  const canInProgressToSend = useMemo(
    () => !!groups.inProgress.permissions?.to_send,
    [groups.inProgress.permissions?.to_send],
  );

  const canInProgressEdit = useMemo(
    () => !!groups.inProgress.permissions?.made_resources,
    [groups.inProgress.permissions?.made_resources],
  );

  const canSendToDoneAccept = useMemo(
    () => !!groups.send.permissions?.to_accepted,
    [groups.send.permissions?.to_accepted],
  );

  const canSendToDoneReject = useMemo(
    () => !!groups.send.permissions?.to_rejected,
    [groups.send.permissions?.to_rejected],
  );

  const totalItems = useMemo(
    () =>
      (groups.request?.items?.length || 0) +
      (groups.inProgress?.items?.length || 0) +
      (groups.send?.items?.length || 0) +
      (groups.done?.items?.length || 0),
    [
      groups.request?.items?.length,
      groups.inProgress?.items?.length,
      groups.send?.items?.length,
      groups.done?.items?.length,
    ],
  );

  const renderColumn = useCallback(
    (
      _label: string,
      items: ResourceRequisitionItem[] | undefined,
      fromStatus: ColumnStatus,
    ) => {
      const handleDragStart = (
        e: React.DragEvent,
        item: ResourceRequisitionItem,
      ) => {
        e.dataTransfer.setData("itemId", String(item.id));
        e.dataTransfer.setData(
          "application/json",
          JSON.stringify({ item, requisitionId, fromStatus }),
        );
        e.dataTransfer.effectAllowed = "move";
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

          // So'rovlar -> Jarayonda (modal ochiladi)
          if (
            sourceStatus === "request" &&
            fromStatus === "inProgress" &&
            canRequestToInProgress
          ) {
            e.dataTransfer.dropEffect = "move";
            onDragOverColumnChange(fromStatus);
            return;
          }

          // Jarayonda -> Yuborildi
          if (
            sourceStatus === "inProgress" &&
            fromStatus === "send" &&
            canInProgressToSend
          ) {
            e.dataTransfer.dropEffect = "move";
            onDragOverColumnChange(fromStatus);
            return;
          }

          // Yuborildi -> Yakunlandi
          if (
            sourceStatus === "send" &&
            fromStatus === "done" &&
            canSendToDoneAccept
          ) {
            e.dataTransfer.dropEffect = "move";
            onDragOverColumnChange(fromStatus);
            return;
          }
        }

        e.dataTransfer.dropEffect = "none";
        onDragOverColumnChange(null);
      };

      const handleDragLeave = (e: React.DragEvent) => {
        const target = e.currentTarget as HTMLElement;
        const rect = target.getBoundingClientRect();
        const x = e.clientX;
        const y = e.clientY;

        if (
          x < rect.left ||
          x > rect.right ||
          y < rect.top ||
          y > rect.bottom
        ) {
          onDragOverColumnChange(null);
        }
      };

      const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();
        onDragOverColumnChange(null);

        const raw = e.dataTransfer.getData("application/json");
        if (!raw) {
          console.error("No drag data found");
          onDragItemChange(null);
          return;
        }

        try {
          const parsed = JSON.parse(raw);
          const {
            item,
            requisitionId: reqId,
            fromStatus: sourceStatus,
          } = parsed;

          if (!item || !reqId || !sourceStatus) {
            console.error("Invalid drag data:", parsed);
            onDragItemChange(null);
            return;
          }

          if (
            sourceStatus === "request" &&
            fromStatus === "inProgress" &&
            canRequestToInProgress
          ) {
            onMoveToPending(reqId, item);
          } else if (
            sourceStatus === "inProgress" &&
            fromStatus === "send" &&
            canInProgressToSend
          ) {
            onMoveToDone(reqId, item, "send");
          } else if (
            sourceStatus === "send" &&
            fromStatus === "done" &&
            canSendToDoneAccept
          ) {
            onMoveToDone(reqId, item, "done");
          }

          onDragItemChange(null);
        } catch (error) {
          console.error("Error parsing drag data:", error);
          onDragItemChange(null);
        }
      };

      const isDragOver = dragOverColumn === fromStatus;
      const canAcceptDrop =
        draggedItem &&
        ((draggedItem.fromStatus === "request" &&
          fromStatus === "inProgress" &&
          canRequestToInProgress) ||
          (draggedItem.fromStatus === "inProgress" &&
            fromStatus === "send" &&
            canInProgressToSend) ||
          (draggedItem.fromStatus === "send" &&
            fromStatus === "done" &&
            canSendToDoneAccept));

      //   const getColumnIcon = () => {
      //     if (fromStatus === 'request') {
      //       return <Clock className="size-4 text-orange-500" />;
      //     } else if (fromStatus === 'inProgress') {
      //       return <Package className="size-4 text-blue-500" />;
      //     } else if (fromStatus === 'send') {
      //       return <Send className="size-4 text-purple-500" />;
      //     } else {
      //       return <CheckCircle2 className="size-4 text-green-500" />;
      //     }
      //   };

      const getColumnBg = () => {
        if (isDragOver && canAcceptDrop) {
          return "bg-blue-100 border-2 border-blue-400 border-dashed";
        }
        if (fromStatus === "request") {
          return "bg-orange-50/50 border border-orange-200/50";
        } else if (fromStatus === "inProgress") {
          return "bg-blue-50/50 border border-blue-200/50";
        } else if (fromStatus === "send") {
          return "bg-purple-50/50 border border-purple-200/50";
        } else {
          return "bg-green-50/50 border border-green-200/50";
        }
      };

      return (
        <div
          className={`space-y-1 min-h-[120px] transition-all duration-200 rounded-xl p-1 ${getColumnBg()}`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          {/* <div className="flex items-center gap-2 mb-2">
            {getColumnIcon()}
            <p className="text-sm font-semibold text-gray-700">{label}</p>
            {items && items.length > 0 && (
              <span className="ml-auto px-2 py-0.5 bg-white/70 rounded-full text-xs font-medium text-gray-600">
                {items.length}
              </span>
            )}
          </div> */}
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
                onEditInProgress={onEditInProgress}
                onViewItem={onViewItem}
                canMoveToPending={
                  fromStatus === "request"
                    ? canRequestToInProgress
                    : canMoveToPending
                }
                canMoveFromInProgress={
                  fromStatus === "inProgress" ? canInProgressToSend : undefined
                }
                canMoveFromSendToDone={
                  fromStatus === "send" ? canSendToDoneAccept : undefined
                }
                canEditInProgress={
                  fromStatus === "inProgress" ? canInProgressEdit : undefined
                }
                canAcceptSend={
                  fromStatus === "send" ? canSendToDoneAccept : undefined
                }
                canRejectSend={
                  fromStatus === "send" ? canSendToDoneReject : undefined
                }
                draggedItem={draggedItem}
                onClickImage={handleImageClick}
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
    ],
  );

  if (totalItems === 0) {
    return (
      <div className="text-center py-8">
        <PackageIcon className="size-12 text-gray-300 mx-auto mb-3" />
        <p className="text-sm text-gray-500 font-medium">Маълумотлар йўқ</p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 gap-5">
      {renderColumn("Сўровлар", groups.request.items, "request")}
      {renderColumn("Жараёнда", groups.inProgress.items, "inProgress")}
      {renderColumn("Юборилди", groups.send.items, "send")}
      {renderColumn("Якунланди", groups.done.items, "done")}
    </div>
  );
});
