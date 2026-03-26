import { memo, useCallback, useState, useEffect } from "react";
import { Search, LayoutGrid, Table2, Loader2, Calendar } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { useRequestMoneyStaffs } from "../hooks/useRequestMoneyLookups";
import type { MoneyBoardFiltersType } from "../types";
import type { MoneyRequisitionStatus } from "../types";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

/**
 * MoneyBoardFilters – пул сўровлари борди/жадвали учун фильтрлар панели.
 *
 * Борд режими:
 * - объект;
 * - фойдаланувчи;
 * - охирги 7 / 15 / 30 кун пресетлари.
 *
 * Жадвал режими:
 * - статус (барча / PENDING / ACCEPTED / ARCHIVED);
 * - сана оралиғи.
 *
 * Компонент controlled: барча қийматлар юқоридаги контейнердан келади ва
 * `onFiltersChange` орқали қайtariladi.
 */

export type ViewMode = "board" | "table";

const STATUS_OPTIONS: {
  value: MoneyRequisitionStatus | "all";
  label: string;
}[] = [
  { value: "all", label: "Барча статус" },
  { value: "PENDING", label: "Кутилмоқда" },
  { value: "ACCEPTED", label: "Тасдиқланди" },
  { value: "ARCHIVED", label: "Архивланди" },
];

const DATE_PRESETS = [
  { days: 7 as const, label: "7 кун" },
  { days: 15 as const, label: "15 кун" },
  { days: 30 as const, label: "30 кун" },
];

interface MoneyBoardFiltersProps {
  filters: MoneyBoardFiltersType;
  onFiltersChange: (filters: MoneyBoardFiltersType) => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  isFetching?: boolean;
  action?: React.ReactNode;
}

function formatDateDisplay(dateString: string) {
  if (!dateString) return "";
  const d = new Date(dateString);
  if (isNaN(d.getTime())) return "";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
}

