import { memo } from "react";
import { Search, Archive } from "lucide-react";
import { Input } from "@/components/ui/input";

interface ResourceBoardHeaderProps {
  search: string;
  page: number;
  pageSize: number;
  totalCount: number;
  onSearchChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
  showArchived?: boolean;
  onShowArchivedChange?: (show: boolean) => void;
}

export const ResourceBoardHeader = memo(function ResourceBoardHeader({
  search,
  onSearchChange,
  showArchived = false,
  onShowArchivedChange,
}: ResourceBoardHeaderProps) {
  return (
    <div className="z-10 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-sm px-6 py-4 shrink-0">
      <div className="flex items-center justify-between gap-4">
        {/* Қидириш */}
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
          <Input
            placeholder="Сўровлар бўйича қидириш..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="pl-9 h-10 border-gray-300 focus:border-blue-400 focus:ring-blue-400"
          />
        </div>
        {/* Архивни кўрсатиш / беркитиш – faqat status=ARCHIVED so'rovlarni oladi */}
        {onShowArchivedChange && (
          <button
            type="button"
            onClick={() => onShowArchivedChange(!showArchived)}
            className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-medium transition-colors shrink-0 ${
              showArchived
                ? "bg-slate-600 text-white hover:bg-slate-700 shadow-sm"
                : "bg-white border border-slate-300 text-slate-700 hover:bg-slate-50"
            }`}
            title={showArchived ? "Архивни беркитиш" : "Архивни кўрсатиш"}
          >
            <Archive className="size-4" />
            <span>
              {showArchived ? "Архивни беркитиш" : "Архивни кўрсатиш"}
            </span>
          </button>
        )}
      </div>
    </div>
  );
});
