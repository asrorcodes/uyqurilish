import { memo, useCallback } from 'react';
import { Search, Settings2 } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TablePagination } from '@/components/common/TablePagination';
import { SummaryWithTooltip } from '@/features/resource-estimates/components/SummaryWithTooltip';

interface ResourceEstimateFilterBarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  buildingId: string | null;
  onBuildingChange: (value: string | null) => void;
  sectionId: string | null;
  onSectionChange: (value: string | null) => void;
  buildings: Array<{ id: number; name: string }>;
  filteredSections: Array<{ id: number; name: string; buildingId: number }>;
  totalAmount: number;
  usedTotal: number;
  moneyType: string;
  summaryLabel?: string;
  onSettingsClick: () => void;
  page: number;
  size: number;
  total: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
  requestButton?: React.ReactNode;
  storageKey?: string; // localStorage key for saving selected building
}

const ALL_BUILDINGS_VALUE = 'all';
const ALL_SECTIONS_VALUE = 'all';

export const ResourceEstimateFilterBar = memo<ResourceEstimateFilterBarProps>(
  ({
    searchQuery,
    onSearchChange,
    buildingId,
    onBuildingChange,
    sectionId,
    onSectionChange,
    buildings,
    filteredSections,
    totalAmount,
    usedTotal,
    moneyType,
    summaryLabel,
    onSettingsClick,
    page,
    size,
    total,
    onPageChange,
    onSizeChange,
    requestButton,
    storageKey = 'resource-estimates-selected-building-id',
  }) => {
    const handleBuildingChange = useCallback(
      (val: string) => {
        onPageChange(0);
        onSectionChange(null);
        if (val === ALL_BUILDINGS_VALUE) {
          onBuildingChange(null);
          localStorage.removeItem(storageKey);
          return;
        }
        onBuildingChange(val);
        localStorage.setItem(storageKey, val);
      },
      [onBuildingChange, onSectionChange, onPageChange, storageKey]
    );

    const handleSectionChange = useCallback(
      (val: string) => {
        onPageChange(0);
        if (val === ALL_SECTIONS_VALUE) {
          onSectionChange(null);
          return;
        }
        onSectionChange(val);
      },
      [onSectionChange, onPageChange]
    );

    const handleSearchChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        onSearchChange(e.target.value);
        onPageChange(0);
      },
      [onSearchChange, onPageChange]
    );
    const hasRequest = !!requestButton;
    const hasPagination = total > 0;

    const gridCols =
      hasRequest && hasPagination
        ? 'grid-cols-9'
        : hasRequest
        ? 'grid-cols-7'
        : hasPagination
        ? 'grid-cols-8'
        : 'grid-cols-6';

    return (
      <div className="flex-shrink-0 bg-white border-b shadow-sm">
        <div className="px-2 pb-1">
          <div className={`grid items-center gap-2 ${gridCols}`}>
            {/* Search Input */}
            <div className="relative flex-1">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={18}
              />
              <Input
                type="text"
                placeholder="Қидирув..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="pl-10 h-9"
              />
            </div>

            {/* Building Filter */}
            <Select
              value={buildingId ?? ALL_BUILDINGS_VALUE}
              onValueChange={handleBuildingChange}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Обект" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_BUILDINGS_VALUE}>Обект</SelectItem>
                {buildings?.map((building) => (
                  <SelectItem key={building.id} value={building.id.toString()}>
                    {building.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Section Filter */}
            <Select
              value={sectionId ?? ALL_SECTIONS_VALUE}
              onValueChange={handleSectionChange}
              disabled={!filteredSections.length}
            >
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Бўлим" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_SECTIONS_VALUE}>Бўлим</SelectItem>
                {filteredSections.map((section) => (
                  <SelectItem key={section.id} value={section.id.toString()}>
                    {section.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Request Button (optional) */}
            {requestButton}

            {/* Summary */}
            <div className="col-span-2">
              <SummaryWithTooltip
                totalAmount={totalAmount}
                usedTotal={usedTotal}
                moneyType={moneyType}
                label={summaryLabel}
              />
            </div>

            {/* Settings button */}
            <Button
              variant="outline"
              size="sm"
              onClick={onSettingsClick}
              className="h-9 flex items-center gap-2 ml-auto"
            >
              <Settings2 size={16} />
              Устунлар
            </Button>

            {/* Pagination */}
            {total > 0 && (
              <TablePagination
                className="col-span-2"
                page={page}
                size={size}
                total={total}
                onPageChange={onPageChange}
                onSizeChange={onSizeChange}
              />
            )}
          </div>
        </div>
      </div>
    );
  }
);
ResourceEstimateFilterBar.displayName = 'ResourceEstimateFilterBar';
