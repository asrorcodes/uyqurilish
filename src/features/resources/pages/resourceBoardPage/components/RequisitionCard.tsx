import { memo, useMemo, useCallback } from "react";
import {
  ChevronRight,
  ChevronDown,
  Archive,
  Loader2,
  Trash2,
} from "lucide-react";
import type {
  ResourceRequisitionWithUI,
  ColumnStatus,
  ResourceRequisitionItem,
} from "../types";
import { RequisitionColumns } from "./RequisitionColumns";
import { utils } from "../utils";

interface RequisitionCardProps {
  /** Jadvaldagi tartib raqami (1 dan boshlanadi) */
  rowIndex?: number;
  requisition: ResourceRequisitionWithUI;
  onToggle: (id: number) => void;
  onLoadItems: (id: number) => void;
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
  onArchive?: (requisitionId: number) => void;
  onDelete?: (requisitionId: number) => void;
  isAdmin?: boolean;
  isWarehouseman?: boolean;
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
  isLoadingItems?: boolean;
  onViewItem?: (requisitionId: number, item: ResourceRequisitionItem) => void;
}

export const RequisitionCard = memo(function RequisitionCard({
  rowIndex,
  requisition,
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
  canMoveToPending = true,
  draggedItem,
  dragOverColumn,
  onDragItemChange,
  onDragOverColumnChange,
  handleImageClick,
  isLoadingItems = false,
  onViewItem,
}: RequisitionCardProps) {
  const statusBadgeClass = useMemo(
    () => utils.getStatusBadgeClass(requisition.status),
    [requisition.status],
  );

  const formatDate = useCallback((d: string | null | undefined) => {
    if (!d) return "—";
    try {
      const [y, m, day] = d.split("-");
      return day && m && y ? `${day}.${m}.${y}` : d;
    } catch {
      return d;
    }
  }, []);

  const handleArchive = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onArchive) {
        onArchive(requisition.id);
      }
    },
    [onArchive, requisition.id],
  );

  const handleDelete = useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onDelete) {
        onDelete(requisition.id);
      }
    },
    [onDelete, requisition.id],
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
    REQUEST: "Яратилган",
    REJECTED: "Рад этилган",
    IN_PROGRESS: "Жараёнда",
    SEND: "Юборилган",
    ACCEPTED: "Қабул қилинган",
  };

  return (
    <>
      {/* Asosiy qator */}
      <tr
        onClick={handleToggle}
        className="border-b border-gray-100 hover:bg-gray-50/80 transition-colors cursor-pointer"
      >
        <td className="py-2 px-2 align-middle w-10">
          <span className="inline-flex text-gray-400 hover:text-gray-600">
            {isLoadingItems ? (
              <Loader2 className="size-5 animate-spin text-blue-500" />
            ) : requisition.isExpanded ? (
              <ChevronDown className="size-5" />
            ) : (
              <ChevronRight className="size-5" />
            )}
          </span>
        </td>
        <td className="py-2 px-2 align-middle w-14 text-center text-sm text-gray-600 tabular-nums">
          {rowIndex ?? "—"}
        </td>
        <td className="py-2 px-3 align-middle text-sm font-medium text-gray-900">
          {requisition.id}
        </td>
        <td
          className="py-2 px-3 align-middle text-sm text-gray-900 truncate max-w-[180px]"
          title={requisition.buildingName ?? undefined}
        >
          {requisition.buildingName ?? "—"}
        </td>
        <td
          className="py-2 px-3 align-middle text-sm text-gray-700 truncate max-w-[200px]"
          title={requisition.comment ?? undefined}
        >
          {requisition.comment?.trim() || "—"}
        </td>
        <td className="py-2 px-3 align-middle text-sm text-gray-700 whitespace-nowrap">
          {requisition.createdAt != null
            ? formatDate(requisition.createdAt)
            : "—"}
        </td>
        <td className="py-2 px-3 align-middle text-sm text-gray-700 whitespace-nowrap">
          {formatDate(requisition.date)}
        </td>
        <td className="py-2 px-3 align-middle text-sm font-medium text-gray-900">
          {requisition.count}
        </td>

        <td className="py-2 px-3 align-middle text-center">
          <span
            className={`inline-block px-2 py-0.5 text-xs font-semibold rounded-full border ${statusBadgeClass}`}
          >
            {statusLabels[requisition.status]}
          </span>
        </td>
        <td
          className="py-2 px-2 align-middle text-center w-24"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex items-center justify-center gap-1">
            {requisition.status === "ACCEPTED" && onArchive && (
              <button
                onClick={handleArchive}
                className="p-1.5 rounded-md bg-amber-50 hover:bg-amber-100 transition-colors group"
                title="Архивга ўтказиш"
              >
                <Archive className="size-4 text-amber-600 group-hover:text-amber-700" />
              </button>
            )}
            {(isAdmin || (requisition.status === "REQUEST" && isWarehouseman)) && onDelete && (
              <button
                onClick={handleDelete}
                className="p-1.5 rounded-md bg-red-50 hover:bg-red-100 transition-colors group"
                title="Ўчириш"
              >
                <Trash2 className="size-4 text-red-600 group-hover:text-red-700" />
              </button>
            )}
          </div>
        </td>
      </tr>

      {/* Accordion: tafsilotlar */}
      {requisition.isExpanded && (
        <tr className="bg-gray-50/50">
          <td colSpan={10} className="p-0 align-top border-b border-gray-200">
            {isLoadingItems ? (
              <div className="p-8 flex flex-col items-center justify-center gap-3">
                <Loader2 className="size-8 animate-spin text-blue-500" />
                <p className="text-sm text-gray-500">
                  Маълумотлар юкланмоқда...
                </p>
              </div>
            ) : requisition.groups ? (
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
                  onViewItem={onViewItem}
                />
              </div>
            ) : (
              <div className="p-8 flex flex-col items-center justify-center gap-2">
                <p className="text-sm text-gray-500">Маълумот топилмади</p>
              </div>
            )}
          </td>
        </tr>
      )}
    </>
  );
});
