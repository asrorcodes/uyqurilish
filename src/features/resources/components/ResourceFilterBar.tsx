import { memo, useCallback } from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Search, Plus, Package, Settings2 } from "lucide-react";

interface FilterOption {
  id: number;
  name: string;
  value: string;
}

interface ResourceFilterBarProps {
  // Search
  searchQuery: string;
  onSearchChange: (value: string) => void;
  searchPlaceholder?: string;
  isForeman: boolean;

  // Filters
  selectedBuilding: string;
  selectedCategory: string;
  selectedUnit: string;
  onBuildingChange: (value: string) => void;
  onCategoryChange: (value: string) => void;
  onUnitChange: (value: string) => void;

  // Options
  buildingOptions: FilterOption[];
  categoryOptions: FilterOption[];
  unitOptions: FilterOption[];

  // Actions
  onAddClick: () => void;
  isAddingNew: boolean;
  addButtonLabel: string;

  // Request button
  canCreate?: boolean;
  selectedCount: number;
  onRequestClick: () => void;

  // Settings
  onSettingsClick: () => void;

  // Pagination (optional - for lazy loading)
  page?: number;
  size?: number;
  total?: number;
  onPageChange?: (page: number) => void;
  onSizeChange?: (size: number) => void;
  // Pagination data from pages
  totalCount?: number;
  displayedCount?: number;
  hasMore?: boolean;

  hideBuildingFilter?: boolean;
}

export const ResourceFilterBar = memo(
  ({
    searchQuery,
    onSearchChange,
    searchPlaceholder = "Қидириш...",
    selectedBuilding,
    selectedCategory,
    selectedUnit,
    onBuildingChange,
    onCategoryChange,
    onUnitChange,
    buildingOptions,
    categoryOptions,
    unitOptions,
    onAddClick,
    isAddingNew,
    addButtonLabel,
    canCreate = false,
    selectedCount,
    onRequestClick,
    onSettingsClick,
    isForeman,
    hideBuildingFilter = false,
    totalCount,
    displayedCount,
  }: ResourceFilterBarProps) => {
    const handleSearchInputChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        onSearchChange(e.target.value);
      },
      [onSearchChange],
    );

    return (
      <div className="flex-shrink-0 bg-white border-b shadow-sm">
        <div
          className="flex items-center justify-start gap-2 p-2 overflow-x-auto"
          style={{ scrollbarWidth: "none" }}
        >
          {/* Search */}
          <div className="relative min-w-[250px]">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={18}
            />
            <Input
              type="search"
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={handleSearchInputChange}
              className="pl-10 h-9"
            />
          </div>

          {/* Building select */}
          {!hideBuildingFilter && (
            <div className="w-[200px] flex-shrink-0">
              <Select value={selectedBuilding} onValueChange={onBuildingChange}>
                <SelectTrigger className="h-9">
                  <SelectValue placeholder="Объект танланг" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Объектлар</SelectItem>
                  {buildingOptions.map((item) => (
                    <SelectItem key={item.id} value={item.value}>
                      {item.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Category select */}
          <div className="w-[180px] flex-shrink-0">
            <Select value={selectedCategory} onValueChange={onCategoryChange}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Категория танланг" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Категориялар</SelectItem>
                {categoryOptions.map((cat) => (
                  <SelectItem key={cat.id} value={cat.value}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Unit select */}
          <div className="w-[150px] flex-shrink-0">
            <Select value={selectedUnit} onValueChange={onUnitChange}>
              <SelectTrigger className="h-9">
                <SelectValue placeholder="Бирлик танланг" />
              </SelectTrigger>
              <SelectContent className="max-h-[500px]">
                <SelectItem value="all">Бирликлар</SelectItem>
                {unitOptions.map((u) => (
                  <SelectItem key={u.id} value={u.value}>
                    {u.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Add button */}
          {!isForeman && (
            <Button
              className="flex items-center gap-1 bg-[#635bff] text-white h-9 text-xs flex-shrink-0 whitespace-nowrap"
              onClick={onAddClick}
              disabled={isAddingNew}
            >
              <Plus className="w-2 h-2" /> {addButtonLabel}
            </Button>
          )}

          {/* Request button */}
          {canCreate && (
            <Button
              className={`flex items-center gap-2 justify-center h-9 flex-shrink-0 whitespace-nowrap ${
                selectedCount > 0
                  ? "bg-orange-500 hover:bg-orange-600 text-white"
                  : "bg-gray-200 text-gray-600"
              } text-xs`}
              disabled={selectedCount === 0}
              onClick={onRequestClick}
            >
              <Package className="w-4 h-4" /> Resurs so'rash ({selectedCount})
            </Button>
          )}

          {/* Pagination Info */}
          {totalCount !== undefined &&
            displayedCount !== undefined &&
            totalCount > 0 && (
              <div className="flex items-center text-sm text-gray-600 h-9 px-2 ml-auto flex-shrink-0 whitespace-nowrap">
                Кўрсатилмоқда:{" "}
                <span className="font-semibold text-gray-900 mx-1">
                  {displayedCount}
                </span>{" "}
                /{" "}
                <span className="font-semibold text-gray-900 mx-1">
                  {totalCount}
                </span>
              </div>
            )}

          {/* Settings button */}
          <Button
            variant="outline"
            size="sm"
            onClick={onSettingsClick}
            className={`h-9 flex items-center gap-2 flex-shrink-0 whitespace-nowrap ${totalCount === undefined ? "ml-auto" : ""}`}
          >
            <Settings2 size={16} />
            Устунлар
          </Button>
        </div>
      </div>
    );
  },
);

ResourceFilterBar.displayName = "ResourceFilterBar";
