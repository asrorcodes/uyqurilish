import {
  Search,
  X,
  Plus,
  Settings2,
  Calendar,
  ArrowUpDown,
  Upload,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { TablePagination } from "@/components/common/TablePagination";
import type { TagItem } from "../types/index";
import { useState } from "react";

interface FinanceFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  filterType: string | null;
  onFilterTypeChange: (value: string | null) => void;
  filterMoneyTypeId: number | null;
  onFilterMoneyTypeIdChange: (value: number | null) => void;
  filterBuildingId: number | null;
  onFilterBuildingIdChange: (value: number | null) => void;
  filterStatus: string | null;
  onFilterStatusChange: (value: string | null) => void;
  filterFrom: string;
  onFilterFromChange: (value: string) => void;
  filterTo: string;
  onFilterToChange: (value: string) => void;
  filterTagId: number | null;
  onFilterTagIdChange: (value: number | null) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
  moneyTypes: Array<{ id: number; code: string }>;
  buildings: Array<{ id: number; name: string }>;
  tags: TagItem[];
  onAddNew?: () => void;
  onColumnSettingsClick?: () => void;
  onCurrencyConversion?: () => void;
  // Pagination props
  page?: number;
  size?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onSizeChange?: (size: number) => void;
  onImportExcelClick?: () => void;
}

export const FinanceFilters = ({
  search,
  onSearchChange,
  filterType,
  onFilterTypeChange,
  filterMoneyTypeId,
  onFilterMoneyTypeIdChange,
  filterBuildingId,
  onFilterBuildingIdChange,
  filterStatus,
  onFilterStatusChange,
  filterFrom,
  onFilterFromChange,
  filterTo,
  onFilterToChange,
  filterTagId,
  onFilterTagIdChange,
  onClearFilters,
  hasActiveFilters,
  moneyTypes,
  buildings,
  tags,
  onAddNew,
  onColumnSettingsClick,
  onCurrencyConversion,
  page,
  size,
  total,
  onPageChange,
  onSizeChange,
  onImportExcelClick,
}: FinanceFiltersProps) => {
  const [dateRangeOpen, setDateRangeOpen] = useState(false);

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("uz-UZ", {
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
        {/* Barcha elementlar bitta qatorda */}
        <div className="flex items-center gap-2 overflow-x-auto">
          {/* Search */}
          <div className="relative flex-shrink-0" style={{ minWidth: "150px" }}>
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={18}
            />
            <Input
              placeholder="Қидириш (изох, сумма...)"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10 h-9 border-gray-300 focus:border-[#635bff] focus:ring-[#635bff] text-sm"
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
              <div className="flex flex-col gap-3">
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
                  <div className="flex justify-end gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        onFilterFromChange("");
                        onFilterToChange("");
                        setDateRangeOpen(false);
                      }}
                      className="h-9 text-xs"
                    >
                      Тозалаш
                    </Button>
                  </div>
                </div>
              </div>
            </PopoverContent>
          </Popover>

          {/* Type Filter */}
          <Select
            value={filterType || "all"}
            onValueChange={(value) =>
              onFilterTypeChange(value === "all" ? null : value)
            }
          >
            <SelectTrigger className="h-9 w-[70px] flex-shrink-0">
              <SelectValue placeholder="Turi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Тур</SelectItem>
              <SelectItem value="INCOME">Кирим</SelectItem>
              <SelectItem value="EXPENSE">Чиқим</SelectItem>
            </SelectContent>
          </Select>

          {/* MoneyType Filter */}
          <Select
            value={filterMoneyTypeId?.toString() || "all"}
            onValueChange={(value) =>
              onFilterMoneyTypeIdChange(value === "all" ? null : Number(value))
            }
          >
            <SelectTrigger className="h-9 w-[90px] flex-shrink-0">
              <SelectValue placeholder="Валюта" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Валюта</SelectItem>
              {moneyTypes.map((money) => (
                <SelectItem key={money.id} value={money.id.toString()}>
                  {money.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Building Filter */}
          <Select
            value={filterBuildingId?.toString() || "all"}
            onValueChange={(value) =>
              onFilterBuildingIdChange(value === "all" ? null : Number(value))
            }
          >
            <SelectTrigger className="h-9 w-[90px] flex-shrink-0">
              <SelectValue placeholder="Объект" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Объект</SelectItem>
              {buildings.map((building) => (
                <SelectItem key={building.id} value={building.id.toString()}>
                  {building.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select
            value={filterStatus || "all"}
            onValueChange={(value) =>
              onFilterStatusChange(value === "all" ? null : value)
            }
          >
            <SelectTrigger className="h-9 w-[90px] flex-shrink-0">
              <SelectValue placeholder="Статус" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Статус</SelectItem>
              <SelectItem value="ACCEPTED">Тасдиқланди</SelectItem>
              <SelectItem value="PENDING">Кутилмоқда</SelectItem>
              <SelectItem value="REJECTED">Рад этилди</SelectItem>
            </SelectContent>
          </Select>

          {/* Tags Filter */}
          <Select
            value={filterTagId?.toString() || "all"}
            onValueChange={(value) =>
              onFilterTagIdChange(value === "all" ? null : Number(value))
            }
          >
            <SelectTrigger className="h-9 w-[90px] flex-shrink-0">
              <SelectValue placeholder="Теглар" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Теглар</SelectItem>
              {tags
                .filter(
                  (tag): tag is TagItem & { id: number } => tag.id !== null,
                )
                .map((tag) => (
                  <SelectItem key={tag.id} value={tag.id.toString()}>
                    {tag.name}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>

          {/* Clear Filters Button */}
          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="h-9 text-gray-600 hover:text-gray-900 flex-shrink-0"
            >
              <X size={16} className="mr-1" />
            </Button>
          )}

          {/* Column Settings Button */}
          {onColumnSettingsClick && (
            <Button
              variant="outline"
              size="sm"
              onClick={onColumnSettingsClick}
              className="h-9 flex items-center gap-2 flex-shrink-0"
            >
              <Settings2 size={16} />
            </Button>
          )}

          {/* Currency Conversion Button */}
          {onCurrencyConversion && (
            <Button
              variant="outline"
              size="sm"
              onClick={onCurrencyConversion}
              className="h-9 flex items-center gap-2 flex-shrink-0 bg-orange-600 hover:bg-orange-700 text-white"
            >
              <ArrowUpDown size={16} />
              <span className="hidden sm:inline">Конвертация</span>
            </Button>
          )}

          {/* Pagination */}
          {page !== undefined &&
            size !== undefined &&
            total !== undefined &&
            total > 0 &&
            onPageChange &&
            onSizeChange && (
              <div className="flex-shrink-0">
                <TablePagination
                  page={page}
                  size={size}
                  total={total}
                  onPageChange={onPageChange}
                  onSizeChange={onSizeChange}
                />
              </div>
            )}

          {/* Add New Button */}
          {onAddNew && (
            <Button
              onClick={onAddNew}
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-9 px-4 shadow-sm flex-shrink-0"
            >
              <Plus size={18} />
              <span className="hidden sm:inline">Янги қўшиш</span>
              <span className="sm:hidden">Қўшиш</span>
            </Button>
          )}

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
        </div>
      </div>
    </div>
  );
};
