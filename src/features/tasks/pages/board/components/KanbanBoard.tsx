import { memo, useCallback, useMemo } from "react";
import { KanbanColumn } from "./KanbanColumn";
import type { BoardWorkItem, BoardStatus } from "../types";
import { COLUMN_CONFIG } from "../utils/constants";
import type { WorkCategoryItem } from "@/types/categories";
import type { CreatedWorkStatus } from "../api/boardApi";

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
  /** "Яратилди" устуни прогресс фильтри (NOT_STARTED / IN_PROGRESS / COMPLETED). */
  createdWorkStatus?: CreatedWorkStatus | null;
  onCreatedWorkStatusChange?: (next: CreatedWorkStatus | null) => void;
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
  selectedBuildingId?: number | null;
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
    onCardClick,
    onMoveToProgress,
    onStatusChange,
    onAddNew,
    selectedCategoryIds = [],
    onCategoryFilterChange,
    createdWorkStatus = null,
    onCreatedWorkStatusChange,
    onDuplicate,
    onArchive,
    canArchive,
    onDelete,
    selectedIds,
    selectedIdSet,
    onToggleSelect,
    selectedStatus,
    selectedBuildingName,
    selectedBuildingId,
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
    const createdInfiniteLoad = useMemo(
      () =>
        hasMoreCreated && loadMoreCreated
          ? {
              hasMore: hasMoreCreated,
              loading: loadingMoreCreated,
              onLoadMore: loadMoreCreated,
            }
          : undefined,
      [hasMoreCreated, loadMoreCreated, loadingMoreCreated],
    );

    const activeInfiniteLoad = useMemo(
      () =>
        hasMoreActive && loadMoreActive
          ? {
              hasMore: hasMoreActive,
              loading: loadingMoreActive,
              onLoadMore: loadMoreActive,
            }
          : undefined,
      [hasMoreActive, loadMoreActive, loadingMoreActive],
    );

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
          .map((c) => (c.name || "").trim().toLowerCase()),
      );

      // BoardWorkItem dagi categoryName bilan solishtiramiz (case-insensitive va trim qilingan holda)
      // Eslatma: boardApi.ts da workCategory -> categoryName ga o'giriladi, lekin ehtiyot shart workCategory ni ham tekshiramiz.
      return created.filter((w) => {
        const catName = w.categoryName || (w as any).workCategory || "";
        return selectedNames.has(catName.trim().toLowerCase());
      });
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

    return (
      <div className="flex h-full min-h-0 flex-col gap-4">
        {/* Barcha ko'rinadigan ustunlar bitta qatorda; ARCHIVED bo'lsa, o'ng tomonda scroll bilan ko'rinadi */}
        <div className="relative min-h-0 flex-1">
          <div className="flex min-h-0 flex-1 gap-4 pb-4">
            {visibleColumns.map(({ status, title, color }) => {
            const displayTitle = columnTitleOverrides?.[status] ?? title;
            const isCreated = status === "CREATED" && !isWarehouseman;
            const works = columnData[status] || [];
            const infiniteLoad =
              status === "CREATED"
                ? createdInfiniteLoad
                : status === "IN_PROGRESS" || status === "FINISHED"
                  ? activeInfiniteLoad
                  : undefined;
            const total = columnTotals[status];
            // Faqat shu ustun API si — tez yuklangan ustun darhol ko‘rinadi
            const isLoading =
              status === "CREATED"
                ? !!createdLoading
                : status === "IN_PROGRESS"
                  ? !!inProgressLoading
                  : status === "FINISHED"
                    ? !!finishedLoading
                    : status === "ARCHIVED"
                      ? !!archivedLoading
                      : false;

            return (
              <KanbanColumn
                key={`${status}-${selectedCategoryIds.join(",")}`}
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
                createdWorkStatus={isCreated ? createdWorkStatus : undefined}
                onCreatedWorkStatusChange={
                  isCreated ? onCreatedWorkStatusChange : undefined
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
                selectedBuildingId={selectedBuildingId}
                searchQuery={searchQuery}
                showArchived={showArchived}
                onShowArchivedChange={onShowArchivedChange}
                isWarehouseman={isWarehouseman}
                infiniteLoad={infiniteLoad}
              />
            );
          })}
          </div>
        </div>
      </div>
    );
  },
);

KanbanBoard.displayName = "KanbanBoard";
