import { memo, useCallback, useEffect, useState } from 'react';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import type { BoardFilters as BoardFiltersType } from '../types';
import { buildingsGet } from '@/features/objects/api/buildingApi';
import { workCategoriesGet } from '@/features/tasks/pages/work-categories/api/workCategoryApi';
import { useBrigadirs } from '../../work-plan/hooks/useWorkPlan';
import { MultiSelectEditableCombobox } from '@/components/common/MultiSelectEditableCombobox';
import type { BuildingItem } from '@/features/employees/types';
import type { WorkCategoryItem } from '../../work-categories/types/workCategory';

interface BoardFiltersProps {
  filters: BoardFiltersType;
  onFiltersChange: (filters: BoardFiltersType) => void;
  onClearFilters: () => void;
  hasActiveFilters: boolean;
}

export const BoardFilters = memo(
  ({
    filters,
    onFiltersChange,
    onClearFilters,
    hasActiveFilters,
  }: BoardFiltersProps) => {
    // API data
    const [buildings, setBuildings] = useState<BuildingItem[]>([]);
    const [categories, setCategories] = useState<WorkCategoryItem[]>([]);

    const [buildingsLoading, setBuildingsLoading] = useState(false);
    const [categoriesLoading, setCategoriesLoading] = useState(false);

    // Brigadir state
    const { brigadirs } = useBrigadirs(undefined);

    useEffect(() => {
      const fetchData = async () => {
        setBuildingsLoading(true);
        try {
          const res = await buildingsGet({ page: 0, size: 1000 });
          setBuildings(res.data);
        } finally {
          setBuildingsLoading(false);
        }
      };
      fetchData();
    }, []);

    useEffect(() => {
      const fetchData = async () => {
        setCategoriesLoading(true);
        try {
          const res = await workCategoriesGet({ page: 0, size: 1000 });
          setCategories(res.data);
        } finally {
          setCategoriesLoading(false);
        }
      };
      fetchData();
    }, []);

    const updateFilter = useCallback(
      (k: keyof BoardFiltersType, v: any) => {
        onFiltersChange({ ...filters, [k]: v });
      },
      [filters, onFiltersChange]
    );

    const buildingOptions = [
      { label: 'Барчаси', value: '__ALL__' },
      ...buildings.map((b: any) => ({
      label: b.name,
      value: String(b.id),
      })),
    ];

    const categoryOptions = [
      { label: 'Барчаси', value: '__ALL__' },
      ...categories.map((c: any) => ({
      label: c.name,
      value: String(c.id),
      })),
    ];

    const brigadirOptions = [
      { label: 'Барчаси', value: '__ALL__' },
      ...brigadirs.map((b: any) => ({
        value: String(b.id),
        label: b.fullName || b.name,
      })),
    ];

    return (
      <div className="bg-white border-b border-gray-200 px-4 py-3">
        <div className="flex flex-wrap items-center gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 size-4" />
            <Input
              placeholder="Қидириш..."
              value={filters.search || ''}
              onChange={(e) =>
                updateFilter('search', e.target.value || undefined)
              }
              className="pl-10 h-9 text-sm"
            />
          </div>

          <div className="max-w-[130px]">
            <MultiSelectEditableCombobox
              values={
                !filters.buildingIds || filters.buildingIds.length === 0
                  ? ['__ALL__']
                  : filters.buildingIds.includes('__ALL__')
                  ? ['__ALL__']
                  : filters.buildingIds
              }
              options={buildingOptions}
              onChange={(vals) => {
                if (
                  !vals ||
                  vals.length === 0 ||
                  (vals.length === 1 && vals[0] === '__ALL__')
                ) {
                  updateFilter('buildingIds', []);
                  return;
                }

                const last = vals[vals.length - 1];

                if (last === '__ALL__') {
                  updateFilter('buildingIds', []);
                  return;
                }

                updateFilter('buildingIds', [last]);
              }}
              placeholder={buildingsLoading ? 'Юкланмоқда...' : 'Объект'}
              allowCustomValue={false}
            />
          </div>

          <div className="max-w-[130px]">
            <MultiSelectEditableCombobox
              values={
                !filters.workCategoryIds || filters.workCategoryIds.length === 0
                  ? ['__ALL__']
                  : filters.workCategoryIds.includes('__ALL__')
                  ? ['__ALL__']
                  : filters.workCategoryIds
              }
              options={categoryOptions}
              onChange={(vals) => {
                if (
                  !vals ||
                  vals.length === 0 ||
                  (vals.length === 1 && vals[0] === '__ALL__')
                ) {
                  updateFilter('workCategoryIds', []);
                  return;
                }

                const last = vals[vals.length - 1];

                if (last === '__ALL__') {
                  updateFilter('workCategoryIds', []);
                  return;
                }

                updateFilter('workCategoryIds', [last]);
              }}
              placeholder={categoriesLoading ? 'Юкланмоқда...' : 'Категория'}
              allowCustomValue={false}
            />
          </div>

          <div className="max-w-[130px]">
            <MultiSelectEditableCombobox
              values={
                !filters.bossId || filters.bossId.length === 0
                  ? ['__ALL__']
                  : filters.bossId.includes('__ALL__')
                  ? ['__ALL__']
                  : filters.bossId
              }
              options={brigadirOptions}
              onChange={(vals) => {
                console.log('[BoardFilters] selected bossId:', vals);
                if (
                  !vals ||
                  vals.length === 0 ||
                  (vals.length === 1 && vals[0] === '__ALL__')
                ) {
                  updateFilter('bossId', []);
                  return;
                }
                const last = vals[vals.length - 1];
                if (last === '__ALL__') {
                  updateFilter('bossId', []);
                  return;
                }
                updateFilter('bossId', [last]);
              }}
              placeholder="Биргадир"
              allowCustomValue={false}
            />
          </div>

          <Input
            type="date"
            value={filters.startDate || ''}
            onChange={(e) => updateFilter('startDate', e.target.value || null)}
            className="w-[160px] h-9 text-sm min-w-[160px]"
          />

          <Input
            type="date"
            value={filters.endDate || ''}
            onChange={(e) => updateFilter('endDate', e.target.value || null)}
            className="w-[160px] h-9 text-sm min-w-[160px]"
          />

          {hasActiveFilters && (
            <Button
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="h-9"
            >
              <X className="size-4 mr-1" /> Тозалаш
            </Button>
          )}
        </div>
      </div>
    );
  }
);

BoardFilters.displayName = 'BoardFilters';
