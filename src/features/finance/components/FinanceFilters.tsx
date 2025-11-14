import { Search, X, Plus, Settings2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { TablePagination } from "@/components/common/TablePagination";
import type { TagItem } from "../types/index";

interface FinanceFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  filterType: string | null;
  onFilterTypeChange: (value: string | null) => void;
  filterMoneyTypeId: number | null;
  onFilterMoneyTypeIdChange: (value: number | null) => void;
  filterBuildingId: number | null;
  onFilterBuildingIdChange: (value: number | null) => void;
  filterUserId: number | null;
  onFilterUserIdChange: (value: number | null) => void;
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
  employees: Array<{ id: number; fullName: string }>;
  tags: TagItem[];
  onAddNew?: () => void;
  onColumnSettingsClick?: () => void;
  // Pagination props
  page?: number;
  size?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onSizeChange?: (size: number) => void;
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
  filterUserId,
  onFilterUserIdChange,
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
  employees,
  tags,
  onAddNew,
  onColumnSettingsClick,
  page,
  size,
  total,
  onPageChange,
  onSizeChange,
}: FinanceFiltersProps) => {
  return (
    <div className="bg-white border-b shadow-sm">
      <div className="px-4 sm:px-6 lg:px-8 py-4">
        {/* Filters Row */}
        <div className="flex flex-wrap items-center gap-2 justify-between mb-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[100px]">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <Input
              placeholder="Қидириш (изох, сумма, масъул...)"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-10 h-9 border-gray-300 focus:border-[#635bff] focus:ring-[#635bff] text-sm"
            />
          </div>

          {/* Date Range */}
          <div className="flex items-center gap-2">
            <Input
              type="date"
              value={filterFrom}
              onChange={(e) => onFilterFromChange(e.target.value)}
              className="w-[140px] h-9 text-xs"
              placeholder="Dan"
            />
            <span className="text-gray-400">-</span>
            <Input
              type="date"
              value={filterTo}
              onChange={(e) => onFilterToChange(e.target.value)}
              className="w-[140px] h-9 text-xs"
              placeholder="Gacha"
            />
          </div>

          {/* Type Filter */}
          <Select
            value={filterType || "all"}
            onValueChange={(value) => onFilterTypeChange(value === "all" ? null : value)}
          >
            <SelectTrigger className="h-9 w-[70px]">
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
            <SelectTrigger className="h-9 w-[90px]">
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
            <SelectTrigger className="h-9 w-[90px]">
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

          {/* User Filter */}
          <Select
            value={filterUserId?.toString() || "all"}
            onValueChange={(value) =>
              onFilterUserIdChange(value === "all" ? null : Number(value))
            }
          >
            <SelectTrigger className="h-9 w-[100px]">
              <SelectValue placeholder="Масъул" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Ходим</SelectItem>
              {employees.map((emp) => (
                <SelectItem key={emp.id} value={emp.id.toString()}>
                  {emp.fullName}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select
            value={filterStatus || "all"}
            onValueChange={(value) => onFilterStatusChange(value === "all" ? null : value)}
          >
            <SelectTrigger className="h-9 w-[90px]">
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
            <SelectTrigger className="h-9 w-[90px]">
              <SelectValue placeholder="Теглар" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Теглар</SelectItem>
              {tags
                .filter((tag): tag is TagItem & { id: number } => tag.id !== null)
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
              className="h-9 text-gray-600 hover:text-gray-900"
            >
              <X size={16} className="mr-1" />
              Тозалаш
            </Button>
          )}

        </div>

        {/* Right side - Settings + Pagination + Add New */}
        <div className="flex items-center justify-between gap-3">
          {onColumnSettingsClick && (
            <Button
              variant="outline"
              size="sm"
              onClick={onColumnSettingsClick}
              className="h-9 flex items-center gap-2"
            >
              <Settings2 size={16} />
              Устунлар
            </Button>
          )}

          <div className="flex items-center gap-3 ml-auto">
            {/* Pagination */}
            {page !== undefined && size !== undefined && total !== undefined && total > 0 && onPageChange && onSizeChange && (
              <TablePagination
                page={page}
                size={size}
                total={total}
                onPageChange={onPageChange}
                onSizeChange={onSizeChange}
              />
            )}

            {/* Add New Button */}
            {onAddNew && (
              <Button
                onClick={onAddNew}
                className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-9 px-4 shadow-sm"
              >
                <Plus size={18} />
                <span className="hidden sm:inline">Янги қўшиш</span>
                <span className="sm:hidden">Қўшиш</span>
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

