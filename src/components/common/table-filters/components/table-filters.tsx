import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

export interface FilterOption {
  value: string | number;
  label: string;
}

export interface TableFilterConfig {
  id: string;
  label: string;
  type: "search" | "select" | "date" | "dateRange";
  options?: FilterOption[];
  placeholder?: string;
  width?: string;
}

interface TableFiltersProps {
  filters: Record<string, any>;
  onFilterChange: (filterId: string, value: any) => void;
  config: TableFilterConfig[];
  onClearFilters?: () => void;
  hasActiveFilters?: boolean;
  showClearButton?: boolean;
  className?: string;
}

export const TableFilters = ({
  filters,
  onFilterChange,
  config,
  onClearFilters,
  hasActiveFilters = false,
  showClearButton = true,
  className = "",
}: TableFiltersProps) => {
  const renderFilter = (filterConfig: TableFilterConfig) => {
    const value = filters[filterConfig.id] ?? null;

    switch (filterConfig.type) {
      case "search":
        return (
          <div
            key={filterConfig.id}
            className={`relative ${filterConfig.width || "flex-1 min-w-[200px]"}`}
          >
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={18}
            />
            <Input
              placeholder={filterConfig.placeholder || "Қидириш..."}
              value={value || ""}
              onChange={(e) => onFilterChange(filterConfig.id, e.target.value)}
              className="pl-10 h-9 border-gray-300 focus:border-[#635bff] focus:ring-[#635bff] text-sm"
            />
          </div>
        );

      case "select":
        return (
          <Select
            key={filterConfig.id}
            value={value?.toString() || "all"}
            onValueChange={(val) =>
              onFilterChange(filterConfig.id, val === "all" ? null : val)
            }
          >
            <SelectTrigger
              className={`h-9 ${filterConfig.width || "w-[120px]"}`}
            >
              <SelectValue placeholder={filterConfig.placeholder || filterConfig.label} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{filterConfig.label}</SelectItem>
              {filterConfig.options?.map((option) => (
                <SelectItem key={option.value} value={String(option.value)}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case "date":
        return (
          <Input
            key={filterConfig.id}
            type="date"
            value={value || ""}
            onChange={(e) => onFilterChange(filterConfig.id, e.target.value)}
            className={`h-9 text-xs ${filterConfig.width || "w-[140px]"}`}
            placeholder={filterConfig.placeholder}
          />
        );

      case "dateRange":
        const fromValue = filters[`${filterConfig.id}From`] || "";
        const toValue = filters[`${filterConfig.id}To`] || "";
        return (
          <div key={filterConfig.id} className="flex items-center gap-2">
            <Input
              type="date"
              value={fromValue}
              onChange={(e) =>
                onFilterChange(`${filterConfig.id}From`, e.target.value)
              }
              className={`h-9 text-xs ${filterConfig.width || "w-[140px]"}`}
              placeholder="Dan"
            />
            <span className="text-gray-400">-</span>
            <Input
              type="date"
              value={toValue}
              onChange={(e) =>
                onFilterChange(`${filterConfig.id}To`, e.target.value)
              }
              className={`h-9 text-xs ${filterConfig.width || "w-[140px]"}`}
              placeholder="Gacha"
            />
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className={`bg-white border-b shadow-sm ${className}`}>
      <div className="px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-wrap items-center gap-2">
          {config.map(renderFilter)}

          {showClearButton && hasActiveFilters && onClearFilters && (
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
        </div>
      </div>
    </div>
  );
};

