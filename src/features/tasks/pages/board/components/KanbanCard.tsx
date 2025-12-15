import { memo, useMemo, useCallback, useState } from "react";
import {
  MoreVertical,
  Calendar,
  Copy,
  Archive,
  Trash2,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { BoardWorkItem } from "../types";
import {
  formatDate,
  getUserInitial,
  getCategoryColor,
} from "../utils/kanbanCardUtils";

interface KanbanCardProps {
  work: BoardWorkItem;
  onCardClick?: (work: BoardWorkItem) => void;
  onDuplicate?: (work: BoardWorkItem) => void;
  onArchive?: (work: BoardWorkItem) => void;
  onDelete?: (work: BoardWorkItem) => void;
}

export const KanbanCard = memo(
  ({
    work,
    onCardClick,
    onDuplicate,
    onArchive,
    onDelete,
  }: KanbanCardProps) => {
    const [menuOpen, setMenuOpen] = useState(false);

    // Memoize computed values
    const progress = useMemo(() => work.progress || 0, [work.progress]);
    const completedAmount = useMemo(
      () => work.completedAmount || 0,
      [work.completedAmount]
    );
    const totalAmount = useMemo(
      () => work.totalAmount || work.amount || 0,
      [work.totalAmount, work.amount]
    );

    // Use start va end sanalari
    const formattedStartDate = useMemo(
      () => formatDate(work.start || ""),
      [work.start]
    );
    const formattedEndDate = useMemo(
      () => formatDate(work.end || work.createdAt || ""),
      [work.end, work.createdAt]
    );
    const categoryColor = useMemo(
      () => getCategoryColor(work.categoryName),
      [work.categoryName]
    );
    const userInitial = useMemo(
      () => getUserInitial(work.bossName),
      [work.bossName]
    );

    // Format number: 3 xonali format va kasr qismi faqat 3 xona
    const formatNumber = useCallback(
      (value: number | null | undefined): string => {
        if (value === null || value === undefined || isNaN(value)) {
          return "0";
        }
        const num = Number(value);
        // Kasr qismini 3 xonaga yaxlitlash
        const rounded = Math.round(num * 1000) / 1000;
        // 3 xonali formatda ko'rsatish
        return rounded.toLocaleString("ru-RU", {
          minimumFractionDigits: 0,
          maximumFractionDigits: 3,
        });
      },
      []
    );

    // Memoize handlers
    const handleCardClick = useCallback(() => {
      onCardClick?.(work);
    }, [onCardClick, work]);

    const handleMenuClick = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      setMenuOpen(true);
    }, []);

    const handleDuplicate = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        setMenuOpen(false);
        onDuplicate?.(work);
      },
      [onDuplicate, work]
    );

    const handleArchive = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        setMenuOpen(false);
        onArchive?.(work);
      },
      [onArchive, work]
    );

    const handleDelete = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        setMenuOpen(false);
        onDelete?.(work);
      },
      [onDelete, work]
    );

    // Kartochka balandligi: CREATED biroz баландроқ, қолганлари контентга қараб
    const cardHeight = useMemo(() => {
      if (work.status === "CREATED") return "150px";
      return undefined; // IN_PROGRESS va FINISHED uchun автомatik
    }, [work.status]);

    return (
      <div
        className="group relative bg-white rounded-xl border border-transparent shadow-sm p-3 mb-3 cursor-pointer transition-all hover:shadow-md hover:border-blue-300 hover:-translate-y-0.5 data-[dragging=true]:opacity-70 data-[dragging=true]:shadow-lg data-[dragging=true]:-translate-y-0.5 flex flex-col"
        style={{ height: cardHeight }}
        onClick={handleCardClick}
        data-dragging={false}
      >
        {/* Top meta row: issue key */}
        <div className="flex items-start justify-between mb-2">
          <div className="w-full flex flex-col gap-1">
            <div className="flex items-center justify-between w-full">
              {work.status === "CREATED" ? (
                <h3 className="font-semibold text-sm text-gray-900 leading-snug line-clamp-2 flex-1">
                  {work.workType}
                </h3>
              ) : (
                <span className="truncate font-semibold text-sm text-gray-900 leading-snug flex-1" title={`${work.workType}`}>
                  {work.workType}
                </span>
              )}
              <Popover open={menuOpen} onOpenChange={setMenuOpen}>
                <PopoverTrigger asChild>
                  <button
                    onClick={handleMenuClick}
                    className="ml-2 rounded-full p-1 text-gray-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-gray-100 hover:text-gray-600 flex-shrink-0"
                  >
                    <MoreVertical className="size-4" />
                  </button>
                </PopoverTrigger>
                <PopoverContent className="w-48 p-1" align="end">
                  <div className="flex flex-col">
                    <button
                      onClick={handleDuplicate}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded transition-colors"
                    >
                      <Copy className="h-4 w-4 text-gray-500" />
                      <span>Дубликат қилиш</span>
                    </button>
                    <button
                      onClick={handleArchive}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded transition-colors"
                    >
                      <Archive className="h-4 w-4 text-gray-500" />
                      <span>Архивлаш</span>
                    </button>
                    <button
                      onClick={handleDelete}
                      className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded transition-colors"
                    >
                      <Trash2 className="h-4 w-4 text-red-600" />
                      <span>Ўчириш</span>
                    </button>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
            {work.status !== "CREATED" && (
              <div className="flex gap-2 items-center w-full">
                {work.unit ? `${work.unit} ` : ""}
                {/* Progress bar - to'liq kartochkaga nisbatan */}
                <div className="flex-1 flex items-center gap-2 ">
                  <span className="shrink-0 text-xs text-gray-600 whitespace-nowrap">
                    {formatNumber(progress)}%
                  </span>
                  <div
                    className={`h-2 w-[40%] max-w-[140px] bg-gray-100 rounded-full overflow-hidden border transition-all ${
                      progress === 100
                        ? "border-green-500"
                        : progress >= 20
                        ? "border-yellow-500"
                        : "border-red-500"
                    }`}
                  >
                    <div
                      className={`h-full transition-all ${
                        progress === 100
                          ? "bg-green-500"
                          : progress >= 20
                          ? "bg-yellow-500"
                          : "bg-red-500"
                      }`}
                      style={{
                        width: `${Math.min(100, Math.max(0, progress))}%`,
                      }}
                    />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Progress bar - faqat "Яратилди" (CREATED) bo'limida ko'rsatiladi */}
        {work.status === "CREATED" && (
          <div className="flex-1 min-h-0 flex flex-col justify-center mb-2">
            <div
              className={`h-1.5 bg-gray-100 rounded-full overflow-hidden border-2 transition-all w-[70%] max-w-[220px] mx-auto ${
                progress === 100
                  ? "border-green-500"
                  : progress >= 20
                  ? "border-yellow-500"
                  : "border-red-500"
              }`}
            >
              <div
                className={`h-full transition-all ${
                  progress === 100
                    ? "bg-green-500"
                    : progress >= 20
                    ? "bg-yellow-500"
                    : "bg-red-500"
                }`}
                style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
              />
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-gray-500">
              <span>
                {formatNumber(completedAmount)}/{formatNumber(totalAmount)}{" "}
                {work.unit}
              </span>
              <span>{formatNumber(progress)}%</span>
            </div>
          </div>
        )}

        {/* Assigned user va sanalar — yuqori qatorda */}
        <div className="flex items-center justify-between text-[11px] text-gray-600 mb-0.5 flex-shrink-0 gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {work.bossName && work.bossName.trim() && (
              <div className="flex items-center gap-1 min-w-0">
                <div className="size-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-semibold shadow-sm flex-shrink-0">
                  {userInitial}
                </div>
                <span className="truncate max-w-[80px]">
                  {work.bossName}
                </span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2 flex-shrink-0">
            <div className="flex items-center gap-1">
              <Calendar className="size-3" />
              <span>{formattedStartDate}</span>
            </div>
            <div className="flex items-center gap-1">
              <Calendar className="size-3" />
              <span>{formattedEndDate}</span>
            </div>
          </div>
        </div>
        {/* Bo'lim nomi va kategoriya — pastki qatorda */}
        {(work.buildingSectionName || work.categoryName) && (
          <div className="flex items-center justify-between text-[11px] text-gray-500 mt-0.5 gap-2">
            <span className="truncate max-w-[140px]">
              {work.buildingSectionName || ''}
            </span>
            <span
              className={`inline-block px-2 py-1 rounded text-xs font-medium border ${categoryColor}`}
            >
              {work.categoryName}
            </span>
          </div>
        )}
      </div>
    );
  }
);

KanbanCard.displayName = "KanbanCard";
