import { memo, useCallback, useMemo, useRef, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { KanbanColumn } from "./KanbanColumn";
import type { BoardWorkItem, BoardStatus } from "../types";
import { COLUMN_CONFIG } from "../utils/constants";
import type { WorkCategoryItem } from "../../work-categories/types/workCategory";

interface KanbanBoardProps {
  created: BoardWorkItem[];
  inProgress: BoardWorkItem[];
  finished: BoardWorkItem[];
  archived?: BoardWorkItem[];
  categories: WorkCategoryItem[];
  onCardClick?: (work: BoardWorkItem) => void;
  onMoveToProgress?: (work: BoardWorkItem) => void;
  onStatusChange?: (
    work: BoardWorkItem,
    newStatus: BoardStatus,
    insertIndex?: number,
  ) => void;
  onAddNew?: (status: BoardStatus) => void;
  selectedCategoryIds?: number[];
  onCategoryFilterChange?: (categoryIds: number[]) => void;
  onDuplicate?: (work: BoardWorkItem) => void;
  onArchive?: (work: BoardWorkItem) => void;
  /** FOREMAN: barcha ustunlarda arxivlash yo'q; WAREHOUSEMAN: faqat Кутилмоқда (IN_PROGRESS) ustunida yo'q */
  canArchive?: (work: BoardWorkItem) => boolean;
  onDelete?: (work: BoardWorkItem) => void;
  // Column-level loading flags
  createdLoading?: boolean;
  inProgressLoading?: boolean;
  finishedLoading?: boolean;
  archivedLoading?: boolean;
  isFetching?: boolean; // Background fetch indicator (for filters)
  /** Tanlangan ish ID lari (massiv). `selectedIdSet` berilmasa KanbanColumn kartada shundan `includes` ishlatadi. */
  selectedIds?: number[];
  /**
   * Ixtiyoriy: tanlangan ID larning `Set` ko‘rinishi.
   * Ko‘p kartada checkbox holatini tekshirishda `includes` har kartada O(tanlov soni) — Set esa `has` bilan O(1).
   */
  selectedIdSet?: ReadonlySet<number>;
  onToggleSelect?: (work: BoardWorkItem, selected: boolean) => void;
  selectedStatus?: BoardStatus | null;
  selectedBuildingName?: string | null;
  searchQuery?: string;
  showArchived?: boolean;
  onShowArchivedChange?: (show: boolean) => void;
  /** WAREHOUSEMAN role uchun ustun nomlari: Яратилди->Жараёнда, Жараёнда->Кутилмоқда */
  columnTitleOverrides?: Partial<
    Record<"CREATED" | "IN_PROGRESS" | "FINISHED" | "ARCHIVED", string>
  >;
  /** WAREHOUSEMAN rolida CREATED ustunining maxsus UI si (category filter, onMoveToProgress) ko'rinmasin */
  isWarehouseman?: boolean;
  /** Infinite scroll */
  hasMoreCreated?: boolean;
  loadMoreCreated?: () => void;
  loadingMoreCreated?: boolean;
  hasMoreActive?: boolean;
  loadMoreActive?: () => void;
  loadingMoreActive?: boolean;
  /** API metadata.total – ustun sarlavhasida jami soni */
  createdTotal?: number | null;
  inProgressTotal?: number | null;
  finishedTotal?: number | null;
}

export const KanbanBoard = memo(
  ({
    created,
    inProgress,
    finished,
    archived = [],
    categories,
    createdLoading,
    inProgressLoading,
    finishedLoading,
    archivedLoading,
    isFetching,
    onCardClick,
    onMoveToProgress,
    onStatusChange,
    onAddNew,
    selectedCategoryIds = [],
    onCategoryFilterChange,
    onDuplicate,
    onArchive,
    canArchive,
    onDelete,
    selectedIds,
    selectedIdSet,
    onToggleSelect,
    selectedStatus,
    selectedBuildingName,
    searchQuery,
    showArchived = false,
    onShowArchivedChange,
    columnTitleOverrides,
    isWarehouseman = false,
    hasMoreCreated = false,
    loadMoreCreated,
    loadingMoreCreated = false,
    hasMoreActive = false,
    loadMoreActive,
    loadingMoreActive = false,
    createdTotal,
    inProgressTotal,
    finishedTotal,
  }: KanbanBoardProps) => {
    const observerTarget = useRef<HTMLDivElement>(null);

    // Infinite scroll: pastga scroll qilganda keyingi sahifani yuklash
    useEffect(() => {
      if (
        !observerTarget.current ||
        (!hasMoreCreated && !hasMoreActive) ||
        loadingMoreCreated ||
        loadingMoreActive
      )
        return;
      const observer = new IntersectionObserver(
        (entries) => {
          const entry = entries[0];
          if (!entry?.isIntersecting) return;
          if (hasMoreCreated && loadMoreCreated) loadMoreCreated();
          if (hasMoreActive && loadMoreActive) loadMoreActive();
        },
        { rootMargin: "100px", threshold: 0 },
      );
      const target = observerTarget.current;
      observer.observe(target);
      return () => observer.disconnect();
    }, [
      hasMoreCreated,
      hasMoreActive,
      loadMoreCreated,
      loadMoreActive,
      loadingMoreCreated,
      loadingMoreActive,
    ]);

    const handleCardClick = useCallback(
      (work: BoardWorkItem) => {
        if (work.status === "CREATED" && onMoveToProgress) {
          onMoveToProgress(work);
        } else {
          onCardClick?.(work);
        }
      },
      [onMoveToProgress, onCardClick],
    );

    const handleDrop = useCallback(
      (work: BoardWorkItem, newStatus: BoardStatus, insertIndex?: number) => {
        if (onStatusChange) {
          onStatusChange(work, newStatus, insertIndex);
        }
      },
      [onStatusChange],
    );

    // CREATED ustuni uchun lokal category filter (faqat frontend)
    const filteredCreated = useMemo(() => {
      // Agar hech qanday kategoriya tanlanmagan bo'lsa — BARCHA "Яратилди" ishlarni ko'rsatamiz
      // (filter yo'q deb qabul qilamiz)
      if (!selectedCategoryIds || selectedCategoryIds.length === 0) {
        return created;
      }

      const selectedNames = new Set(
        categories
          .filter((c) => selectedCategoryIds.includes(c.id))
          .map((c) => c.name),
      );

      // BoardWorkItem dagi categoryName bilan solishtiramiz
      return created.filter((w) => selectedNames.has(w.categoryName));
    }, [created, categories, selectedCategoryIds]);

    // Memoize column data mapping
    const columnData = useMemo(
      () => ({
        CREATED: filteredCreated,
        IN_PROGRESS: inProgress,
        FINISHED: finished,
        ARCHIVED: archived,
      }),
      [filteredCreated, inProgress, finished, archived],
    );

    // API metadata.total – ustun bo'yicha jami soni
    const columnTotals = useMemo(
      () => ({
        CREATED: createdTotal ?? undefined,
        IN_PROGRESS: inProgressTotal ?? undefined,
        FINISHED: finishedTotal ?? undefined,
        ARCHIVED: undefined,
      }),
      [createdTotal, inProgressTotal, finishedTotal],
    );

    // ARCHIVED ustuni faqat showArchived=true bo'lganda ko'rsatiladi
    const visibleColumns = useMemo(() => {
      if (showArchived) {
        return COLUMN_CONFIG;
      }
      return COLUMN_CONFIG.filter((col) => col.status !== "ARCHIVED");
    }, [showArchived]);

    /** Filtr / refetch: pastga scroll (keyingi sahifa) emas — faqat shunda yengil overlay */
    const isFilterRefetching = Boolean(
      isFetching &&
        !loadingMoreCreated &&
        !loadingMoreActive,
    );

    return (
      <div className="flex flex-col gap-4 h-full">
        {/* Barcha ko'rinadigan ustunlar bitta qatorda; ARCHIVED bo'lsa, o'ng tomonda scroll bilan ko'rinadi */}
        <div className="relative flex-1 min-h-0">
          <div className="flex gap-4 flex-1 pb-4">
            {visibleColumns.map(({ status, title, color }) => {
            const displayTitle = columnTitleOverrides?.[status] ?? title;
            const isCreated = status === "CREATED" && !isWarehouseman;
            const works = columnData[status] || [];
            const total = columnTotals[status];
            // Initial loading yoki background fetching
            const isLoading =
              status === "CREATED"
                ? createdLoading || isFetching
                : status === "IN_PROGRESS"
                  ? inProgressLoading || isFetching
                  : status === "FINISHED"
                    ? finishedLoading || isFetching
                    : status === "ARCHIVED"
                      ? archivedLoading || isFetching
                      : false;

            return (
              <KanbanColumn
                key={status}
                color={color}
                status={status}
                title={displayTitle}
                total={total}
                works={works}
                isLoading={!!isLoading}
                categories={categories}
                onCardClick={isCreated ? handleCardClick : onCardClick}
                onDrop={handleDrop} // All columns can accept drops (including reordering within same column)
                onAddNew={onAddNew ? () => onAddNew(status) : undefined}
                canDrop={true} // All columns can accept drops for reordering
                selectedCategoryIds={
                  isCreated ? selectedCategoryIds : undefined
                }
                onCategoryFilterChange={
                  isCreated ? onCategoryFilterChange : undefined
                }
                onDuplicate={onDuplicate}
                onArchive={onArchive}
                canArchive={canArchive}
                onDelete={onDelete}
                selectedIds={selectedIds}
                selectedIdSet={selectedIdSet}
                onToggleSelect={onToggleSelect}
                selectedStatus={selectedStatus}
                selectedBuildingName={selectedBuildingName}
                searchQuery={searchQuery}
                showArchived={showArchived}
                onShowArchivedChange={onShowArchivedChange}
                isWarehouseman={isWarehouseman}
              />
            );
          })}
          </div>

          {isFilterRefetching && (
            <div
              className="absolute inset-0 z-10 pointer-events-none"
              aria-busy="true"
              aria-label="Filtr bo‘yicha ma’lumot yangilanmoqda"
            >
              <div
                className="absolute inset-0 bg-slate-50/50 backdrop-blur-[1px]"
                aria-hidden
              />
              <div className="relative flex justify-center pt-10">
                <div className="rounded-full border border-gray-200/90 bg-white/95 px-3 py-1.5 shadow-sm flex items-center gap-2 text-xs font-medium text-gray-700">
                  <Loader2
                    className="h-3.5 w-3.5 shrink-0 animate-spin text-[#635bff]"
                    aria-hidden
                  />
                  Yangilanmoqda…
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Infinite scroll: pastga scroll qilganda keyingi sahifani yuklash */}
        <div
          ref={observerTarget}
          className="flex items-center justify-center py-3 min-h-[48px]"
        >
          {(loadingMoreCreated || loadingMoreActive) && (
            <span className="text-muted-foreground text-sm">Yuklanmoqda…</span>
          )}
        </div>
      </div>
    );
  },
);

KanbanBoard.displayName = "KanbanBoard";
