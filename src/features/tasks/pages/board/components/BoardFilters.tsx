import { memo, useCallback, useMemo, useState, useEffect, useRef } from "react";
import { Search, LayoutGrid, Table2, RefreshCw, X } from "lucide-react";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import type { BoardFilters as BoardFiltersType } from "../types";
import { MultiSelectEditableCombobox } from "@/components/common/multi-select-editable-combobox";
import { WorkCategoryBoardMultiFilter } from "@/components/common/work-categories";
import { useBrigadirsQuery } from "../hooks/useBoardFilters";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSectionV1 } from "@/hooks/common/useBuildingSection";
import { useDebounce } from "@/hooks/useDebounce";

export type ViewMode = "board" | "table";

interface BoardFiltersProps {
  filters: BoardFiltersType;
  onFiltersChange: (filters: BoardFiltersType) => void;
  viewMode?: ViewMode;
  onViewModeChange?: (mode: ViewMode) => void;
  onRefresh?: () => void; // Refresh callback
  isRefreshing?: boolean; // Refresh loading state
}

export const BoardFilters = memo(
  ({
    filters,
    onFiltersChange,
    viewMode = "board",
    onViewModeChange,
    onRefresh,
    isRefreshing = false,
  }: BoardFiltersProps) => {
    const { user } = useAuthStore();
    const isWarehouseman = user?.roles?.includes("WAREHOUSEMAN");
    const isPTO = user?.roles?.includes("PTO");

    // Local search state for immediate UI feedback
    const [localSearch, setLocalSearch] = useState(filters.search || "");

    // Sync local search with filters when filters.search changes externally
    useEffect(() => {
      setLocalSearch(filters.search || "");
    }, [filters.search]);

    const filtersRef = useRef(filters);
    filtersRef.current = filters;
    const debouncedSearch = useDebounce(localSearch, 350);

    // Debounced search update
    useEffect(() => {
      const currentSearch = filtersRef.current.search || "";
      if (debouncedSearch === currentSearch) return;
      onFiltersChange({
        ...filtersRef.current,
        search: debouncedSearch || undefined,
      });
    }, [debouncedSearch, onFiltersChange]);

    const maxDate = useMemo(() => {
      const date = new Date();
      date.setMonth(date.getMonth() + 6);
      return date.toISOString().split("T")[0];
    }, []);

    const hasActiveFilters = useMemo(() => {
      const searchActive = localSearch.trim().length > 0;
      const buildingActive = (filters.buildingIds?.length ?? 0) > 0;
      const buildingSectionActive =
        (filters.buildingSectionIds?.length ?? 0) > 0;
      const workCategoryActive = (filters.workCategoryIds?.length ?? 0) > 0;
      const categoryActive = (filters.categoryIds?.length ?? 0) > 0;
      const bossActive = (filters.bossId?.length ?? 0) > 0;
      const startActive = Boolean(filters.startDate);
      const endActive = Boolean(filters.endDate);

      return (
        searchActive ||
        buildingActive ||
        buildingSectionActive ||
        workCategoryActive ||
        categoryActive ||
        bossActive ||
        startActive ||
        endActive
      );
    }, [localSearch, filters]);

    const handleClearFilters = useCallback(() => {
      setLocalSearch("");
      onFiltersChange({
        ...filters,
        search: undefined,
        buildingIds: [],
        buildingSectionIds: [],
        workCategoryIds: [],
        categoryIds: [],
        bossId: [],
        startDate: null,
        endDate: null,
      });
    }, [filters, onFiltersChange]);

    // React Query hooks
    const { buildings, loading: buildingsLoading } = useUserBuildings();

    const singleBuildingId = useMemo(() => {
      const bIds = filters.buildingIds || [];
      if (bIds.length === 1 && bIds[0] !== "__ALL__") {
        return Number(bIds[0]);
      }
      return null;
    }, [filters.buildingIds]);

    const { buildingSection: sections, loading: sectionsLoading } =
      useBuildingSectionV1(singleBuildingId ?? undefined);

    const { data: brigadirs = [] } = useBrigadirsQuery(
      undefined,
      isWarehouseman,
    );

    const updateFilter = useCallback(
      <K extends keyof BoardFiltersType>(k: K, v: BoardFiltersType[K]) => {
        onFiltersChange({ ...filters, [k]: v });
      },
      [filters, onFiltersChange],
    );

    // Options for dropdowns - useMemo bilan optimizatsiya
    const buildingOptions = useMemo(
      () => [
        { label: "Барчаси", value: "__ALL__" },
        ...buildings.map((b: { id: number | string; name: string }) => ({
          label: b.name,
          value: String(b.id),
        })),
      ],
      [buildings],
    );

    const sectionOptions = useMemo(
      () => [
        { label: "Барчаси", value: "__ALL__" },
        ...sections.map((s: { id: number | string; name: string }) => ({
          label: s.name,
          value: String(s.id),
        })),
      ],
      [sections],
    );

    const brigadirOptions = useMemo(
      () => [
        { label: "Барчаси", value: "__ALL__" },
        ...(Array.isArray(brigadirs) ? brigadirs : []).map((b) => {
          const row = b as { id?: number | string; fullName?: string; name?: string };
          return {
            value: String(row.id ?? ""),
            label: row.fullName || row.name || "Noma'lum brigadir",
          };
        }),
      ],
      [brigadirs],
    );

    return (
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex flex-wrap items-end gap-3">
          {/* Search */}
          <div className="flex flex-col flex-1 min-w-[200px]">
            <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
              Қидириш
            </label>
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 size-4" />
              <Input
                placeholder="Қидириш..."
                value={localSearch}
                onChange={(e) => setLocalSearch(e.target.value)}
                className="pl-10 pr-10 h-9 text-sm"
              />
            </div>
          </div>

          {/* Obyektlar (bir nechta tanlash mumkin) — PTO uchun yashiriladi, chunki obyekt konteksti BuildingDetailPage orqali beriladi */}
          {!isPTO && (
            <div className="flex flex-col w-[160px] min-w-[160px]">
              <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Объектлар
              </label>
              <MultiSelectEditableCombobox
                values={
                  !filters.buildingIds || filters.buildingIds.length === 0
                    ? ["__ALL__"]
                    : filters.buildingIds
                }
                options={buildingOptions}
                onChange={(vals) => {
                  if (!vals || vals.length === 0) {
                    updateFilter("buildingIds", []);
                    return;
                  }

                  if (vals.includes("__ALL__")) {
                    const hadPrev =
                      !!filters.buildingIds && filters.buildingIds.length > 0;

                    // Agar oldin hech narsa tanlanmagan bo'lsa ([], "Барчаси" default),
                    // foydalanuvchi endi haqiqiy qiymat tanlayapti → '__ALL__'ni olib tashlaymiz.
                    if (!hadPrev) {
                      const clean = vals.filter((v) => v !== "__ALL__");
                      updateFilter("buildingIds", clean);
                      return;
                    }

                    // Agar oldin qiymatlar bor bo'lgan bo'lsa,
                    // foydalanuvchi "Барчаси"ni tanlab, filterni tozalamoqчи.
                    updateFilter("buildingIds", []);
                    return;
                  }

                  // Oddiy holat: massivni to'g'ridan-to'g'ri saqlaymiz
                  updateFilter("buildingIds", vals);
                }}
                placeholder={buildingsLoading ? "Юкланмоқда..." : "Объект"}
                allowCustomValue={false}
              />
            </div>
          )}

          {/* Bo'limlar (bir nechta tanlash mumkin) — PTO uchun yashiriladi */}
          {!isPTO && (
            <div className="flex flex-col w-[160px] min-w-[160px]">
              <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Бўлимлар
              </label>
              <MultiSelectEditableCombobox
                values={
                  !filters.buildingSectionIds ||
                  filters.buildingSectionIds.length === 0
                    ? ["__ALL__"]
                    : filters.buildingSectionIds
                }
                options={sectionOptions}
                onChange={(vals) => {
                  if (!vals || vals.length === 0) {
                    updateFilter("buildingSectionIds", []);
                    return;
                  }

                  if (vals.includes("__ALL__")) {
                    const hadPrev =
                      !!filters.buildingSectionIds &&
                      filters.buildingSectionIds.length > 0;

                    if (!hadPrev) {
                      const clean = vals.filter((v) => v !== "__ALL__");
                      updateFilter("buildingSectionIds", clean);
                      return;
                    }

                    updateFilter("buildingSectionIds", []);
                    return;
                  }

                  updateFilter("buildingSectionIds", vals);
                }}
                placeholder={sectionsLoading ? "Юкланмоқда..." : "Бўлим"}
                allowCustomValue={false}
              />
            </div>
          )}

          {/* Kategoriyalar (bir nechta tanlash mumkin) */}
          <div className="flex flex-col w-[160px] min-w-[160px]">
            <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
              Категориялар
            </label>
            <WorkCategoryBoardMultiFilter
              workCategoryIds={filters.workCategoryIds}
              onWorkCategoryIdsChange={(ids) =>
                updateFilter("workCategoryIds", ids)
              }
            />
          </div>

          {/* Бригадир (bir nechta tanlash mumkin) – jadval rejimida ko'rinmasin */}
          {viewMode !== "table" && (
            <div className="flex flex-col w-[160px] min-w-[160px]">
              <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Биргадирлар
              </label>
              <MultiSelectEditableCombobox
                values={
                  !filters.bossId || filters.bossId.length === 0
                    ? ["__ALL__"]
                    : filters.bossId
                }
                options={brigadirOptions}
                onChange={(vals) => {
                  if (!vals || vals.length === 0) {
                    updateFilter("bossId", []);
                    return;
                  }

                  if (vals.includes("__ALL__")) {
                    const hadPrev =
                      !!filters.bossId && filters.bossId.length > 0;

                    if (!hadPrev) {
                      const clean = vals.filter((v) => v !== "__ALL__");
                      updateFilter("bossId", clean);
                      return;
                    }

                    updateFilter("bossId", []);
                    return;
                  }

                  updateFilter("bossId", vals);
                }}
                placeholder="Биргадир"
                allowCustomValue={false}
              />
            </div>
          )}

          {/* Start Date */}
          <div className="flex flex-col w-[150px] min-w-[150px]">
            <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
              Дан
            </label>
            <Input
              type="date"
              value={filters.startDate || ""}
              max={filters.endDate || maxDate}
              onChange={(e) =>
                updateFilter("startDate", e.target.value || null)
              }
              className="h-9 text-sm"
            />
          </div>

          {/* End Date */}
          <div className="flex flex-col w-[150px] min-w-[150px]">
            <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
              Гача
            </label>
            <Input
              type="date"
              value={filters.endDate || ""}
              max={maxDate}
              onChange={(e) => updateFilter("endDate", e.target.value || null)}
              className="h-9 text-sm"
            />
          </div>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <div className="flex items-center shrink-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={handleClearFilters}
                className="h-9 px-2 text-gray-600 hover:text-gray-900"
                aria-label="Фильтрларни тозалаш"
              >
                <X size={16} />
              </Button>
            </div>
          )}

          {/* Refresh Button */}
          {onRefresh && (
            <div className="flex items-center shrink-0">
              <Button
                variant="outline"
                size="sm"
                onClick={onRefresh}
                disabled={isRefreshing}
                className="h-9 px-4 border-gray-300 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <RefreshCw
                  className={`size-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`}
                />
                <span className="text-sm font-medium">Янгилаш</span>
              </Button>
            </div>
          )}

          {/* View Toggle */}
          {onViewModeChange && !isWarehouseman && (
            <div className="flex items-center gap-1 border border-gray-300 rounded-md p-0.5 bg-gray-50 shrink-0">
              <Button
                variant={viewMode === "board" ? "default" : "ghost"}
                size="sm"
                onClick={() => onViewModeChange("board")}
                className={`h-8 px-3 ${
                  viewMode === "board"
                    ? "bg-[#635bff] text-white hover:bg-[#5548d9]"
                    : "hover:bg-gray-100"
                }`}
              >
                <LayoutGrid className="size-4" />
              </Button>
              <Button
                variant={viewMode === "table" ? "default" : "ghost"}
                size="sm"
                onClick={() => onViewModeChange("table")}
                className={`h-8 px-3 ${
                  viewMode === "table"
                    ? "bg-[#635bff] text-white hover:bg-[#5548d9]"
                    : "hover:bg-gray-100"
                }`}
              >
                <Table2 className="size-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    );
  },
);

BoardFilters.displayName = "BoardFilters";
