import { memo, useMemo, useCallback } from "react";
import { CheckCircle2, Check, X, Eye } from "lucide-react";
import { TruncatedTextWithTooltip } from "@/components/common/truncated-text-with-tooltip";
import type { ResourceRequisitionItem, ColumnStatus } from "../types";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { formatCurrencyMln } from "@/features/requestMoney/utils/format";

interface RequisitionItemCardProps {
  item: ResourceRequisitionItem;
  fromStatus: ColumnStatus;
  requisitionId: number;
  onDragStart: (e: React.DragEvent, item: ResourceRequisitionItem) => void;
  onDragEnd: () => void;
  onMoveToPending: (
    requisitionId: number,
    item: ResourceRequisitionItem,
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
  onViewItem?: (requisitionId: number, item: ResourceRequisitionItem) => void;
  canMoveToPending?: boolean;
  canMoveFromInProgress?: boolean;
  canMoveFromSendToDone?: boolean;
  canEditInProgress?: boolean;
  canAcceptSend?: boolean;
  canRejectSend?: boolean;
  draggedItem: {
    item: ResourceRequisitionItem;
    requisitionId: number;
    fromStatus: ColumnStatus;
  } | null;
  onClickImage?: (imageUrl: string) => void;
}

export const RequisitionItemCard = memo(function RequisitionItemCard({
  item,
  fromStatus,
  requisitionId,
  onDragStart,
  onDragEnd,
  onMoveToPending,
  onAcceptPending,
  onRejectPending,
  onEditInProgress,
  onViewItem, // Prop sifatida qabul qilamiz
  canMoveToPending = true,
  canMoveFromInProgress,
  canMoveFromSendToDone,
  canEditInProgress,
  canAcceptSend,
  canRejectSend,
  draggedItem,
  onClickImage,
}: RequisitionItemCardProps) {
  const { user } = useAuthStore();
  console.log("item status and name", item.status, item.name);

  const isDragging = useMemo(
    () => draggedItem?.item.id === item.id,
    [draggedItem?.item.id, item.id],
  );

  const isDraggable = useMemo(() => {
    if (fromStatus === "request") {
      return canMoveToPending;
    }
    if (fromStatus === "inProgress") {
      return !!canMoveFromInProgress;
    }
    if (fromStatus === "send") {
      return !!canMoveFromSendToDone;
    }
    return false;
  }, [
    fromStatus,
    canMoveToPending,
    canMoveFromInProgress,
    canMoveFromSendToDone,
  ]);

  const getStatusStyles = useMemo(() => {
    const status = item.status?.toUpperCase();

    switch (status) {
      case "REJECTED":
        return {
          border: "border-red-300 border-2",
          bg: "bg-red-50/30",
          iconBg: "bg-red-100",
          iconColor: "text-red-600",
          hoverBorder: "hover:border-red-400",
        };
      case "ACCEPTED":
        return {
          border: "border-green-300 border-2",
          bg: "bg-green-50/30",
          iconBg: "bg-green-100",
          iconColor: "text-green-600",
          hoverBorder: "hover:border-green-400",
        };
      case "PENDING":
        return {
          border: "border-blue-300 border-2",
          bg: "bg-blue-50/30",
          iconBg: "bg-blue-100",
          iconColor: "text-blue-600",
          hoverBorder: "hover:border-blue-400",
        };
      default:
        return {
          border: "border-gray-200",
          bg: "bg-white",
          iconBg: "bg-gray-100",
          iconColor: "text-gray-600",
          hoverBorder: "hover:border-gray-300",
        };
    }
  }, [item.status]);

  // Click handler logicni yangilaymiz
  const handleClick = useCallback(() => {
    // 1. Request bo'lsa -> Pendingga o'tkazish
    if (fromStatus === "request" && canMoveToPending) {
      onMoveToPending(requisitionId, item);
      return;
    }

    // 2. Jarayonda bo'lsa -> Edit qilish
    if (fromStatus === "inProgress" && onEditInProgress && canEditInProgress) {
      onEditInProgress(requisitionId, item);
      return;
    }

    // 3. YANGI: Send yoki Done bo'lsa -> onViewItem chaqirish
    if ((fromStatus === "send" || fromStatus === "done") && onViewItem) {
      onViewItem(requisitionId, item);
    }
  }, [
    fromStatus,
    requisitionId,
    item,
    onMoveToPending,
    canMoveToPending,
    onEditInProgress,
    canEditInProgress,
    onViewItem, // dependency ga qo'shildi
  ]);

  // Kursor stilini aniqlash uchun yordamchi o'zgaruvchi
  const isClickable = useMemo(() => {
    if (isDraggable) return true; // move cursor
    if (fromStatus === "request" && canMoveToPending) return true;
    if (fromStatus === "inProgress" && canEditInProgress) return true;
    if ((fromStatus === "send" || fromStatus === "done") && onViewItem)
      return true;
    return false;
  }, [
    isDraggable,
    fromStatus,
    canMoveToPending,
    canEditInProgress,
    onViewItem,
  ]);

  const cardClassName = useMemo(
    () =>
      `${getStatusStyles.bg} ${
        getStatusStyles.border
      } rounded-lg p-2.5 shadow-sm transition-all duration-200 ${
        isDraggable
          ? `cursor-move hover:shadow-md ${getStatusStyles.hoverBorder} hover:-translate-y-0.5 active:opacity-50`
          : isClickable
            ? `cursor-pointer hover:shadow-md ${getStatusStyles.hoverBorder}` // Clickable bo'lsa pointer
            : fromStatus === "request" && !canMoveToPending
              ? "opacity-60 cursor-not-allowed"
              : "hover:shadow-sm"
      } ${isDragging ? "opacity-50 scale-95" : ""}`,
    [
      isDraggable,
      isDragging,
      getStatusStyles,
      fromStatus,
      canMoveToPending,
      isClickable,
    ],
  );

  const handleAccept = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onAcceptPending) {
        onAcceptPending(requisitionId, item);
      }
    },
    [onAcceptPending, requisitionId, item],
  );

  const handleReject = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onRejectPending) {
        onRejectPending(requisitionId, item);
      }
    },
    [onRejectPending, requisitionId, item],
  );

  const handleDragStart = useCallback(
    (e: React.DragEvent) => {
      onDragStart(e, item);
    },
    [onDragStart, item],
  );

  const handleImageClick = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onClickImage && item.imageUrl) {
        onClickImage(item.imageUrl);
      }
    },
    [onClickImage, item.imageUrl],
  );

  const hasImage = useMemo(() => !!item.imageUrl, [item.imageUrl]);
  const isSupplier = useMemo(() => {
    return user?.roles?.includes("SUPPLIER");
  }, [user?.roles]);
  const isAdmin = useMemo(() => {
    return user?.roles?.includes("ADMIN");
  }, [user?.roles]);

  return (
    <div
      draggable={isDraggable}
      onDragStart={handleDragStart}
      onDragEnd={onDragEnd}
      className={cardClassName}
      onClick={handleClick}
    >
      <div className="flex items-start gap-2.5 mb-1.5 ">
        {hasImage ? (
          <button
            onClick={handleImageClick}
            className={`p-1 ${getStatusStyles.iconBg} rounded-md mt-0.5 flex-shrink-0 hover:opacity-80 transition-opacity`}
            title="Расмни кўриш"
          >
            <Eye className={`size-3.5 ${getStatusStyles.iconColor}`} />
          </button>
        ) : (
          <div
            className={`p-1 ${getStatusStyles.iconBg} rounded-md mt-0.5 flex-shrink-0 opacity-40`}
          >
            <Eye className={`size-3.5 ${getStatusStyles.iconColor}`} />
          </div>
        )}
        <div className="flex-1 min-w-0">
          <TruncatedTextWithTooltip
            text={item.name}
            className="font-semibold text-gray-900 text-sm leading-tight block"
          />
        </div>
        {(isSupplier || isAdmin) && (
          <div className="text-xs">
            <span className="text-gray-500">Сумма:</span>
            <span className="font-semibold text-gray-900 ml-1">
              {formatCurrencyMln(item.unitPrice * item.madeAmount)}{" "}
              {item.moneyType}
            </span>
          </div>
        )}
      </div>
      <div
        className={`flex items-center justify-between mt-1.5 pt-1.5 border-t ${
          item.status?.toUpperCase() === "REJECTED"
            ? "border-red-200"
            : item.status?.toUpperCase() === "ACCEPTED"
              ? "border-green-200"
              : item.status?.toUpperCase() === "PENDING"
                ? "border-blue-200"
                : "border-gray-100"
        }`}
      >
        <div className="flex items-center gap-2.5">
          <div className="text-xs">
            <span className="text-gray-500">Сўров:</span>
            <span className="font-semibold text-gray-900 ml-1">
              {item.requestAmount.toLocaleString("en-US", {
                minimumFractionDigits: 0,
                maximumFractionDigits: 0,
              })}{" "}
              {item.unit}
            </span>
          </div>
          {item.madeAmount > 0 && (
            <>
              <span className="text-gray-300">•</span>
              <div className="text-xs">
                <span className="text-gray-500">Берилди:</span>
                <span className="font-semibold text-green-600 ml-1">
                  {item.madeAmount.toLocaleString("en-US", {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })}
                </span>
              </div>
            </>
          )}
          <div className="flex items-center gap-1.5 flex-shrink-0">
            {fromStatus === "send" && (canAcceptSend || canRejectSend) && (
              <>
                {canAcceptSend && (
                  <button
                    onClick={handleAccept}
                    className="p-1 rounded-md bg-green-50 hover:bg-green-100 transition-colors group"
                    title="Тасдиқлаш"
                  >
                    <Check className="size-3.5 text-green-600 group-hover:text-green-700" />
                  </button>
                )}
                {canRejectSend && (
                  <button
                    onClick={handleReject}
                    className="p-1 rounded-md bg-red-50 hover:bg-red-100 transition-colors group"
                    title="Рад этиш"
                  >
                    <X className="size-3.5 text-red-600 group-hover:text-red-700" />
                  </button>
                )}
              </>
            )}
            {fromStatus === "done" && (
              <CheckCircle2 className="size-3.5 text-green-500" />
            )}
          </div>
        </div>
      </div>
      {item.comment && (
        <div className="border-t border-gray-100 text-xs text-gray-400 mt-1">
          {item.comment}
        </div>
      )}
    </div>
  );
});
