import {
  Search,
  X,
  Plus,
  Calendar,
  Briefcase,
  DollarSign,
  Wrench,
} from "lucide-react";
import { forwardRef, useMemo, useState, memo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@radix-ui/react-popover";
import { MultiSelectEditableCombobox } from "@/components/common/MultiSelectEditableCombobox";
import type { ChiefsHeader } from "../types";

interface ChiefFiltersProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  filterBuildingId: number[] | null;
  onBuildingChange: (value: number[] | null) => void;
  buildings: Array<{ id: number; name: string }>;
  filterJob: string[];
  onJobChange: (value: string[]) => void;
  jobOptions: string[];
  header: ChiefsHeader;
  page: number;
  size: number;
  total: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
  onAddNew: () => void;
  onColumnSettingsClick: () => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
  filterFrom: string;
  onFilterFromChange: (value: string) => void;
  filterTo: string;
  onFilterToChange: (value: string) => void;
}

const fmt = (value: number) =>
  value
    ? value.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })
    : "0";

const ChiefFiltersComponent = forwardRef<HTMLDivElement, ChiefFiltersProps>(
  (
    {
      searchText,
      onSearchChange,
      onBuildingChange,
      filterBuildingId,
      buildings,
      filterJob,
      onJobChange,
      jobOptions,
      header,
      onAddNew,
      onClearFilters,
      hasActiveFilters,
      filterFrom,
      onFilterFromChange,
      filterTo,
      onFilterToChange,
    },
    ref,
  ) => {
    const [dateRangeOpen, setDateRangeOpen] = useState(false);
    const dateRangeDisplay = useMemo(() => {
      if (filterFrom && filterTo) return `${filterFrom} - ${filterTo}`;
      if (filterFrom) return `${filterFrom} дан`;
      if (filterTo) return `${filterTo} гача`;
      return "Сана";
    }, [filterFrom, filterTo]);

    const buildingOptions = useMemo(
      () => buildings.map((b) => ({ label: b.name, value: b.id.toString() })),
      [buildings],
    );

    const handleBuildingsChange = useCallback(
      (values: string[]) => {
        onBuildingChange(values.map(Number));
      },
      [onBuildingChange],
    );

    const handleClearDateRange = useCallback(() => {
      onFilterFromChange("");
      onFilterToChange("");
      setDateRangeOpen(false);
    }, [onFilterFromChange, onFilterToChange]);

    // Job filter — string[] → MultiSelect
    const handleJobChange = useCallback(
      (values: string[]) => {
        onJobChange(values);
      },
      [onJobChange],
    );

    const jobSelectOptions = useMemo(
      () => jobOptions.map((j) => ({ label: j, value: j })),
      [jobOptions],
    );

    return (
      <div ref={ref} className="flex-shrink-0 bg-white">
        <div className="px-4 py-2">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-2 flex-wrap">
              <div className="relative w-[180px]">
                <Search
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                  size={16}
                />
                <Input
                  placeholder="Қидириш..."
                  value={searchText}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="pl-9 h-9 border-gray-300 focus:border-[#635bff] focus:ring-[#635bff] text-sm"
                />
              </div>

              <div className="w-[160px]">
                <MultiSelectEditableCombobox
                  values={(filterBuildingId ?? []).map(String)}
                  options={buildingOptions}
                  onChange={handleBuildingsChange}
                  placeholder="Объект"
                  searchPlaceholder="Объектни қидириш..."
                  emptyMessage="Объект топилмади"
                  allowCustomValue={false}
                />
              </div>

              <div className="w-[160px]">
                <MultiSelectEditableCombobox
                  values={filterJob}
                  options={jobSelectOptions}
                  onChange={handleJobChange}
                  placeholder="Касб"
                  searchPlaceholder="Касбни қидириш..."
                  emptyMessage="Касб топилмади"
                  allowCustomValue={false}
                />
              </div>

              <Popover open={dateRangeOpen} onOpenChange={setDateRangeOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-9 text-xs flex items-center gap-1 w-[140px]"
                  >
                    <Calendar className="h-3 w-3 text-gray-400" />
                    <span className="truncate text-xs">{dateRangeDisplay}</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-auto p-4 bg-white shadow-lg rounded-md border z-50"
                  align="start"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-gray-500">Дан</label>
                        <Input
                          type="date"
                          value={filterFrom}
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
                          onChange={(e) => onFilterToChange(e.target.value)}
                          className="h-9 text-xs w-[150px]"
                        />
                      </div>
                    </div>
                    <div className="flex justify-end gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={handleClearDateRange}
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

              {hasActiveFilters && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onClearFilters}
                  className="h-9 text-gray-600 hover:text-gray-900 px-3"
                >
                  <X size={16} className="mr-1" />
                  Тозалаш
                </Button>
              )}

              <Button
                onClick={onAddNew}
                className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-9 px-3"
              >
                <Plus size={16} />
                Янги қўшиш
              </Button>
            </div>

            <div className="flex items-center gap-3 flex-wrap">
              <div className="flex items-center gap-2 bg-slate-50 border border-slate-200 rounded-lg px-3 py-1.5">
                <div className="flex items-center justify-center w-7 h-7 rounded-md bg-slate-700">
                  <Briefcase className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="flex flex-col leading-tight">
                  <span className="text-[10px] text-gray-500 font-medium">
                    Жами иш
                  </span>
                  <span className="text-sm font-bold text-gray-800">
                    {fmt(header.total)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 bg-green-50 border border-green-200 rounded-lg px-3 py-1.5">
                <div className="flex items-center justify-center w-7 h-7 rounded-md bg-green-600">
                  <DollarSign className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="flex flex-col leading-tight">
                  <span className="text-[10px] text-gray-500 font-medium">
                    Олинган авансlar
                  </span>
                  <span className="text-sm font-bold text-green-600">
                    {fmt(header.prePayment)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 bg-orange-50 border border-orange-200 rounded-lg px-3 py-1.5">
                <div className="flex items-center justify-center w-7 h-7 rounded-md bg-orange-500">
                  <DollarSign className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="flex flex-col leading-tight">
                  <span className="text-[10px] text-gray-500 font-medium">
                    Қолган пул
                  </span>
                  <span className="text-sm font-bold text-orange-500">
                    {fmt(header.rest)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-1.5">
                <div className="flex items-center justify-center w-7 h-7 rounded-md bg-blue-500">
                  <Wrench className="w-3.5 h-3.5 text-white" />
                </div>
                <div className="flex flex-col leading-tight">
                  <span className="text-[10px] text-gray-500 font-medium">
                    Инструментлар
                  </span>
                  <span className="text-sm font-bold text-blue-600">
                    {fmt(header.instrumentsTotal)}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  },
);

ChiefFiltersComponent.displayName = "ChiefFilters";

export const ChiefFilters = memo(ChiefFiltersComponent);
