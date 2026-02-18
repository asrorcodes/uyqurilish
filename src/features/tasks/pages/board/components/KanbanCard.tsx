import { memo, useMemo, useCallback, useState } from "react";
import {
  MoreVertical,
  Calendar,
  Archive,
  Trash2,
  Banknote,
  Building,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { BoardWorkItem } from "../types";
import {
  formatDate,
  getUserInitial,
  highlightText,
} from "../utils/kanbanCardUtils";
import { Separator } from "@radix-ui/react-separator";
import { formatCurrencyMln } from "@/features/requestMoney/utils/format";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

interface KanbanCardProps {
  work: BoardWorkItem;
  onCardClick?: (work: BoardWorkItem) => void;
  onDuplicate?: (work: BoardWorkItem) => void;
  onArchive?: (work: BoardWorkItem) => void;
  /** FOREMAN: arxivlash yo'q; WAREHOUSEMAN: Кутилмоқда (IN_PROGRESS) ustunida yo'q */
  canArchive?: (work: BoardWorkItem) => boolean;
  onDelete?: (work: BoardWorkItem) => void;
  isSelected?: boolean;
  onToggleSelect?: (work: BoardWorkItem, selected: boolean) => void;
  isCheckboxDisabled?: boolean;
  searchQuery?: string;
}

export const KanbanCard = memo(
  ({
    work,
    onCardClick,
    onArchive,
    canArchive,
    onDelete,
    isSelected = false,
    onToggleSelect,
    isCheckboxDisabled = false,
    searchQuery,
  }: KanbanCardProps) => {
    const [menuOpen, setMenuOpen] = useState(false);
    const [infoOpen, setInfoOpen] = useState(false);
    const { user } = useAuthStore();
    const isForeman = useMemo(
      () =>
        (user?.roles ?? []).some((r) => String(r).toUpperCase() === "FOREMAN"),
      [user?.roles],
    );
    // Memoize computed values
    const progress = useMemo(() => work.progress || 0, [work.progress]);
    const completedAmount = useMemo(
      () => work.completedAmount || 0,
      [work.completedAmount],
    );
    const totalAmount = useMemo(
      () => work.totalAmount || work.amount || 0,
      [work.totalAmount, work.amount],
    );

    // Use start va end sanalari
    const formattedStartDate = useMemo(
      () => formatDate(work.start || ""),
      [work.start],
    );
    const formattedEndDate = useMemo(
      () => formatDate(work.end || work.createdAt || ""),
      [work.end, work.createdAt],
    );
    // const categoryColor = useMemo(
    //   () => getCategoryColor(work.categoryName),
    //   [work.categoryName],
    // );
    const userInitial = useMemo(
      () => getUserInitial(work.bossName),
      [work.bossName],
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
        return rounded.toLocaleString("en-US", {
          minimumFractionDigits: 0,
          maximumFractionDigits: 3,
        });
      },
      [],
    );

    // Memoize handlers
    const handleCardClick = useCallback(() => {
      onCardClick?.(work);
    }, [onCardClick, work]);

    const handleMenuClick = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      setMenuOpen(true);
    }, []);

    // const handleDuplicate = useCallback(
    //   (e: React.MouseEvent) => {
    //     e.stopPropagation();
    //     setMenuOpen(false);
    //     onDuplicate?.(work);
    //   },
    //   [onDuplicate, work],
    // );

    const handleArchive = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        setMenuOpen(false);
        onArchive?.(work);
      },
      [onArchive, work],
    );

    const handleDelete = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        setMenuOpen(false);
        onDelete?.(work);
      },
      [onDelete, work],
    );

    // Kartochka balandligi: CREATED biroz баландроқ, қолганлари контентга қараб
    // const cardHeight = useMemo(() => {
    //   if (work.status === "CREATED") return "150px";
    //   return undefined; // IN_PROGRESS va FINISHED uchun автомatik
    // }, [work.status]);

    return (
      <div
        className="group relative bg-white rounded-xl border border-transparent border-b-2 border-b-gray-300 shadow-sm p-3 cursor-pointer transition-all hover:shadow-md hover:border-blue-300 hover:-translate-y-0.5 data-[dragging=true]:opacity-100 data-[dragging=true]:shadow-lg data-[dragging=true]:-translate-y-0.5 flex flex-col"
        onClick={handleCardClick}
        data-dragging={false}
      >
        {/* Top meta row: issue key */}
        <div className="flex items-start justify-between">
          <div className="w-full flex flex-col gap-1">
            <div className="flex items-center justify-start w-full">
              {work.status === "CREATED" ? (
                <div className="w-full flex gap-2 items-center justify-between">
                  {(work.buildingSectionName || work.categoryName) && (
                    <div className="flex items-center justify-start gap-1 text-gray-500">
                      {!isForeman && onToggleSelect && ( // ← faqat prorab uchun yashirish; checkbox faqat onToggleSelect berilganda
                        <span
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isCheckboxDisabled) {
                              setInfoOpen(true);
                              return;
                            }
                            if (onToggleSelect) {
                              onToggleSelect(work, !isSelected);
                            }
                          }}
                          onMouseDown={(e) => {
                            if (isCheckboxDisabled) {
                              e.stopPropagation();
                              e.preventDefault();
                              setInfoOpen(true);
                            }
                          }}
                          className={`flex items-center gap-1 ${
                            isCheckboxDisabled
                              ? "cursor-not-allowed opacity-50"
                              : "cursor-pointer"
                          }`}
                        >
                          <input
                            type="checkbox"
                            className={`size-4 ${isCheckboxDisabled ? "pointer-events-none" : "cursor-pointer"}`}
                            checked={isSelected}
                            disabled={isCheckboxDisabled}
                            onChange={(e) => {
                              e.stopPropagation();
                              if (!isCheckboxDisabled) {
                                onToggleSelect?.(work, e.target.checked);
                              }
                            }}
                          />
                        </span>
                      )}
                      <span
                        className="flex items-center gap-1 truncate max-w-[140px] px-2 py-1 rounded-full font-medium text-xs bg-blue-100/40 text-blue-600"
                        title={work.buildingSectionName}
                      >
                        <Building
                          size={14}
                          style={{ color: work.buildingColor ?? undefined }}
                          className={
                            work.buildingColor ? undefined : "text-blue-600"
                          }
                        />
                      </span>
                    </div>
                  )}
                  <h3 className="font-semibold text-sm text-gray-900 leading-snug line-clamp-2 flex-1">
                    {highlightText(work.workType, searchQuery)}
                  </h3>
                  <div className="flex items-center flex-shrink-0 text-gray-600">
                    <Calendar className="size-4 mr-1" />
                    <span className="text-xs mr-3">
                      {formattedStartDate} ─ {formattedEndDate}
                    </span>
                    <div className="flex items-center gap-2 min-w-0">
                      {work.bossName && work.bossName.trim() && (
                        <div className="flex items-center gap-1 min-w-0">
                          <div
                            className="size-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-semibold shadow-sm flex-shrink-0"
                            title={work.bossName}
                          >
                            {userInitial}
                          </div>
                          {/* <span className="truncate text-xs ">
                  {highlightText(work.bossName, searchQuery)}
                </span> */}
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="flex justify-between font-semibold text-sm text-gray-900 leading-snug flex-1 min-w-0 gap-2">
                  <span
                    className="flex items-center gap-1 truncate max-w-[140px] px-2 py-1 rounded-full font-medium text-xs bg-blue-100/40 text-blue-600"
                    title={work.buildingSectionName}
                  >
                    <Building
                      size={14}
                      style={{ color: work.buildingColor ?? undefined }}
                      className={
                        work.buildingColor ? undefined : "text-blue-600"
                      }
                    />
                    {/* {highlightText(work.buildingSectionName || "", searchQuery)} */}
                  </span>
                  <span
                    className="min-w-0 flex-1 truncate"
                    title={work.workType}
                  >
                    {highlightText(work.workType, searchQuery)}
                  </span>
                  <span
                    className="text-blue-600 flex-shrink-0"
                    title={`${work.amount.toLocaleString("en-US")} ${work.unit}`}
                  >
                    {work.amount.toLocaleString("en-US")}{" "}
                    <span className="text-xs">{work.unit}</span>
                  </span>
                </div>
              )}
              {work.status === "FINISHED" ? (
                (canArchive === undefined || canArchive(work)) && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onArchive?.(work);
                    }}
                    className="ml-2 rounded-full p-1 text-gray-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-gray-100 hover:text-gray-600 flex-shrink-0"
                    title="Архивлаш"
                  >
                    <Archive className="size-4" />
                  </button>
                )
              ) : work.status !== "IN_PROGRESS" && !isForeman ? ( // ← isForeman tekshiruvi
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
                      {(canArchive === undefined || canArchive(work)) && (
                        <button
                          onClick={handleArchive}
                          className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded transition-colors"
                        >
                          <Archive className="h-4 w-4 text-gray-500" />
                          <span>Архивлаш</span>
                        </button>
                      )}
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
              ) : (
                <></>
              )}
            </div>
            <Separator className="h-[1px] bg-gray-100 " />
            {work.status !== "CREATED" && (
              <div className="flex items-center justify-between w-full font-semibold text-sm text-gray-900">
                <div className="flex gap-2 items-center">
                  <Banknote
                    size={20}
                    className={
                      progress === 100
                        ? "text-green-500"
                        : progress >= 20
                          ? "text-yellow-500"
                          : "text-red-500"
                    }
                  />
                  <div className="flex items-center gap-2">
                    <span className="shrink-0 font-medium text-sm text-gray-900 whitespace-nowrap">
                      {progress.toLocaleString("en-US", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                      %
                    </span>
                  </div>
                  <span>{"─"}</span>
                  <span className="font-medium text-sm">
                    {formatCurrencyMln(work.totalPrice)}
                  </span>
                </div>
                <div className="flex items-center flex-shrink-0 text-gray-600">
                  <Calendar className="size-4 mr-1" />
                  <span className="text-xs mr-3">
                    {formattedStartDate} ─ {formattedEndDate}
                  </span>
                  <div className="flex items-center gap-2 min-w-0 mr-2">
                    {work.bossName && work.bossName.trim() && (
                      <div className="flex items-center gap-1 min-w-0">
                        <div
                          className="size-5 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-semibold shadow-sm flex-shrink-0"
                          title={work.bossName}
                        >
                          {userInitial}
                        </div>
                        {/* <span className="truncate text-xs ">
                  {highlightText(work.bossName, searchQuery)}
                </span> */}
                      </div>
                    )}
                  </div>
                  {work.status !== "ARCHIVED" && onToggleSelect && (
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        if (isCheckboxDisabled) {
                          setInfoOpen(true);
                          return;
                        }
                        if (onToggleSelect) {
                          onToggleSelect(work, !isSelected);
                        }
                      }}
                      onMouseDown={(e) => {
                        if (isCheckboxDisabled) {
                          e.stopPropagation();
                          e.preventDefault();
                          setInfoOpen(true);
                        }
                      }}
                      className={`flex items-center gap-1 ${
                        isCheckboxDisabled
                          ? "cursor-not-allowed opacity-50"
                          : "cursor-pointer"
                      }`}
                    >
                      <input
                        type="checkbox"
                        className={`size-4 ${isCheckboxDisabled ? "pointer-events-none" : "cursor-pointer"}`}
                        checked={isSelected}
                        disabled={isCheckboxDisabled}
                        onChange={(e) => {
                          e.stopPropagation();
                          if (!isCheckboxDisabled) {
                            onToggleSelect?.(work, e.target.checked);
                          }
                        }}
                      />
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Progress bar - faqat "Яратилди" (CREATED) bo'limida ko'rsatiladi */}
        {work.status === "CREATED" && (
          <div className="flex-1 min-h-0 flex flex-col justify-center ">
            <div
              className={`h-1.5 bg-gray-100 rounded-full overflow-hidden border-2 transition-all w-full ${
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
        {/* 
        <span
                className={`inline-block px-2 py-1 rounded-full font-medium text-xs ${categoryColor}`}
              >
                {highlightText(work.categoryName, searchQuery)}
              </span>
        */}

        {/* Info modal: boshqa ustunlarda tanlash mumkin emasligi haqida */}
        <Dialog
          open={infoOpen}
          onOpenChange={(open) => {
            // Faqat yopish icon bosilganda yopiladi
            if (!open) {
              setInfoOpen(false);
            }
          }}
        >
          <DialogContent
            className="sm:max-w-md"
            onClick={(e) => {
              // Ichkarida bosilganda kartochka onClick'i ishga tushmasin
              e.stopPropagation();
            }}
            onPointerDown={(e) => {
              // Pointer bosilganda ham kartochka eventlarini bloklaymiz
              e.stopPropagation();
            }}
            onInteractOutside={(e) => {
              // Modal tashqarisiga bosganda yopilmasligi uchun
              e.preventDefault();
            }}
            onEscapeKeyDown={(e) => {
              // Escape bosganda yopilmasligi uchun
              e.preventDefault();
            }}
          >
            <DialogHeader>
              <DialogTitle className="text-base">
                Танлаш мумкин эмас
              </DialogTitle>
              <DialogDescription className="text-sm">
                Бошқа устунда аллақачон ишлар танланган. Бир вақтнинг ўзида
                фақат <span className="font-semibold">бирта устун</span> бўйича
                ишларни танлаш мумкин.
              </DialogDescription>
            </DialogHeader>
            <div className="mt-2 text-xs text-gray-500 space-y-1">
              <p>
                Янги устундан танлаш учун аввал жорий устундаги танланган
                ишларни бекор қилинг.
              </p>
            </div>
          </DialogContent>
        </Dialog>
      </div>
    );
  },
);

KanbanCard.displayName = "KanbanCard";
