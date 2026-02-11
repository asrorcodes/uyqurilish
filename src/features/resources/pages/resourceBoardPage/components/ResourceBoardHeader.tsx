import { memo } from 'react';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';

interface ResourceBoardHeaderProps {
  search: string;
  page: number;
  pageSize: number;
  totalCount: number;
  onSearchChange: (value: string) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (size: number) => void;
}

export const ResourceBoardHeader = memo(function ResourceBoardHeader({
  search,
  onSearchChange,
}: ResourceBoardHeaderProps) {
  return (
    <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-sm px-6 py-4">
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
      </div>
    </div>
  );
});
