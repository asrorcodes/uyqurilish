import { useCallback, useRef } from "react";
import type { UIEvent } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Filter } from "lucide-react";
export interface WorkCategorySingleSelectFilterProps {
  value: string;
  onValueChange: (value: string) => void;
  categories: Array<{ id: number; name: string }>;
  hasMore: boolean;
  isLoadingMore: boolean;
  onLoadMore: () => void;
  /** Bo‘sh tanlov (masalan «Категория») */
  allValue?: string;
  placeholder?: string;
  triggerClassName?: string;
}

/**
 * Bitta tanlov (Select) + scroll orqali keyingi sahifa.
 */
export function WorkCategorySingleSelectFilter({
  value,
  onValueChange,
  categories,
  hasMore,
  isLoadingMore,
  onLoadMore,
  allValue = "all",
  placeholder = "Категория",
  triggerClassName = "h-9",
}: WorkCategorySingleSelectFilterProps) {
  const onLoadMoreRef = useRef(onLoadMore);
  onLoadMoreRef.current = onLoadMore;
  const lastLoadAtRef = useRef(0);

  const handleScroll = useCallback(
    (e: UIEvent<HTMLDivElement>) => {
      if (!hasMore || isLoadingMore) return;
      const el = e.target instanceof HTMLElement ? e.target : e.currentTarget;
      if (el.scrollHeight <= el.clientHeight + 1) return;
      // scrollTop=0 da "pastda" deb hisoblanib, ochilish bilan ketma-ket sahifalar ketmasin
      if (el.scrollTop < 8) return;
      const nearBottom =
        el.scrollTop + el.clientHeight >= el.scrollHeight - 24;
      if (!nearBottom) return;
      const now = Date.now();
      if (now - lastLoadAtRef.current < 450) return;
      lastLoadAtRef.current = now;
      onLoadMoreRef.current();
    },
    [hasMore, isLoadingMore],
  );

  return (
    <Select value={value} onValueChange={onValueChange}>
      <SelectTrigger className={triggerClassName}>
        <div className="flex items-center gap-1.5">
          <Filter size={14} />
          <SelectValue placeholder={placeholder} />
        </div>
      </SelectTrigger>
      <SelectContent
        position="item-aligned"
        className="max-h-72"
        onScrollCapture={handleScroll}
      >
        <SelectItem value={allValue}>{placeholder}</SelectItem>
        {categories.length > 0 ? (
          categories.map((category) => (
            <SelectItem key={category.id} value={String(category.id)}>
              {category.name}
            </SelectItem>
          ))
        ) : (
          <div className="px-2 py-1.5 text-sm text-gray-500">
            Маълумот йўқ
          </div>
        )}
        {isLoadingMore && (
          <div className="px-2 py-1.5 text-sm text-gray-500">
            Юкланмоқда...
          </div>
        )}
      </SelectContent>
    </Select>
  );
}
