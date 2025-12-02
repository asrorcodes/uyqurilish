import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import type { BoardFilters as BoardFiltersType } from '../types';

interface BoardFiltersProps {
  filters: BoardFiltersType;
  onFiltersChange: (filters: BoardFiltersType) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
}

export const BoardFilters = ({
  filters,
  onFiltersChange,
  onClearFilters,
  hasActiveFilters,
}: BoardFiltersProps) => {
  const updateFilter = (key: keyof BoardFiltersType, value: any) => {
    onFiltersChange({ ...filters, [key]: value });
  };

  // Oddiy UI uchun static ma'lumotlar (hech qanday API chaqiruvsiz)
  const mockBuildings = [
    { id: 1, name: 'Объект 1' },
    { id: 2, name: 'Объект 2' },
  ];

  const mockSections = [
    { id: 1, name: '1-бўлим' },
    { id: 2, name: '2-бўлим' },
  ];

  const mockCategories = [
    { id: 1, name: 'Пол' },
    { id: 2, name: 'Отделка' },
    { id: 3, name: 'Перегорoдка' },
  ];

  return (
    <div className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 size-4" />
          <Input
            placeholder="Қидириш..."
            value={filters.search || ''}
            onChange={(e) => updateFilter('search', e.target.value || undefined)}
            className="pl-10 h-9 border-gray-300 focus:border-[#635bff] focus:ring-[#635bff] text-sm"
          />
        </div>

        {/* Building */}
        <Select
          value={filters.buildingId?.toString() || 'all'}
          onValueChange={(value) =>
            updateFilter('buildingId', value === 'all' ? null : Number(value))
          }
        >
          <SelectTrigger className="w-[180px] h-9 text-sm">
            <SelectValue placeholder="Объект" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Барча объектлар</SelectItem>
            {mockBuildings.map((building) => (
              <SelectItem key={building.id} value={String(building.id)}>
                {building.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Building Section */}
        <Select
          value={filters.buildingSectionId?.toString() || 'all'}
          onValueChange={(value) =>
            updateFilter(
              'buildingSectionId',
              value === 'all' ? null : Number(value)
            )
          }
          disabled={!filters.buildingId}
        >
          <SelectTrigger className="w-[180px] h-9 text-sm">
            <SelectValue placeholder="Бўлим" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Барча бўлимлар</SelectItem>
              {mockSections.map((section) => (
              <SelectItem key={section.id} value={String(section.id)}>
                {section.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Category */}
        <Select
          value={filters.workCategoryId?.toString() || 'all'}
          onValueChange={(value) =>
            updateFilter(
              'workCategoryId',
              value === 'all' ? null : Number(value)
            )
          }
        >
          <SelectTrigger className="w-[180px] h-9 text-sm">
            <SelectValue placeholder="Категория" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Барча категориялар</SelectItem>
              {mockCategories.map((category) => (
              <SelectItem key={category.id} value={String(category.id)}>
                {category.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {/* Start Date */}
        <Input
          type="date"
          value={filters.startDate || ''}
          onChange={(e) =>
            updateFilter('startDate', e.target.value || null)
          }
          className="w-[150px] h-9 text-sm"
          placeholder="dd/mm/yyyy"
        />

        {/* End Date */}
        <Input
          type="date"
          value={filters.endDate || ''}
          onChange={(e) => updateFilter('endDate', e.target.value || null)}
          className="w-[150px] h-9 text-sm"
          placeholder="dd/mm/yyyy"
        />

        {/* Clear filters */}
        {hasActiveFilters && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onClearFilters}
            className="h-9"
          >
            <X className="size-4 mr-1" />
            Тозалаш
          </Button>
        )}
      </div>
    </div>
  );
};

