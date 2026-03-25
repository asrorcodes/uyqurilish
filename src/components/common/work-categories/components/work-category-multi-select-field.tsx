import { useMemo } from "react";
import { MultiSelectEditableCombobox } from "@/components/common/multi-select-editable-combobox";
import type { WorkCategoryItem } from "@/types/categories";

const ALL_VALUE = "__ALL__";

export interface WorkCategoryMultiSelectFieldProps {
  values: string[];
  onChange: (values: string[]) => void;
  categories: WorkCategoryItem[];
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  onSearchChange?: (value: string) => void;
  placeholder?: string;
  /** Tashqi div (masalan `w-[130px]`) */
  className?: string;
  /** Kanban: "Барчаси" + `__ALL__` mantiq */
  includeAllOption?: boolean;
  allOptionLabel?: string;
}

/**
 * Kategoriya multi-select (ma’lumot parentdagi infinite querydan keladi).
 */
export function WorkCategoryMultiSelectField({
  values,
  onChange,
  categories,
  hasMore,
  isLoadingMore,
  onLoadMore,
  onSearchChange,
  placeholder = "Категория",
  className,
  includeAllOption = false,
  allOptionLabel = "Барчаси",
}: WorkCategoryMultiSelectFieldProps) {
  const options = useMemo(() => {
    const mapped = categories.map((c) => ({
      label: c.name,
      value: String(c.id),
    }));
    if (includeAllOption) {
      return [{ label: allOptionLabel, value: ALL_VALUE }, ...mapped];
    }
    return mapped;
  }, [categories, includeAllOption, allOptionLabel]);

  return (
    <div className={className}>
      <MultiSelectEditableCombobox
        values={values}
        options={options}
        onChange={onChange}
        placeholder={placeholder}
        searchPlaceholder="Қидириш..."
        emptyMessage="Натижа топилмади"
        allowCustomValue={false}
        hasMore={hasMore}
        isLoadingMore={isLoadingMore}
        onLoadMore={onLoadMore}
        onSearchChange={onSearchChange}
        enableClientFilter={!onSearchChange}
      />
    </div>
  );
}
