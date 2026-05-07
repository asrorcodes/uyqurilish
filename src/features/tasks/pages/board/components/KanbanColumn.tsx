import {
  memo,
  useCallback,
  useEffect,
  useRef,
  useState,
  type UIEvent,
  type WheelEvent,
} from "react";
import {
  Plus,
  MoreVertical,
  Loader2,
  Archive,
  ChevronDown,
  Check,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { KanbanCard } from "./KanbanCard";
import type { BoardWorkItem, BoardStatus } from "../types";
import type { WorkCategoryItem } from "@/types/categories";
import type { CreatedWorkStatus } from "../api/boardApi";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

/** Pastdan shu masofada keyingi sahifa so‘raladi (prefetch — sekinlik kamayadi) */
const INFINITE_EDGE_PX = 280;
/** Ketma-ket chaqiruvlarni ajratish (ikki marta yuklash oldini) */
const INFINITE_COOLDOWN_MS = 240;

interface KanbanColumnProps {
  status: BoardStatus;
  title: string;
  /** API metadata.total – jami kartochkalar soni (ustun sarlavhasida) */
  total?: number;
  works: BoardWorkItem[];
  categories: WorkCategoryItem[];
  isLoading?: boolean;
  onCardClick?: (work: BoardWorkItem) => void;
  onAddNew?: () => void;
  onDrop?: (
    work: BoardWorkItem,
    newStatus: BoardStatus,
    insertIndex?: number,
  ) => void;
  canDrop?: boolean;
  selectedCategoryIds?: number[];
  onCategoryFilterChange?: (categoryIds: number[]) => void;
  /** Faqat CREATED ustuni uchun: progress bo‘yicha server filtri. */
  createdWorkStatus?: CreatedWorkStatus | null;
  onCreatedWorkStatusChange?: (next: CreatedWorkStatus | null) => void;
  onDuplicate?: (work: BoardWorkItem) => void;
  onArchive?: (work: BoardWorkItem) => void;
  canArchive?: (work: BoardWorkItem) => boolean;
  onDelete?: (work: BoardWorkItem) => void;
  color?: string;
  selectedIds?: number[];
  /** Bo‘lsa, kartada tanlanganlik `selectedIdSet.has(id)` bilan (tezroq); yo‘q bo‘lsa `selectedIds?.includes(id)` */
  selectedIdSet?: ReadonlySet<number>;
  onToggleSelect?: (work: BoardWorkItem, selected: boolean) => void;
  selectedStatus?: BoardStatus | null;
  selectedBuildingName?: string | null;
  selectedBuildingId?: number | null;
  searchQuery?: string;
  showArchived?: boolean;
  onShowArchivedChange?: (show: boolean) => void;
  /** WAREHOUSEMAN uchun CREATED ustunining maxsus UI (+ tugma, category filter) yashirilsin */
  isWarehouseman?: boolean;
  /** Keyingi sahifa — faqat ustun ichida scroll / g‘ildirak (avto zanjir yo‘q) */
  infiniteLoad?: {
    hasMore: boolean;
    loading: boolean;
    onLoadMore: () => void;
  };
}

export const KanbanColumn = memo(
  ({
    status,
    title,
    total,
    works,
    categories,
    isLoading,
    onCardClick,
    onAddNew,
    onDrop,
    canDrop = false,
    selectedCategoryIds = [],
    onCategoryFilterChange,
    createdWorkStatus = null,
    onCreatedWorkStatusChange,
    onDuplicate,
    onArchive,
    canArchive,
    onDelete,
    color,
    selectedIds,
    selectedIdSet,
    onToggleSelect,
    selectedStatus,
    selectedBuildingName,
    selectedBuildingId,
    searchQuery,
    showArchived = false,
    onShowArchivedChange,
    isWarehouseman = false,
    infiniteLoad,
  }: KanbanColumnProps) => {
    const { user } = useAuthStore();
    const roles = (user?.roles ?? []).map((r) => String(r).toUpperCase());
    const isForeman = roles.includes("FOREMAN");
    const isAdmin = roles.includes("ADMIN");
    const containerRef = useRef<HTMLDivElement>(null);
    const userScrolledInColumnRef = useRef(false);
    const lastInfiniteLoadAtRef = useRef(0);
    const dragOverRafRef = useRef<number | null>(null);
    const pendingClientYRef = useRef(0);
    const lastInsertIndexRef = useRef<number | null>(null);
    const lastGhostHeightRef = useRef<number | null>(null);
    const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
    const [draggedWorkId, setDraggedWorkId] = useState<number | null>(null);
    const [ghostHeight, setGhostHeight] = useState<number | null>(null);
    const [filterOpen, setFilterOpen] = useState(false);
    const [workStatusOpen, setWorkStatusOpen] = useState(false);

    const handleDragOver = useCallback(
      (e: React.DragEvent) => {
        if (!canDrop) return;

        // Olib kelinayotgan kartочканинг статусини текшимиз:
        // Агар бу колонка CREATED бўлса ва dragged.status !== 'CREATED' бўлса,
        // умуман drop'га рухсат бермаймиз (highlight ҳам чиқмайди).
        const rawForStatus = e.dataTransfer.getData("application/json");
        if (rawForStatus) {
          try {
            const draggedWork = JSON.parse(rawForStatus) as BoardWorkItem;
            if (status === "CREATED" && draggedWork.status !== "CREATED") {
              return;
            }
          } catch {
            const workIdStr = e.dataTransfer.getData("workId");
            if (status === "CREATED" && workIdStr) {
              const w = works.find((w) => w.id === Number(workIdStr));
              if (w && w.status !== "CREATED") {
                return;
              }
            }
          }
        }

        e.preventDefault();
        e.stopPropagation();

        const container = containerRef.current;
        if (!container) return;

        // Get the dragged work ID
        const raw = e.dataTransfer.getData("application/json");
        let workId: number | null = null;
        try {
          const work = JSON.parse(raw) as BoardWorkItem;
          workId = work.id;
          setDraggedWorkId(workId);
        } catch {
          const workIdStr = e.dataTransfer.getData("workId");
          if (workIdStr) {
            workId = Number(workIdStr);
            setDraggedWorkId(workId);
          }
        }

        pendingClientYRef.current = e.clientY;

        // Bir frame ichida bitta layout o‘qish — har mousemove da forced reflow kamayadi
        if (dragOverRafRef.current !== null) return;
        dragOverRafRef.current = requestAnimationFrame(() => {
          dragOverRafRef.current = null;
          const clientY = pendingClientYRef.current;
          const el = containerRef.current;
          if (!el) return;

          const cards = Array.from(el.querySelectorAll("[data-card-index]"));
          let insertIndex = cards.length;

          for (let i = 0; i < cards.length; i++) {
            const card = cards[i] as HTMLElement;
            const rect = card.getBoundingClientRect();
            const cardMiddle = rect.top + rect.height / 2;

            if (clientY < cardMiddle) {
              insertIndex = i;
              break;
            }
          }

          let nextGhost: number | null = null;
          if (cards.length > 0) {
            const refCardEl =
              insertIndex < cards.length
                ? (cards[insertIndex] as HTMLElement)
                : (cards[cards.length - 1] as HTMLElement);
            nextGhost = refCardEl.getBoundingClientRect().height;
          }

          if (insertIndex !== lastInsertIndexRef.current) {
            lastInsertIndexRef.current = insertIndex;
            setDragOverIndex(insertIndex);
          }
          if (nextGhost !== lastGhostHeightRef.current) {
            lastGhostHeightRef.current = nextGhost;
            setGhostHeight(nextGhost);
          }
        });
      },
      [canDrop, status, works],
    );

    const handleDragLeave = useCallback((e: React.DragEvent) => {
      // Only clear if we're leaving the container, not just moving between children
      const container = containerRef.current;
      if (!container) return;

      const rect = container.getBoundingClientRect();
      const x = e.clientX;
      const y = e.clientY;

      if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
        if (dragOverRafRef.current !== null) {
          cancelAnimationFrame(dragOverRafRef.current);
          dragOverRafRef.current = null;
        }
        lastInsertIndexRef.current = null;
        lastGhostHeightRef.current = null;
        setDragOverIndex(null);
        setDraggedWorkId(null);
        setGhostHeight(null);
      }
    }, []);

    const handleDrop = useCallback(
      (e: React.DragEvent) => {
        e.preventDefault();
        e.stopPropagation();

        if (dragOverRafRef.current !== null) {
          cancelAnimationFrame(dragOverRafRef.current);
          dragOverRafRef.current = null;
        }

        lastInsertIndexRef.current = null;
        lastGhostHeightRef.current = null;
        setDragOverIndex(null);
        setDraggedWorkId(null);
        setGhostHeight(null);

        if (!canDrop || !onDrop) return;

        const raw = e.dataTransfer.getData("application/json");
        if (!raw) return;

        try {
          const work = JSON.parse(raw) as BoardWorkItem;

          // IN_PROGRESS/FINISHED -> CREATED: drop'ni блоклаймиз
          if (status === "CREATED" && work.status !== "CREATED") {
            return;
          }

          const insertIndex =
            dragOverIndex !== null ? dragOverIndex : undefined;

          // If dropping in the same column, pass insertIndex for reordering
          if (work.status === status) {
            onDrop(work, status, insertIndex);
          } else {
            onDrop(work, status);
          }
        } catch {
          const workId = e.dataTransfer.getData("workId");
          const work = works.find((w) => w.id === Number(workId));
          if (!work) return;

          // IN_PROGRESS/FINISHED -> CREATED: block
          if (status === "CREATED" && work.status !== "CREATED") {
            return;
          }

          const insertIndex =
            dragOverIndex !== null ? dragOverIndex : undefined;
          if (work.status === status) {
            onDrop(work, status, insertIndex);
          } else {
            onDrop(work, status);
          }
        }
      },
      [canDrop, onDrop, works, status, dragOverIndex],
    );

    const handleDragStart = useCallback(
      (e: React.DragEvent, work: BoardWorkItem) => {
        e.dataTransfer.setData("workId", String(work.id));
        e.dataTransfer.setData("application/json", JSON.stringify(work));
        e.dataTransfer.effectAllowed = "move";
        setDraggedWorkId(work.id);

        // Drag start'da karta elementiga dragging atributини қўшамиз (визуал эффект учун)
        const target = e.currentTarget as HTMLElement;
        requestAnimationFrame(() => {
          target
            .querySelector("[data-dragging]")
            ?.setAttribute("data-dragging", "true");
        });
      },
      [],
    );

    const handleDragEnd = useCallback((e: React.DragEvent) => {
      if (dragOverRafRef.current !== null) {
        cancelAnimationFrame(dragOverRafRef.current);
        dragOverRafRef.current = null;
      }
      lastInsertIndexRef.current = null;
      lastGhostHeightRef.current = null;
      setDragOverIndex(null);
      setDraggedWorkId(null);
      setGhostHeight(null);
      const target = e.currentTarget as HTMLElement;
      target
        .querySelector("[data-dragging]")
        ?.setAttribute("data-dragging", "false");
      document.querySelectorAll('[data-dragging="true"]').forEach((el) => {
        el.setAttribute("data-dragging", "false");
      });
    }, []);

    useEffect(() => {
      const onDocumentDragEnd = () => {
        if (dragOverRafRef.current !== null) {
          cancelAnimationFrame(dragOverRafRef.current);
          dragOverRafRef.current = null;
        }
        lastInsertIndexRef.current = null;
        lastGhostHeightRef.current = null;
        setDragOverIndex(null);
        setDraggedWorkId(null);
        setGhostHeight(null);
        document.querySelectorAll('[data-dragging="true"]').forEach((el) => {
          el.setAttribute("data-dragging", "false");
        });
      };
      document.addEventListener("dragend", onDocumentDragEnd);
      return () => document.removeEventListener("dragend", onDocumentDragEnd);
    }, []);

    useEffect(() => {
      return () => {
        if (dragOverRafRef.current !== null) {
          cancelAnimationFrame(dragOverRafRef.current);
        }
      };
    }, []);

    useEffect(() => {
      userScrolledInColumnRef.current = false;
    }, [status]);

    /** Scroll bar yo‘q bo‘lsa ham pastga g‘ildirak — keyingi sahifa (cooldown) */
    const handleColumnWheel = useCallback(
      (e: WheelEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        userScrolledInColumnRef.current = true;
        if (!infiniteLoad?.hasMore || !infiniteLoad.onLoadMore) return;
        if (infiniteLoad.loading) return;
        if (e.deltaY <= 0) return;
        const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
        const noOverflow = el.scrollHeight <= el.clientHeight + 12;
        if (!noOverflow && distance > INFINITE_EDGE_PX) return;
        const now = Date.now();
        if (now - lastInfiniteLoadAtRef.current < INFINITE_COOLDOWN_MS) return;
        lastInfiniteLoadAtRef.current = now;
        infiniteLoad.onLoadMore();
      },
      [infiniteLoad?.hasMore, infiniteLoad?.loading, infiniteLoad?.onLoadMore],
    );

    const handleColumnScroll = useCallback(
      (e: UIEvent<HTMLDivElement>) => {
        const el = e.currentTarget;
        if (el.scrollTop > 0) userScrolledInColumnRef.current = true;
        if (!infiniteLoad?.hasMore || !infiniteLoad.onLoadMore) return;
        if (infiniteLoad.loading) return;
        if (!userScrolledInColumnRef.current) return;
        const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
        if (distance > INFINITE_EDGE_PX) return;
        const now = Date.now();
        if (now - lastInfiniteLoadAtRef.current < INFINITE_COOLDOWN_MS) return;
        lastInfiniteLoadAtRef.current = now;
        infiniteLoad.onLoadMore();
      },
      [infiniteLoad?.hasMore, infiniteLoad?.loading, infiniteLoad?.onLoadMore],
    );

    return (
      <div
        className="flex min-h-0 min-w-[320px] flex-1 flex-col"
        aria-label={title}
      >
        {/* Column header */}
        <div className="flex items-center justify-between mb-3 px-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[13px] font-semibold text-gray-700 tracking-wide uppercase">
              {total != null ? `${title}` : title}
            </h2>
            <span className="inline-flex items-center justify-center rounded-full  text-xs font-semibold min-w-[24px] h-6">
              {total != null ? `(${works.length} / ${total})` : works.length}
            </span>

            {status === "CREATED" && onAddNew && !isWarehouseman && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onAddNew();
                }}
                className="p-1 rounded hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
                title="Янги иш яратиш"
              >
                <Plus className="h-4 w-4" />
              </button>
            )}
          </div>
          <div className="flex items-center gap-2">
            {isLoading && (
              <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-500" />
            )}
            {status === "FINISHED" && onShowArchivedChange && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onShowArchivedChange(!showArchived);
                }}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md transition-colors text-xs font-medium ${
                  showArchived
                    ? "bg-[#635bff] text-white hover:bg-[#5548d9] shadow-sm"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200 border border-gray-300"
                }`}
                title={showArchived ? "Архивни яшириш" : "Архивни кўрсатиш"}
              >
                <Archive className="h-3.5 w-3.5" />
                <span className="whitespace-nowrap">
                  {showArchived ? "Архивни беркитиш" : "Архивни кўриш"}
                </span>
              </button>
            )}
            {status === "CREATED" &&
              !isWarehouseman &&
              onCreatedWorkStatusChange &&
              (() => {
                const options: Array<{
                  value: CreatedWorkStatus | null;
                  label: string;
                  /** Танланганида триггер дотига ёзиладиган ранг. */
                  dotCls: string;
                }> = [
                  {
                    value: null,
                    label: "Барча",
                    dotCls: "bg-gray-300",
                  },
                  {
                    value: "NOT_STARTED",
                    label: "Бошланмаган",
                    dotCls: "bg-gray-700",
                  },
                  {
                    value: "IN_PROGRESS",
                    label: "Жараёнда",
                    dotCls: "bg-amber-500",
                  },
                  {
                    value: "COMPLETED",
                    label: "Якунланган",
                    dotCls: "bg-emerald-500",
                  },
                ];
                const current =
                  options.find(
                    (o) => o.value === (createdWorkStatus ?? null),
                  ) ?? options[0];
                return (
                  <Popover
                    open={workStatusOpen}
                    onOpenChange={setWorkStatusOpen}
                  >
                    <PopoverTrigger asChild>
                      <button
                        type="button"
                        onClick={(e) => e.stopPropagation()}
                        className="ml-1 inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-2.5 py-0.5 text-[11px] font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                        title="Прогресс бўйича фильтр"
                      >
                        <span
                          className={`inline-block h-1.5 w-1.5 rounded-full ${current.dotCls}`}
                        />
                        {/* <span className="text-gray-500">Прогресс:</span> */}
                        <span className="text-gray-800">{current.label}</span>
                        <ChevronDown className="h-3 w-3 text-gray-400" />
                      </button>
                    </PopoverTrigger>
                    <PopoverContent className="w-48 p-1" align="end">
                      {options.map((opt) => {
                        const isActive =
                          (createdWorkStatus ?? null) === opt.value;
                        return (
                          <button
                            key={String(opt.value)}
                            type="button"
                            onClick={() => {
                              onCreatedWorkStatusChange(opt.value);
                              setWorkStatusOpen(false);
                            }}
                            className={`w-full flex items-center gap-2 px-2 py-1.5 rounded text-left text-[12px] transition-colors ${
                              isActive
                                ? "bg-gray-100 text-gray-900"
                                : "text-gray-700 hover:bg-gray-50"
                            }`}
                          >
                            <span
                              className={`inline-block h-2 w-2 rounded-full ${opt.dotCls}`}
                            />
                            <span className="flex-1">{opt.label}</span>
                            {isActive && (
                              <Check className="h-3.5 w-3.5 text-emerald-600" />
                            )}
                          </button>
                        );
                      })}
                    </PopoverContent>
                  </Popover>
                );
              })()}
            {status === "CREATED" &&
              !isWarehouseman &&
              onCategoryFilterChange && (
                <span className="ml-1 inline-flex items-center px-2 py-0.5 l  text-[11px] text-gray-600">
                  {selectedCategoryIds.length === 0
                    ? ""
                    : selectedCategoryIds.length === 1
                      ? ` ${
                          categories.find(
                            (c) => c.id === selectedCategoryIds[0],
                          )?.name ?? ""
                        }`
                      : ` ${selectedCategoryIds.length} та`}
                </span>
              )}
            {status === "CREATED" &&
              !isWarehouseman &&
              onCategoryFilterChange && (
                <Popover open={filterOpen} onOpenChange={setFilterOpen}>
                  <PopoverTrigger asChild>
                    <button
                      className="p-1.5 rounded hover:bg-gray-100 transition-colors text-gray-500 hover:text-gray-700"
                      onClick={(e) => {
                        e.stopPropagation();
                      }}
                    >
                      <MoreVertical className="h-4 w-4" />
                    </button>
                  </PopoverTrigger>
                  <PopoverContent className="w-64 p-0" align="end">
                    <div className="p-3 border-b">
                      <h3 className="text-sm font-semibold text-gray-900">
                        Категориялар филтри
                      </h3>
                    </div>
                    <div className="max-h-[300px] overflow-y-auto overscroll-contain">
                      {categories.map((category) => {
                        // selectedCategoryIds bo'sh bo'lsa, UI'da hech biri tanlanmagan bo'lib ko'rinadi,
                        // lekin KanbanBoard ichida filter qo'llanmaydi (hamma ko'rinadi)
                        const isSelected = selectedCategoryIds.includes(
                          category.id,
                        );
                        return (
                          <button
                            key={category.id}
                            onClick={() => {
                              // Oddiy toggle: bor bo'lsa olib tashlaymiz, bo'lmasa qo'shamiz
                              const newIds = isSelected
                                ? selectedCategoryIds.filter(
                                    (id) => id !== category.id,
                                  )
                                : [...selectedCategoryIds, category.id];
                              onCategoryFilterChange(newIds);
                            }}
                            className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-gray-50 transition-colors text-left"
                          >
                            <div className="flex items-center gap-2 flex-1">
                              {isSelected ? (
                                <div className="w-4 h-4 bg-blue-600 rounded flex items-center justify-center flex-shrink-0">
                                  <svg
                                    className="w-3 h-3 text-white"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                    stroke="currentColor"
                                  >
                                    <path
                                      strokeLinecap="round"
                                      strokeLinejoin="round"
                                      strokeWidth={3}
                                      d="M5 13l4 4L19 7"
                                    />
                                  </svg>
                                </div>
                              ) : (
                                <div className="w-4 h-4 border-2 border-gray-300 rounded flex-shrink-0" />
                              )}
                              <span className="text-sm text-gray-700">
                                {category.name}
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                    {selectedCategoryIds.length > 0 && (
                      <div className="p-3 border-t">
                        <button
                          onClick={() => {
                            // "Тозалаш" bosilganda: filterlarni tozalash (bo'sh massiv)
                            onCategoryFilterChange([]);
                          }}
                          className="w-full text-sm text-blue-600 hover:text-blue-700 font-medium"
                        >
                          Тозалаш
                        </button>
                      </div>
                    )}
                  </PopoverContent>
                </Popover>
              )}
          </div>
        </div>

        {/* Cards container (drop zone) */}
        <div
          ref={containerRef}
          className={`
          flex-1 rounded-2xl border px-1 py-1 space-y-[2px] overflow-y-auto transition-all border-dashed ${color}
        `}
          onDragOver={canDrop ? handleDragOver : undefined}
          onDragLeave={canDrop ? handleDragLeave : undefined}
          onDrop={canDrop ? handleDrop : undefined}
          onScroll={infiniteLoad ? handleColumnScroll : undefined}
          onWheel={infiniteLoad ? handleColumnWheel : undefined}
        >
          {/* Empty / loading states */}
          {works.length === 0 && dragOverIndex === null && (
            <div className="flex items-center justify-center py-6">
              {isLoading ? (
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Loader2 className="h-3.5 w-3.5 animate-spin text-blue-500" />
                  <span>Юкланмоқда...</span>
                </div>
              ) : (
                <span className="text-xs text-gray-400">
                  Маʼlumot мавжуд эмас
                </span>
              )}
            </div>
          )}

          {works.map((work, index) => (
            <div key={work.id} className="relative">
              {/* Drop indicator - ghost card (before card) */}
              {dragOverIndex === index && draggedWorkId !== work.id && (
                <div
                  className="mb-2 mx-1 rounded-xl border border-blue-300 bg-blue-50/60 p-3 animate-pulse flex flex-col justify-between"
                  style={{ height: ghostHeight ?? 96 }}
                >
                  <div className="h-3 w-32 bg-blue-200 rounded" />
                  <div className="h-2 w-40 bg-blue-100 rounded" />
                  <div className="h-2 w-24 bg-blue-100 rounded" />
                </div>
              )}

              <div
                data-card-index={index}
                draggable={true}
                onDragStart={(e) => handleDragStart(e, work)}
                onDragEnd={handleDragEnd}
                className={`transition-opacity ${
                  draggedWorkId === work.id ? "opacity-50" : "opacity-100"
                }`}
              >
                {/* isSelected: selectedIdSet bo‘lsa .has() O(1), aks holda massiv .includes() O(tanlov) */}
                <KanbanCard
                  work={work}
                  onCardClick={onCardClick}
                  onDuplicate={onDuplicate}
                  onArchive={onArchive}
                  canArchive={canArchive}
                  onDelete={onDelete}
                  isSelected={
                    selectedIdSet
                      ? selectedIdSet.has(work.id)
                      : (selectedIds?.includes(work.id) ?? false)
                  }
                  onToggleSelect={onToggleSelect}
                  isCheckboxDisabled={
                    (((status === "IN_PROGRESS" || status === "FINISHED") &&
                      Number(work.progress ?? 0) >= 100) ||
                    (selectedStatus !== null &&
                      selectedStatus !== status &&
                      !(
                        (isForeman || isAdmin) &&
                        (selectedStatus === "IN_PROGRESS" ||
                          selectedStatus === "FINISHED") &&
                        (status === "IN_PROGRESS" || status === "FINISHED")
                      )) ||
                    (selectedBuildingName !== null &&
                      selectedBuildingId !== null &&
                      selectedBuildingId !== work.buildingId))
                  }
                  searchQuery={searchQuery}
                />
              </div>
              {/* Drop indicator - ghost card after last card */}
              {dragOverIndex === works.length && index === works.length - 1 && (
                <div
                  className="mt-2 mx-1 rounded-xl border border-blue-300 bg-blue-50/60 p-3 animate-pulse flex flex-col justify-between"
                  style={{ height: ghostHeight ?? 96 }}
                >
                  <div className="h-3 w-32 bg-blue-200 rounded" />
                  <div className="h-2 w-40 bg-blue-100 rounded" />
                  <div className="h-2 w-24 bg-blue-100 rounded" />
                </div>
              )}
            </div>
          ))}

          {/* Drop indicator - ghost card when column is empty */}
          {works.length === 0 && dragOverIndex === 0 && (
            <div
              className="mx-1 rounded-xl border border-blue-300 bg-blue-50/60 p-3 animate-pulse flex flex-col justify-between"
              style={{ height: ghostHeight ?? 96 }}
            >
              <div className="h-3 w-32 bg-blue-200 rounded" />
              <div className="h-2 w-40 bg-blue-100 rounded" />
              <div className="h-2 w-24 bg-blue-100 rounded" />
            </div>
          )}

          {infiniteLoad?.loading ? (
            <div className="py-2 text-center text-xs text-muted-foreground">
              Юкланмоқда…
            </div>
          ) : null}
        </div>

        {/* Add new button */}
      </div>
    );
  },
);

KanbanColumn.displayName = "KanbanColumn";
