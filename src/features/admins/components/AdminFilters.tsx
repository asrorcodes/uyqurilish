import { Search, Plus } from 'lucide-react';
import { forwardRef } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { TablePagination } from '@/components/common/table-pagination';

interface AdminFiltersProps {
  searchText: string;
  onSearchChange: (value: string) => void;
  page: number;
  size: number;
  total: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
  onAddNew: () => void;
}

export const EmployeeFilters = forwardRef<HTMLDivElement, AdminFiltersProps>(
  (
    {
      searchText,
      onSearchChange,
      page,
      size,
      total,
      onPageChange,
      onSizeChange,
      onAddNew,
    },
    ref
  ) => {
    return (
      <div ref={ref} className="w-full flex-shrink-0 bg-white ">
        <div className="px-4">
          <div className="flex items-center justify-between">
            {/* Search */}
            <div className="flex-1 max-w-[350px]">
              <div className="relative w-full">
                <Search
                  className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                  size={18}
                />
                <Input
                  placeholder="Қидириш..."
                  value={searchText}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full pl-10 h-9 border-gray-300 focus:border-[#635bff] focus:ring-[#635bff] text-sm"
                />
              </div>
            </div>

            <div className="flex gap-2">
              {/* Pagination */}
              <TablePagination
                page={page}
                size={size}
                total={total}
                onPageChange={onPageChange}
                onSizeChange={(newSize) => {
                  onSizeChange(newSize);
                  onPageChange(0);
                }}
              />

              {/* Add New Button */}
              <Button
                onClick={onAddNew}
                className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-9"
              >
                <Plus size={16} />
                Янги қўшиш
              </Button>
            </div>
          </div>
        </div>
      </div>
    );
  }
);

EmployeeFilters.displayName = 'EmployeeFilters';