export const MoneyBoardFilters = memo(function MoneyBoardFilters({
  filters,
  onFiltersChange,
  viewMode,
  onViewModeChange,
  isFetching = false,
  action,
}: MoneyBoardFiltersProps) {
  // input'даги қидириш қиймати – debounced тарзда filters.search'га ёзилади
  const [localSearch, setLocalSearch] = useState(filters.search || "");
  const [dateRangeOpen, setDateRangeOpen] = useState(false);
  const isPending = localSearch !== (filters.search || "");

  // const { data: buildings = [], isLoading: buildingsLoading } = useRequestMoneyBuildings();
  const { buildings } = useUserBuildings();
  const { user } = useAuthStore();

  const isForeman = (user?.roles ?? []).some(
    (r) => String(r).toUpperCase() === "FOREMAN",
  );

  const isCounterParty = (user?.roles ?? []).some(
    (r) =>
      String(r).toUpperCase() === "COUNTERPARTY" ||
      String(r).toUpperCase() === "COUNTER_PARTY",
  );

  const shouldFetchStaffs = !isForeman && !isCounterParty;

  const { data: employees = [], isLoading: employeesLoading } =
    useRequestMoneyStaffs({ enabled: shouldFetchStaffs });

  // Ташқаридан filters.search ўзгарганда – localSearch'ни синхронлаш
  useEffect(() => {
    setLocalSearch(filters.search || "");
  }, [filters.search]);

  // 500ms debounce: қидириш сўровини бекендга жуда тез-тез юбормаслик учун
  useEffect(() => {
    const timer = setTimeout(() => {
      if (localSearch !== (filters.search || "")) {
        onFiltersChange({ ...filters, search: localSearch || undefined });
      }
    }, 500);
    return () => clearTimeout(timer);
  }, [localSearch]);

  // Куни билан фильтрларни янгилаш учун ёрдамчи функция
  const updateFilter = useCallback(
    <K extends keyof MoneyBoardFiltersType>(
      key: K,
      value: MoneyBoardFiltersType[K],
    ) => {
      onFiltersChange({ ...filters, [key]: value });
    },
    [filters, onFiltersChange],
  );

  const dateRangeDisplay =
    filters.from && filters.to
      ? `${formatDateDisplay(filters.from)} – ${formatDateDisplay(filters.to)}`
      : filters.from
        ? `${formatDateDisplay(filters.from)} – ...`
        : filters.to
          ? `... – ${formatDateDisplay(filters.to)}`
          : "Сана оралиғи";

  const handleClearDateRange = useCallback(() => {
    onFiltersChange({ ...filters, from: null, to: null });
    setDateRangeOpen(false);
  }, [filters, onFiltersChange]);

  const isBoard = viewMode === "board";

  return (
    <div className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="flex flex-wrap items-end gap-3">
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
            {(isPending || isFetching) && (
              <div className="absolute right-3 top-1/2 -translate-y-1/2">
                <Loader2 className="size-4 animate-spin text-[#635bff]" />
              </div>
            )}
          </div>
        </div>

        {filters.type !== "COUNTER_PARTY" && (
          <div className="flex flex-col w-[180px] min-w-[180px]">
            <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
              Барча объектлар
            </label>
            <Select
              value={
                filters.buildingId != null
                  ? String(filters.buildingId)
                  : "__ALL__"
              }
              onValueChange={(v) => {
                if (v === "__ALL__") {
                  // Filterni butunlay олиб ташлайmiz (undefined) – backend барча объектларни қайтаради
                  const { buildingId, ...rest } = filters;
                  onFiltersChange(rest);
                } else {
                  updateFilter("buildingId", Number(v));
                }
              }}
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue placeholder={"Барча объектлар"} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__ALL__">Барча объектлар</SelectItem>
                {buildings.map((b) => (
                  <SelectItem key={b.id} value={String(b.id)}>
                    {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {filters.type !== "COUNTER_PARTY" && !isForeman && (
          <div className="flex flex-col w-[200px] min-w-[200px]">
            <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
              Фойдаланувчилар
            </label>
            <Select
              value={
                filters.userId != null ? String(filters.userId) : "__ALL__"
              }
              onValueChange={(v) =>
                updateFilter("userId", v === "__ALL__" ? null : Number(v))
              }
            >
              <SelectTrigger className="h-9 text-sm">
                <SelectValue
                  placeholder={
                    employeesLoading ? "Юкланмоқда..." : "Барча фойдаланувчилар"
                  }
                />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="__ALL__">Барча фойдаланувчилар</SelectItem>
                {employees.map((emp) => (
                  <SelectItem key={emp.id} value={String(emp.id)}>
                    {emp.fullName}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        {/* Board: 7, 15, 30 kun */}
        {isBoard && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
              Сана
            </label>
            <div className="flex items-center gap-1">
              {DATE_PRESETS.map(({ days, label }) => (
                <Button
                  key={days}
                  variant={filters.datePreset === days ? "default" : "outline"}
                  size="sm"
                  className={`h-9 px-3 text-xs ${
                    filters.datePreset === days
                      ? "bg-[#635bff] text-white hover:bg-[#5548d9]"
                      : ""
                  }`}
                  onClick={() =>
                    updateFilter(
                      "datePreset",
                      filters.datePreset === days ? null : days,
                    )
                  }
                >
                  {label}
                </Button>
              ))}
            </div>
          </div>
        )}

        {/* Table: status, start_date, end_date */}
        {!isBoard && (
          <>
            <div className="flex flex-col w-[160px] min-w-[160px]">
              <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Статус
              </label>
              <Select
                value={filters.statusFilter ?? "all"}
                onValueChange={(v) =>
                  updateFilter(
                    "statusFilter",
                    v as MoneyRequisitionStatus | "all",
                  )
                }
              >
                <SelectTrigger className="h-9 text-sm">
                  <SelectValue placeholder="Статус" />
                </SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="flex flex-col w-[180px] min-w-[180px]">
              <label className="text-xs font-semibold text-gray-700 uppercase tracking-wider mb-1.5">
                Сана оралиғи
              </label>
              <Popover open={dateRangeOpen} onOpenChange={setDateRangeOpen}>
                <PopoverTrigger asChild>
                  <Button
                    variant="outline"
                    className="h-9 text-sm justify-start font-normal gap-2"
                  >
                    <Calendar className="h-4 w-4 text-gray-400 shrink-0" />
                    <span className="truncate">{dateRangeDisplay}</span>
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-4" align="start">
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center gap-2">
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-gray-500">
                          Бошланиш
                        </label>
                        <Input
                          type="date"
                          value={filters.from ?? ""}
                          onChange={(e) =>
                            updateFilter("from", e.target.value || null)
                          }
                          className="h-9 text-xs w-[150px]"
                        />
                      </div>
                      <span className="text-gray-400 mt-6">–</span>
                      <div className="flex flex-col gap-1">
                        <label className="text-xs text-gray-500">Тугаш</label>
                        <Input
                          type="date"
                          value={filters.to ?? ""}
                          onChange={(e) =>
                            updateFilter("to", e.target.value || null)
                          }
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
                        className="h-8 text-xs bg-[#635bff] hover:bg-[#5548d9] text-white"
                      >
                        Тасдиқлаш
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
            </div>
          </>
        )}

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

        {action != null ? <div className="shrink-0">{action}</div> : null}
      </div>
    </div>
  );
});
