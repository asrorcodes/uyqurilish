import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Download, Upload, Plus, Settings2, Calendar } from "lucide-react";
import { STATUS_OPTIONS } from "../utils/statusUtils";
import { TablePagination } from "@/components/common/table-pagination";
import { MultiSelectEditableCombobox } from "@/components/common/multi-select-editable-combobox";
import { WorkCategoryMultiSelectField } from "@/components/common/work-categories";
import { EditableCombobox } from "@/components/common/editable-combobox";
import { useState, useMemo, memo } from "react";

interface WorkPlanFiltersProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  selectedBuilding: string[];
  onBuildingChange: (value: string[]) => void;
  selectedSection: string[];
  onSectionChange: (value: string[]) => void;
  selectedCategory: string[];
  onCategoryChange: (value: string[]) => void;
  selectedStatus: string[];
  onStatusChange: (value: string[]) => void;
  filterFrom: string;
  onFilterFromChange: (value: string) => void;
  filterTo: string;
  onFilterToChange: (value: string) => void;
  buildings: any[];
  buildingSection: any[];
  categoriesAll: any[];
  categoriesHasMore?: boolean;
  categoriesLoadingMore?: boolean;
  onCategoriesLoadMore?: () => void;
  onCategorySearchChange?: (value: string) => void;
  onImportClick: () => void;
  onExportClick: () => void;
  onAddNewClick: () => void;
  onColumnSettingsClick: () => void;
  canModify: boolean;
  /** Infinite scroll: pagination o'rniga "Ko'rsatilmoqda: X / total" */
  useInfiniteScroll?: boolean;
  displayedCount?: number;
  total: number;
  pageSize?: number;
  page?: number;
  handlePageChange?: (page: number) => void;
  handlePageSizeChange?: (size: number) => void;
  hideBuildingFilter?: boolean;
  hideSectionFilter?: boolean;
}

