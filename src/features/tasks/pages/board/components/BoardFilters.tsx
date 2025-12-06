import { memo, useCallback, useEffect, useState } from 'react';
import { Search, X, Check, ChevronsUpDown } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { BoardFilterSelect } from './BoardFilterSelect';
import type { BoardFilters as BoardFiltersType } from '../types';
import { buildingsGet } from '@/features/objects/api/buildingApi';
import { getBuildingSectionsByBuildingId } from '@/shared/common/buildingSectionApi';
import { workCategoriesGet } from '@/features/tasks/pages/work-categories/api/workCategoryApi';
import { useBrigadirs } from '../../work-plan/hooks/useWorkPlan';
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
  
  // Brigadir filter state
  const [brigadirOpen, setBrigadirOpen] = useState(false);
  const [brigadirSearch, setBrigadirSearch] = useState('');
  
  // Fetch brigadirs
  const { brigadirs } = useBrigadirs(undefined);
  
  // Get selected brigadir for display
  const selectedBrigadir = brigadirs.find((chief: any) => chief.id === filters.bossId);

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

        {/* Brigadir */}
        <Popover open={brigadirOpen} onOpenChange={setBrigadirOpen}>
          <PopoverTrigger asChild>
            <Button
              variant="outline"
              role="combobox"
              aria-expanded={brigadirOpen}
              className="w-[180px] justify-between h-9 text-sm"
            >
              {selectedBrigadir ? (
                <span className="truncate">
                  {(selectedBrigadir as any).fullName || (selectedBrigadir as any).name}
                </span>
              ) : (
                <span className="text-gray-500">Биргадир</span>
              )}
              <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[400px] p-0 flex flex-col" style={{ maxHeight: '400px' }} align="start">
            <div className="flex flex-col" style={{ height: '400px' }}>
              <div className="px-3 py-2 border-b flex-shrink-0">
                <h3 className="font-semibold text-gray-900 mb-2">
                  Биргадирни танланг
                </h3>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    placeholder="Қидириш..."
                    value={brigadirSearch}
                    onChange={(e) => setBrigadirSearch(e.target.value)}
                    className="pl-9 h-9"
                  />
                </div>
              </div>
              <div className="overflow-y-auto flex-1 min-h-0">
                {brigadirs
                  .filter((chief: any) => {
                    if (!brigadirSearch.trim()) return true;
                    const searchLower = brigadirSearch.toLowerCase();
                    const name = (chief.fullName || chief.name || '').toLowerCase();
                    const jobTitle = (chief.jobTitle || '').toLowerCase();
                    const phone = (chief.phoneNumber || '').toLowerCase();
                    return (
                      name.includes(searchLower) ||
                      jobTitle.includes(searchLower) ||
                      phone.includes(searchLower)
                    );
                  })
                  .map((chief: any) => {
                    const name = chief.fullName || chief.name || '';
                    const jobTitle = chief.jobTitle || '';
                    const phone = chief.phoneNumber || '';
                    const firstLetter = name.charAt(0).toUpperCase();
                    const isSelected = filters.bossId === chief.id;

                    return (
                      <button
                        key={chief.id}
                        type="button"
                        onClick={() => {
                          updateFilter('bossId', isSelected ? null : chief.id);
                          setBrigadirOpen(false);
                          setBrigadirSearch('');
                        }}
                        className={cn(
                          'w-full flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-100 transition-colors text-left',
                          isSelected && 'bg-blue-50'
                        )}
                      >
                        <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
                          {firstLetter}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-gray-900 truncate">
                              {name}
                            </span>
                            {jobTitle && (
                              <span className="text-gray-500 text-sm whitespace-nowrap">
                                ({jobTitle})
                              </span>
                            )}
                          </div>
                          {phone && (
                            <div className="text-gray-500 text-sm mt-0.5">
                              {phone}
                            </div>
                          )}
                        </div>
                        {isSelected && (
                          <Check className="h-4 w-4 text-blue-600 flex-shrink-0" />
                        )}
                      </button>
                    );
                  })}
                {brigadirs.filter((chief: any) => {
                  if (!brigadirSearch.trim()) return true;
                  const searchLower = brigadirSearch.toLowerCase();
                  const name = (chief.fullName || chief.name || '').toLowerCase();
                  const jobTitle = (chief.jobTitle || '').toLowerCase();
                  const phone = (chief.phoneNumber || '').toLowerCase();
                  return (
                    name.includes(searchLower) ||
                    jobTitle.includes(searchLower) ||
                    phone.includes(searchLower)
                  );
                }).length === 0 && (
                  <div className="p-4 text-center text-sm text-gray-500">
                    Натижа топилмади
                  </div>
                )}
              </div>
            </div>
          </PopoverContent>
        </Popover>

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

