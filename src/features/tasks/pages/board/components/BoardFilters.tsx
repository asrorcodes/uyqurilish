import { memo, useCallback } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { BoardFilterSelect } from './BoardFilterSelect';
import type { BoardFilters as BoardFiltersType } from '../types';
import {
  MOCK_BUILDINGS,
  MOCK_SECTIONS,
  MOCK_CATEGORIES,
} from '../utils/constants';

interface BoardFiltersProps {
  filters: BoardFiltersType;
  onFiltersChange: (filters: BoardFiltersType) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
}

export const BoardFilters = memo(({
  filters,
  onFiltersChange,
  onClearFilters,
  hasActiveFilters,
}: BoardFiltersProps) => {
  const updateFilter = useCallback((key: keyof BoardFiltersType, value: any) => {
    onFiltersChange({ ...filters, [key]: value });
  }, [filters, onFiltersChange]);

  const handleSearchChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    updateFilter('search', e.target.value || undefined);
  }, [updateFilter]);

  const handleStartDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    updateFilter('startDate', e.target.value || null);
  }, [updateFilter]);

  const handleEndDateChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    updateFilter('endDate', e.target.value || null);
  }, [updateFilter]);

  const handleBuildingChange = useCallback((value: number | null) => {
    updateFilter('buildingId', value);
    // Reset section when building changes
    if (value === null) {
      updateFilter('buildingSectionId', null);
    }
  }, [updateFilter]);

  return (
    <div className="bg-white border-b border-gray-200 px-4 py-3">
      <div className="flex flex-wrap items-center gap-3">
        {/* Search */}
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 size-4" />
          <Input
            placeholder="Қидириш..."
            value={filters.search || ''}
            onChange={handleSearchChange}
            className="pl-10 h-9 border-gray-300 focus:border-[#635bff] focus:ring-[#635bff] text-sm"
          />
        </div>

        {/* Building */}
        <BoardFilterSelect
          value={filters.buildingId}
          onChange={handleBuildingChange}
          options={MOCK_BUILDINGS}
          placeholder="Объект"
          allLabel="Барча объектлар"
        />

        {/* Building Section */}
        <BoardFilterSelect
          value={filters.buildingSectionId}
          onChange={(value) => updateFilter('buildingSectionId', value)}
          options={MOCK_SECTIONS}
          placeholder="Бўлим"
          allLabel="Барча бўлимлар"
          disabled={!filters.buildingId}
        />

        {/* Category */}
        <BoardFilterSelect
          value={filters.workCategoryId}
          onChange={(value) => updateFilter('workCategoryId', value)}
          options={MOCK_CATEGORIES}
          placeholder="Категория"
          allLabel="Барча категориялар"
        />

        {/* Start Date */}
        <Input
          type="date"
          value={filters.startDate || ''}
          onChange={handleStartDateChange}
          className="w-[150px] h-9 text-sm"
          placeholder="dd/mm/yyyy"
        />

        {/* End Date */}
        <Input
          type="date"
          value={filters.endDate || ''}
          onChange={handleEndDateChange}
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
});

BoardFilters.displayName = 'BoardFilters';

