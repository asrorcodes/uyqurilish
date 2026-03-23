import { Search, X, Calendar, Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { MultiSelectEditableCombobox } from "@/components/common/MultiSelectEditableCombobox";
import { useState } from "react";

interface InventarTarixiFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  filterBuildingIds: number[];
  onFilterBuildingIdsChange: (values: number[]) => void;
  filterFrom: string;
  onFilterFromChange: (value: string) => void;
  filterTo: string;
  onFilterToChange: (value: string) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
  buildings: Array<{ id: number; name: string }>;
  onImportExcelClick?: () => void;
  onExportExcelClick?: () => void;
}

export const InventarTarixiFilters = ({
  search,
  onSearchChange,
  filterBuildingIds,
  onFilterBuildingIdsChange,
  filterFrom,
  onFilterFromChange,
  filterTo,
  onFilterToChange,
  onClearFilters,
  hasActiveFilters,
  buildings,
  onImportExcelClick,
  onExportExcelClick,
}: InventarTarixiFiltersProps) => {
  const [dateRangeOpen, setDateRangeOpen] = useState(false);

  const formatDate = (d: string) => {
    if (!d) return "";
    return new Date(d).toLocaleDateString("uz-UZ", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });
  };

  const dateRangeDisplay =
    filterFrom && filterTo
      ? `${formatDate(filterFrom)} - ${formatDate(filterTo)}`
      : filterFrom
        ? `${formatDate(filterFrom)} - ...`
        : filterTo
          ? `... - ${formatDate(filterTo)}`
          : "Сана";

  return (
    <div className="bg-white border-b shadow-sm pb-1">
      <div className="px-1">
        <div className="flex items-center gap-2 overflow-x-auto">
          {/* Search */}
          <div className="relative flex-shrink-0" style={{ minWidth: "170px" }}>
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={18}
            />
            <Input
              placeholder="Қидириш..."
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10 h-9 border-gray-300 focus:border-[#635bff] text-sm"
            />
          </div>

          {/* Date Range */}
          <Popover open={dateRangeOpen} onOpenChange={setDateRangeOpen}>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className="h-9 text-xs flex items-center gap-2 flex-shrink-0"
                style={{ minWidth: "100px" }}
              >
                <Calendar className="h-4 w-4 text-gray-400" />
                <span className="truncate">{dateRangeDisplay}</span>
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-4" align="start">
              <div className="flex items-end gap-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Дан</label>
                  <Input
                    type="date"
                    value={filterFrom}
                    onChange={(e) => onFilterFromChange(e.target.value)}
                    className="h-9 text-xs w-[150px]"
                  />
                </div>
                <span className="text-gray-400 mb-2.5">-</span>
                <div className="flex flex-col gap-1">
                  <label className="text-xs text-gray-500">Гача</label>
                  <Input
                    type="date"
                    value={filterTo}
                    onChange={(e) => onFilterToChange(e.target.value)}
                    className="h-9 text-xs w-[150px]"
                  />
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    onFilterFromChange("");
                    onFilterToChange("");
                    setDateRangeOpen(false);
                  }}
                  className="h-9 text-xs mb-0.5"
                >
                  Тозалаш
                </Button>
              </div>
            </PopoverContent>
          </Popover>

          {/* Building (Объект) Filter */}
          <div className="w-[140px] flex-shrink-0">
            <MultiSelectEditableCombobox
              values={filterBuildingIds.map(String)}
              options={buildings.map((b) => ({
                label: b.name,
                value: String(b.id),
              }))}
              onChange={(values) =>
                onFilterBuildingIdsChange(values.map(Number))
              }
              placeholder="Объект"
              searchPlaceholder="Объект қидириш..."
              allowCustomValue={false}
            />
          </div>

          {/* Clear Filters */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="h-9 text-gray-600 hover:text-gray-900 flex-shrink-0"
            >
              <X size={16} />
            </Button>
          )}

          {/* Spacer */}
          <div className="flex-1" />

          {/* Import Excel Button */}
          {onImportExcelClick && (
            <Button
              variant="outline"
              onClick={onImportExcelClick}
              className="flex items-center gap-2 h-9 px-4 shadow-sm flex-shrink-0 text-[#635bff] border-[#635bff] hover:bg-blue-50"
            >
              <Upload size={18} />
              <span className="hidden sm:inline">Excel импорт</span>
            </Button>
          )}

          {/* Export Excel Button */}
          {onExportExcelClick && (
            <Button
              variant="outline"
              onClick={onExportExcelClick}
              className="flex items-center gap-2 h-9 px-4 shadow-sm flex-shrink-0 text-[#107c10] border-[#107c10] hover:bg-green-50"
            >
              <Upload size={18} className="rotate-180" />
              <span className="hidden sm:inline">Excel экспорт</span>
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
