import { Search, X, Settings2, Plus } from 'lucide-react';
import { forwardRef, memo, useCallback, useMemo } from 'react';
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
import { getRoleNameCyrillic } from '../utils/employeeUtils';
import type { RoleItem } from '../types';

interface EmployeeFiltersProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  filterStatus: string | null;
  onStatusChange: (value: string | null) => void;
  filterBuildingId: number | null;
  onBuildingChange: (value: number | null) => void;
  filterRoleId: string | null;
  onRoleChange: (value: string | null) => void;
  buildings: Array<{ id: number; name: string }>;
  roles: RoleItem[];
  page: number;
  size: number;
  total: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
  onAddNew: () => void;
  onColumnSettingsClick: () => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
}

const EmployeeFiltersComponent = forwardRef<HTMLDivElement, EmployeeFiltersProps>(({
  searchText,
  onSearchChange,
  filterStatus,
  onStatusChange,
  filterBuildingId,
  onBuildingChange,
  filterRoleId,
  onRoleChange,
  buildings,
  roles,
  page,
  size,
  total,
  onPageChange,
  onSizeChange,
  onAddNew,
  onColumnSettingsClick,
  onClearFilters,
  hasActiveFilters,
}, ref) => {
  const handleBuildingChange = useCallback(
    (value: string) => {
      onBuildingChange(value === 'all' ? null : Number(value));
    },
    [onBuildingChange]
  );

  const handleRoleChange = useCallback(
    (value: string) => {
      onRoleChange(value === 'all' ? null : value);
    },
    [onRoleChange]
  );

  const handleStatusChange = useCallback(
    (value: string) => {
      onStatusChange(value === 'all' ? null : value);
    },
    [onStatusChange]
  );

  const handleSizeChange = useCallback(
    (newSize: number) => {
      onSizeChange(newSize);
      onPageChange(0);
    },
    [onSizeChange, onPageChange]
  );

  const roleOptions = useMemo(
    () =>
      roles.map((role) => (
        <SelectItem key={role.id} value={String(role.id)}>
          {getRoleNameCyrillic(role)}
        </SelectItem>
      )),
    [roles]
  );

  const buildingOptions = useMemo(
    () =>
      buildings.map((building) => (
        <SelectItem key={building.id} value={building.id.toString()}>
          {building.name}
        </SelectItem>
      )),
    [buildings]
  );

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
            onValueChange={handleBuildingChange}
          >
            <SelectTrigger className="h-9 w-[120px]">
              <SelectValue placeholder="Объект" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Объект</SelectItem>
              {buildingOptions}
            </SelectContent>
          </Select>

          {/* Role Filter */}
          <Select
            value={filterRoleId || 'all'}
            onValueChange={handleRoleChange}
          >
            <SelectTrigger className="h-9 w-[120px]">
              <SelectValue placeholder="Роллар" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Роллар</SelectItem>
              {roleOptions}
            </SelectContent>
          </Select>

          {/* Status Filter */}
          <Select
            value={filterStatus || 'all'}
            onValueChange={handleStatusChange}
          >
            <SelectTrigger className="h-9 w-[120px]">
              <SelectValue placeholder="Статус" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Статус</SelectItem>
              <SelectItem value="ACTIVE">Фаол</SelectItem>
              <SelectItem value="DISABLED">Нофаол</SelectItem>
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
            onSizeChange={handleSizeChange}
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
});

EmployeeFiltersComponent.displayName = 'EmployeeFilters';

export const EmployeeFilters = memo(EmployeeFiltersComponent);

