import { memo, useCallback, useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { BoardFilterSelect } from './BoardFilterSelect';
import type { BoardFilters as BoardFiltersType } from '../types';
import { buildingsGet } from '@/features/objects/api/buildingApi';
import { getBuildingSectionsByBuildingId } from '@/shared/common/buildingSectionApi';
import { workCategoriesGet } from '@/features/tasks/pages/work-categories/api/workCategoryApi';
import type { BuildingItem } from '@/features/objects/types/building';
import type { BuildingSection } from '@/types/buildSection';
import type { WorkCategoryItem } from '@/features/tasks/pages/work-categories/types/workCategory';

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
  // State for filter options
  const [buildings, setBuildings] = useState<BuildingItem[]>([]);
  const [sections, setSections] = useState<BuildingSection[]>([]);
  const [categories, setCategories] = useState<WorkCategoryItem[]>([]);
  const [buildingsLoading, setBuildingsLoading] = useState(false);
  const [sectionsLoading, setSectionsLoading] = useState(false);
  const [categoriesLoading, setCategoriesLoading] = useState(false);

  // Fetch buildings
  useEffect(() => {
    const fetchBuildings = async () => {
      setBuildingsLoading(true);
      try {
        const response = await buildingsGet({ page: 0, size: 1000 });
        setBuildings(response.data);
      } catch (error) {
        console.error('Error fetching buildings:', error);
      } finally {
        setBuildingsLoading(false);
      }
    };
    fetchBuildings();
  }, []);

  // Fetch sections when buildingId changes
  useEffect(() => {
    const fetchSections = async () => {
      if (!filters.buildingId) {
        setSections([]);
        return;
      }
      setSectionsLoading(true);
      try {
        const response = await getBuildingSectionsByBuildingId(filters.buildingId, 0, 1000);
        setSections(response.data);
      } catch (error) {
        console.error('Error fetching sections:', error);
        setSections([]);
      } finally {
        setSectionsLoading(false);
      }
    };
    fetchSections();
  }, [filters.buildingId]);

  // Fetch categories
  useEffect(() => {
    const fetchCategories = async () => {
      setCategoriesLoading(true);
      try {
        const response = await workCategoriesGet({ page: 0, size: 1000 });
        setCategories(response.data);
      } catch (error) {
        console.error('Error fetching categories:', error);
      } finally {
        setCategoriesLoading(false);
      }
    };
    fetchCategories();
  }, []);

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

  // Transform API data to filter options format
  const buildingOptions = buildings.map(b => ({ id: b.id, name: b.name }));
  const sectionOptions = sections.map(s => ({ id: s.id, name: s.name }));
  const categoryOptions = categories.map(c => ({ id: c.id, name: c.name }));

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
          options={buildingOptions}
          placeholder={buildingsLoading ? "Юкланмоқда..." : "Объект"}
          allLabel="Барча объектлар"
          disabled={buildingsLoading}
        />

        {/* Building Section */}
        <BoardFilterSelect
          value={filters.buildingSectionId}
          onChange={(value) => updateFilter('buildingSectionId', value)}
          options={sectionOptions}
          placeholder={sectionsLoading ? "Юкланмоқда..." : "Бўлим"}
          allLabel="Барча бўлимлар"
          disabled={!filters.buildingId || sectionsLoading}
        />

        {/* Category */}
        <BoardFilterSelect
          value={filters.workCategoryId}
          onChange={(value) => updateFilter('workCategoryId', value)}
          options={categoryOptions}
          placeholder={categoriesLoading ? "Юкланмоқда..." : "Категория"}
          allLabel="Барча категориялар"
          disabled={categoriesLoading}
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

