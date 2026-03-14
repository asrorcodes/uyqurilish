import { Search, Filter, Settings2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { STATUS_OPTIONS_LIST } from './WorkStatusBadge';
import { TablePagination } from '@/components/common/TablePagination';
import type { Ref } from 'react';

interface BossItem {
  id: number;
  name: string;
}

interface BuildingItem {
  id: number;
  name: string;
}

interface CategoryItem {
  id: number;
  name: string;
}

interface WorksFiltersProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedBoss: string;
  onBossChange: (value: string) => void;
  selectedBuilding: string;
  onBuildingChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (value: string) => void;
  selectedStatus: string;
  onStatusChange: (value: string) => void;
  bosses: BossItem[];
  buildings: BuildingItem[];
  categories: CategoryItem[];
  onColumnSettingsClick?: () => void;
  // Pagination props
  page?: number;
  size?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onSizeChange?: (size: number) => void;
  ref?: Ref<HTMLDivElement>;
}

export const WorksFilters = ({
  search,
  onSearchChange,
  selectedBoss,
  onBossChange,
  selectedBuilding,
  onBuildingChange,
  selectedCategory,
  onCategoryChange,
  selectedStatus,
  onStatusChange,
  bosses,
  buildings,
  categories,
  onColumnSettingsClick,
  page,
  size,
  total,
  onPageChange,
  onSizeChange,
  ref
}: WorksFiltersProps) => {
  return (
    <div ref={ref} className="px-2 py-1 border-b">
      <div className="grid grid-cols-10 gap-3 items-center overflow-x-auto">
        {/* Search Input */}
        <div className="relative w-full col-span-2">
          <Search
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
            size={18}
          />
          <Input
            placeholder="Қидириш..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-10"
          />
        </div>

        {/* Boss Filter */}
        <Select value={selectedBoss} onValueChange={onBossChange}>
          <SelectTrigger className="h-9">
            <div className="flex items-center gap-1.5">
              <Filter size={14} />
              <SelectValue placeholder="Масъул шахс" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Масъул шахс</SelectItem>
            {bosses.length > 0 ? (
              bosses.map((boss) => (
                <SelectItem key={boss.id} value={String(boss.id)}>
                  {boss.name}
                </SelectItem>
              ))
            ) : (
              <div className="px-2 py-1.5 text-sm text-gray-500">
                Маълумот йўқ
              </div>
            )}
          </SelectContent>
        </Select>

        {/* Building Filter */}
        <Select value={selectedBuilding} onValueChange={onBuildingChange}>
          <SelectTrigger className="h-9">
            <div className="flex items-center gap-1.5">
              <Filter size={14} />
              <SelectValue placeholder="Объект" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Объект</SelectItem>
            {buildings.length > 0 ? (
              buildings.map((building) => (
                <SelectItem key={building.id} value={String(building.id)}>
                  {building.name}
                </SelectItem>
              ))
            ) : (
              <div className="px-2 py-1.5 text-sm text-gray-500">
                Маълумот йўқ
              </div>
            )}
          </SelectContent>
        </Select>

        {/* Category Filter */}
        <Select value={selectedCategory} onValueChange={onCategoryChange}>
          <SelectTrigger className="h-9">
            <div className="flex items-center gap-1.5">
              <Filter size={14} />
              <SelectValue placeholder="Категория" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Категория</SelectItem>
            {categories.length > 0 ? (
              categories.map((category) => (
                <SelectItem key={category.id} value={String(category.id)}>
                  {category.name}
                </SelectItem>
              ))
            ) : (
              <div className="px-2 py-1.5 text-sm text-gray-500">
                Маълумот йўқ
              </div>
            )}
          </SelectContent>
        </Select>

        {/* Status Filter */}
        <Select value={selectedStatus} onValueChange={onStatusChange}>
          <SelectTrigger className="h-9">
            <div className="flex items-center gap-1.5">
              <Filter size={14} />
              <SelectValue placeholder="Ҳолати" />
            </div>
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Ҳолати</SelectItem>
            {STATUS_OPTIONS_LIST.length > 0 ? (
              STATUS_OPTIONS_LIST.map((status) => (
                <SelectItem key={status.value} value={status.value}>
                  {status.label}
                </SelectItem>
              ))
            ) : (
              <div className="px-2 py-1.5 text-sm text-gray-500">
                Маълумот йўқ
              </div>
            )}
          </SelectContent>
        </Select>

        {/* Column Settings Button */}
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

        {/* Pagination */}
        {page !== undefined &&
          size !== undefined &&
          total !== undefined &&
          total > 0 &&
          onPageChange &&
          onSizeChange && (
            <TablePagination
            className='col-span-2'
              page={page}
              size={size}
              total={total}
              onPageChange={onPageChange}
              onSizeChange={onSizeChange}
            />
          )}
      </div>
    </div>
  );
};
