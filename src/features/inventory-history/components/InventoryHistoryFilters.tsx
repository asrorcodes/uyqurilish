import { Search, X, Upload, Settings } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useMemo } from "react";
import { MultiSelectEditableCombobox } from "@/components/common/multi-select-editable-combobox";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

interface InventoryHistoryFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  filterBuildingIds: number[];
  onFilterBuildingIdsChange: (values: number[]) => void;
  filterCounterPartyIds: number[];
  onFilterCounterPartyIdsChange: (values: number[]) => void;
  counterparties: Array<{ id: number; name: string }>;
  filterFrom: string;
  onFilterFromChange: (value: string) => void;
  filterTo: string;
  onFilterToChange: (value: string) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
  buildings: Array<{ id: number; name: string }>;
  onImportExcelClick?: () => void;
  onExportExcelClick?: () => void;
  onSettingsClick?: () => void;
}

export const InventoryHistoryFilters = ({
  search,
  onSearchChange,
  filterBuildingIds,
  onFilterBuildingIdsChange,
  filterCounterPartyIds,
  onFilterCounterPartyIdsChange,
  counterparties,
  filterFrom,
  onFilterFromChange,
  filterTo,
  onFilterToChange,
  onClearFilters,
  hasActiveFilters,
  buildings,
  onImportExcelClick,
  onExportExcelClick,
  onSettingsClick,
}: InventoryHistoryFiltersProps) => {
  const { user } = useAuthStore();
  const isAdmin = user?.roles?.includes("ADMIN");
  const isWarehouseman = user?.roles?.includes("WAREHOUSEMAN");
  const maxDate = useMemo(() => {
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    return tomorrow.toISOString().split("T")[0];
  }, []);

  return (
    <div className="bg-white border-b shadow-sm pb-1">
      <div className="px-1">
        <div className="flex items-center gap-2 overflow-x-auto">
          <div className="relative w-full min-w-[200px] max-w-[400px] shrink">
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

          <div className="flex items-center gap-1 shrink-0">
            <Input
              type="date"
              value={filterFrom}
              max={filterTo || maxDate}
              onChange={(e) => onFilterFromChange(e.target.value)}
              className="h-9 text-xs w-[140px]"
              title="Дан"
            />
            <span className="text-gray-400">-</span>
            <Input
              type="date"
              value={filterTo}
              max={maxDate}
              onChange={(e) => onFilterToChange(e.target.value)}
              className="h-9 text-xs w-[140px]"
              title="Гача"
            />
          </div>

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

          {!isWarehouseman && (
            <div className="w-[150px] flex-shrink-0">
              <MultiSelectEditableCombobox
                values={filterCounterPartyIds.map(String)}
                options={counterparties.map((c) => ({
                  label: c.name,
                  value: String(c.id),
                }))}
                onChange={(values) =>
                  onFilterCounterPartyIdsChange(values.map(Number))
                }
                placeholder="Контрагент"
                searchPlaceholder="Контрагент қидириш..."
                allowCustomValue={false}
              />
            </div>
          )}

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

          <div className="flex-1" />
          {isAdmin && onExportExcelClick && (
            <Button
              variant="outline"
              onClick={onImportExcelClick}
              className="flex items-center gap-2 h-9 px-4 shadow-sm flex-shrink-0 text-[#635bff] border-[#635bff] hover:bg-blue-50"
            >
              <Upload size={18} />
              <span className="hidden sm:inline">Excel импорт</span>
            </Button>
          )}
          {isAdmin && onImportExcelClick && (
            <Button
              variant="outline"
              onClick={onExportExcelClick}
              className="flex items-center gap-2 h-9 px-4 shadow-sm flex-shrink-0 text-[#107c10] border-[#107c10] hover:bg-green-50"
            >
              <Upload size={18} className="rotate-180" />
              <span className="hidden sm:inline">Excel экспорт</span>
            </Button>
          )}

          {onSettingsClick && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onSettingsClick}
              className="h-9 px-2 text-gray-600 hover:text-gray-900 flex-shrink-0 ml-2"
              title="Устунларни созлаш"
            >
              <Settings size={18} />
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
