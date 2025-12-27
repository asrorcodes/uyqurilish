import { Search, X, Settings2, Plus, Calendar } from 'lucide-react';
import { forwardRef, useMemo, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TablePagination } from '@/components/common/TablePagination';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@radix-ui/react-popover';

interface ChiefFiltersProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  filterStatus: string | null;
  onStatusChange: (value: string | null) => void;
  filterBuildingId: number | null;
  onBuildingChange: (value: number | null) => void;
  buildings: Array<{ id: number; name: string }>;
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

export const ChiefFilters = forwardRef<HTMLDivElement, ChiefFiltersProps>(
  (
    {
      searchText,
      onSearchChange,
      filterStatus,
      onStatusChange,
      filterBuildingId,
      onBuildingChange,
      buildings,
      page,
      size,
      total,
      onPageChange,
      onSizeChange,
      onAddNew,
      onColumnSettingsClick,
      onClearFilters,
      hasActiveFilters,
      filterFrom,
      onFilterFromChange,
      filterTo,
      onFilterToChange,
    },
    ref
  ) => {
    const [dateRangeOpen, setDateRangeOpen] = useState(false);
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
      return 'Сана';
    }, [filterFrom, filterTo]);

    return (
      <div ref={ref} className="flex-shrink-0 bg-white ">
        <div className="px-4">
          <div className="flex flex-wrap items-center gap-2">
            {/* Search */}
            <div className="relative flex-1 min-w-[100px]">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={18}
              />
              <Input
                placeholder="Қидириш..."
                value={searchText}
                onChange={(e) => onSearchChange(e.target.value)}
                className="pl-10 h-9 border-gray-300 focus:border-[#635bff] focus:ring-[#635bff] text-sm"
              />
            </div>

            {/* Building Filter */}
            <Select
              value={filterBuildingId?.toString() || 'all'}
              onValueChange={(value) =>
                onBuildingChange(value === 'all' ? null : Number(value))
              }
            >
              <SelectTrigger className="h-9 w-[120px]">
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
              value={filterStatus || 'all'}
              onValueChange={(value) =>
                onStatusChange(value === 'all' ? null : value)
              }
            >
              <SelectTrigger className="h-9 w-[120px]">
                <SelectValue placeholder="Статус" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Статус</SelectItem>
                <SelectItem value="ACTIVE">Фаол</SelectItem>
                <SelectItem value="INACTIVE">Нофаол</SelectItem>
              </SelectContent>
            </Select>

            <Popover open={dateRangeOpen} onOpenChange={setDateRangeOpen}>
              <PopoverTrigger asChild>
                <Button
                  variant="outline"
                  className="h-9 text-xs flex items-center gap-1 w-[120px]"
                >
                  <Calendar className="h-3 w-3 text-gray-400" />
                  <span className="truncate text-xs">{dateRangeDisplay}</span>
                </Button>
              </PopoverTrigger>
              <PopoverContent className="w-auto p-4 bg-white" align="start">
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
                      onClick={() => {
                        onFilterFromChange('');
                        onFilterToChange('');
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

            {/* Column Settings Button */}
            <Button
              variant="outline"
              size="sm"
              onClick={onColumnSettingsClick}
              className="h-9 flex items-center gap-2"
            >
              <Settings2 size={16} />
              Устунлар
            </Button>

            {/* Pagination */}
            <TablePagination
              page={page}
              size={size}
              total={total}
              onPageChange={onPageChange}
              onSizeChange={(newSize) => {
                onSizeChange(newSize);
                onPageChange(0);
              }}
            />

            {/* Add New Button */}
            <Button
              onClick={onAddNew}
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-9"
            >
              <Plus size={16} />
              Янги қўшиш
            </Button>
          </div>
        </div>
      </div>
    );
  }
);

ChiefFilters.displayName = 'ChiefFilters';