const WorkPlanFiltersInner = ({
  searchText,
  onSearchChange,
  selectedBuilding,
  onBuildingChange,
  selectedSection,
  onSectionChange,
  selectedCategory,
  onCategoryChange,
  selectedStatus,
  onStatusChange,
  filterFrom,
  onFilterFromChange,
  filterTo,
  onFilterToChange,
  buildings,
  buildingSection,
  categoriesAll,
  categoriesHasMore = false,
  categoriesLoadingMore = false,
  onCategoriesLoadMore,
  onCategorySearchChange,
  onImportClick,
  onExportClick,
  onAddNewClick,
  onColumnSettingsClick,
  canModify,
  useInfiniteScroll = false,
  displayedCount = 0,
  total,
  pageSize = 20,
  page = 0,
  handlePageChange,
  handlePageSizeChange,
  hideBuildingFilter = false,
  hideSectionFilter = false,
}: WorkPlanFiltersProps) => {
  const [dateRangeOpen, setDateRangeOpen] = useState(false);
  const maxDate = useMemo(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  }, []);

  // Date range display text
  const dateRangeDisplay = useMemo(() => {
    if (filterFrom && filterTo) {
      return `${filterFrom} - ${filterTo}`;
    }
    if (filterFrom) {
      return `${filterFrom} дан`;
    }
    if (filterTo) {
      return `${filterTo} гача`;
    }
    return "Сана";
  }, [filterFrom, filterTo]);

  // Prepare options for multi-select
  const buildingOptions = useMemo(
    () =>
      buildings.map((building: any) => ({
        label: building.name,
        value: String(building.id),
      })),
    [buildings],
  );

  const sectionOptions = useMemo(
    () =>
      buildingSection.map((section: any) => ({
        label: section.name,
        value: String(section.id),
      })),
    [buildingSection],
  );

  const statusOptions = useMemo(
    () =>
      STATUS_OPTIONS.map((status) => ({
        label: status.label,
        value: status.value,
      })),
    [],
  );

  return (
    <div className="flex items-center w-full">
      <div className="w-full flex items-center justify-start gap-2 px-2 z-50 bg-white">
        <Input
          placeholder="Қидириш..."
          value={searchText}
          onChange={(e) => onSearchChange(e.target.value)}
          className="min-w-[150px] max-w-[300px]"
        />

        {!hideBuildingFilter && (
          <div className="w-[130px]">
            <EditableCombobox
              value={selectedBuilding[0] || ""}
              options={buildingOptions}
              onChange={(val) => onBuildingChange(val ? [val] : [])}
              placeholder="Объект"
              searchPlaceholder="Қидириш..."
              emptyMessage="Натижа топилмади"
              allowCustomValue={false}
            />
          </div>
        )}

        {!hideSectionFilter && (
          <div className="w-[130px]">
            <MultiSelectEditableCombobox
              values={selectedSection}
              options={sectionOptions}
              onChange={onSectionChange}
              placeholder="Бўлим"
              searchPlaceholder="Қидириш..."
              emptyMessage="Натижа топилмади"
              allowCustomValue={false}
            />
          </div>
        )}

        <WorkCategoryMultiSelectField
          className="w-[130px]"
          values={selectedCategory}
          onChange={onCategoryChange}
          categories={categoriesAll}
          hasMore={Boolean(categoriesHasMore)}
          isLoadingMore={categoriesLoadingMore ?? false}
          onLoadMore={onCategoriesLoadMore ?? (() => {})}
          onSearchChange={onCategorySearchChange}
          placeholder="Категория"
        />

        <div className="w-[110px]">
          <MultiSelectEditableCombobox
            values={selectedStatus}
            options={statusOptions}
            onChange={onStatusChange}
            placeholder="Статус"
            searchPlaceholder="Қидириш..."
            emptyMessage="Натижа топилмади"
            allowCustomValue={false}
          />
        </div>

        <Popover open={dateRangeOpen} onOpenChange={setDateRangeOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              className="h-9 text-xs flex items-center gap-1 w-[90px]"
            >
              <Calendar className="h-3 w-3 text-gray-400" />
              <span className="truncate text-xs">{dateRangeDisplay}</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-auto p-4" align="start">
            <div className="flex flex-col gap-3">
              <div className="flex items-center gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Дан</label>
                  <Input
                    type="date"
                    value={filterFrom}
                    max={filterTo || maxDate}
                    onChange={(e) => onFilterFromChange(e.target.value)}
                    className="h-9 text-xs w-[150px]"
                  />
                </div>
                <span className="text-gray-400 mt-6">-</span>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Гача</label>
                  <Input
                    type="date"
                    value={filterTo}
                    max={maxDate}
                    onChange={(e) => onFilterToChange(e.target.value)}
                    className="h-9 text-xs w-[150px]"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onFilterFromChange("");
                    onFilterToChange("");
                    setDateRangeOpen(false);
                  }}
                  className="h-8 text-xs"
                >
                  Тозалаш
                </Button>
                <Button
                  size="sm"
                  onClick={() => setDateRangeOpen(false)}
                  className="h-8 text-xs bg-[#635bff] hover:bg-[#7200e0] text-white"
                >
                  Тасдиқлаш
                </Button>
              </div>
            </div>
          </PopoverContent>
        </Popover>

        <Button
          variant="outline"
          size="sm"
          onClick={onImportClick}
          disabled={!canModify}
          className="h-9 px-2 flex items-center gap-1"
        >
          <Upload className="h-4 w-4" />
          Импорт
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onExportClick}
          className="h-9 px-2 flex items-center gap-1"
        >
          <Download className="h-4 w-4" />
          Экспорт
        </Button>

        <Button
          variant="outline"
          size="sm"
          onClick={onColumnSettingsClick}
          className="h-9 px-2 flex items-center gap-1"
        >
          <Settings2 size={14} />
          <span className="text-xs">Устунлар</span>
        </Button>

        <Button
          size="sm"
          onClick={onAddNewClick}
          style={{ backgroundColor: "#635bff" }}
          className="hover:opacity-90 text-white h-9 px-2"
          disabled={!canModify}
        >
          <Plus className="h-4 w-4 mr-1" />
          <span className="text-xs">Янги иш</span>
        </Button>

        {useInfiniteScroll ? (
          <div className="text-sm text-gray-600 flex items-center h-9">
            <span className="font-semibold text-gray-900 mx-1">
              {displayedCount}
            </span>
            / <span className="font-semibold text-gray-900 ml-1">{total}</span>
          </div>
        ) : (
          <TablePagination
            page={page}
            size={pageSize}
            total={total}
            onPageChange={handlePageChange ?? (() => {})}
            onSizeChange={handlePageSizeChange ?? (() => {})}
          />
        )}
      </div>
    </div>
  );
};

export const WorkPlanFilters = memo(WorkPlanFiltersInner);
