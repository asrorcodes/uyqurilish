import { memo, useCallback, useMemo } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Plus, Package, Settings2 } from "lucide-react";
import { MultiSelectEditableCombobox } from "@/components/common/multi-select-editable-combobox";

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
  selectedBuilding: string[];
  selectedCategory: string[];
  selectedUnit: string[];
  onBuildingChange: (values: string[]) => void;
  onCategoryChange: (values: string[]) => void;
  onUnitChange: (values: string[]) => void;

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

    // Helpers for multiselect options
    const buildingSelectOptions = useMemo(
      () => [
        { label: "Объектлар", value: "all" },
        ...buildingOptions.map((opt) => ({
          label: opt.name,
          value: opt.value,
        })),
      ],
      [buildingOptions],
    );

    const categorySelectOptions = useMemo(
      () => [
        { label: "Категориялар", value: "all" },
        ...categoryOptions.map((opt) => ({
          label: opt.name,
          value: opt.value,
        })),
      ],
      [categoryOptions],
    );

    const unitSelectOptions = useMemo(
      () => [
        { label: "Бирликлар", value: "all" },
        ...unitOptions.map((opt) => ({
          label: opt.name,
          value: opt.value,
        })),
      ],
      [unitOptions],
    );

    const handleMultiChange = useCallback(
      (
        currentValues: string[],
        newValues: string[],
        onChange: (vals: string[]) => void,
      ) => {
        // UI treats empty state as if "all" is selected
        const hadAll =
          currentValues.length === 0 || currentValues.includes("all");
        const hasAllNow = newValues.includes("all");

        if (hasAllNow && !hadAll) {
          // User explicitly clicked "All" while other items were selected
          onChange([]);
          return;
        }

        if (hasAllNow && newValues.length > 1) {
          // "All" was selected (or fallback) and user added specific items
          onChange(newValues.filter((v) => v !== "all"));
          return;
        }

        if (newValues.length === 1 && newValues[0] === "all") {
          onChange([]);
          return;
        }

        onChange(newValues);
      },
      [],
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
              <MultiSelectEditableCombobox
                values={
                  selectedBuilding.length === 0 ? ["all"] : selectedBuilding
                }
                options={buildingSelectOptions}
                onChange={(vals) =>
                  handleMultiChange(selectedBuilding, vals, onBuildingChange)
                }
                placeholder="Объект"
                allowCustomValue={false}
              />
            </div>
          )}

          {/* Category select */}
          <div className="w-[180px] flex-shrink-0">
            <MultiSelectEditableCombobox
              values={
                selectedCategory.length === 0 ? ["all"] : selectedCategory
              }
              options={categorySelectOptions}
              onChange={(vals) =>
                handleMultiChange(selectedCategory, vals, onCategoryChange)
              }
              placeholder="Категория"
              allowCustomValue={false}
            />
          </div>

          {/* Unit select */}
          <div className="w-[150px] flex-shrink-0">
            <MultiSelectEditableCombobox
              values={selectedUnit.length === 0 ? ["all"] : selectedUnit}
              options={unitSelectOptions}
              onChange={(vals) =>
                handleMultiChange(selectedUnit, vals, onUnitChange)
              }
              placeholder="Бирлик"
              allowCustomValue={false}
            />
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
