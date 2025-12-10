import { memo, useMemo, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ChevronLeft, ChevronRight } from 'lucide-react';

interface TablePaginationProps {
  page: number;
  size: number;
  total: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
  sizeOptions?: number[];
  showSizeSelector?: boolean;
  className?: string;
}

export const TablePagination = memo(
  ({
    page,
    size,
    total,
    onPageChange,
    onSizeChange,
    sizeOptions = [10, 20, 50, 100],
    showSizeSelector = true,
    className = '',
  }: TablePaginationProps) => {
    const totalPages = useMemo(
      () => Math.max(1, Math.ceil(total / size)),
      [total, size]
    );

    const handleSizeChange = useCallback(
      (value: string) => {
        onSizeChange(Number(value));
        onPageChange(0); // Reset to first page when size changes
      },
      [onSizeChange, onPageChange]
    );

    const handlePrevPage = useCallback(() => {
      onPageChange(Math.max(0, page - 1));
    }, [onPageChange, page]);

    const handleNextPage = useCallback(() => {
      onPageChange(page + 1);
    }, [onPageChange, page]);

    return (
      <div className={`flex items-center justify-center gap-1 ${className}`}>
        {showSizeSelector && (
          <Select value={String(size)} onValueChange={handleSizeChange}>
            <SelectTrigger className="w-[65px] h-9">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {sizeOptions.map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}

        <Button
          variant="outline"
          size="icon"
          onClick={handlePrevPage}
          disabled={page === 0}
          className="h-8 w-8 rounded-full"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>

        <div className="min-w-[90px] px-3 h-8 rounded-full bg-gray-100 flex items-center justify-center text-sm flex-nowrap">
          {page + 1} / {totalPages} ({total.toLocaleString()})
        </div>

        <Button
          variant="outline"
          size="icon"
          onClick={handleNextPage}
          disabled={page >= totalPages - 1}
          className="h-8 w-8 rounded-full"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      //   <div className={`flex items-center gap-1 ${className}`}>
      //     {showSizeSelector && (
      //       <Select value={String(size)} onValueChange={handleSizeChange}>
      //         <SelectTrigger className="w-[70px] h-9">
      //           <SelectValue />
      //         </SelectTrigger>
      //         <SelectContent>
      //           {sizeOptions.map((option) => (
      //             <SelectItem key={option} value={String(option)}>
      //               {option}
      //             </SelectItem>
      //           ))}
      //         </SelectContent>
      //       </Select>
      //     )}

      //     <Button
      //       variant="outline"
      //       size="sm"
      //       onClick={handlePrevPage}
      //       disabled={page === 0}
      //       className="h-9 w-9"
      //     >
      //       <ChevronLeft className="h-4 w-4" />
      //     </Button>

      //     <span className="text-sm text-gray-600 min-w-[120px] text-center">
      //       {currentPage}/{totalPages} (Жами: {total.toLocaleString()})
      //     </span>

      //     <Button
      //       variant="outline"
      //       size="sm"
      //       onClick={handleNextPage}
      //       disabled={currentPage >= totalPages}
      //       className="h-9 w-9"
      //     >
      //       <ChevronRight className="h-4 w-4" />
      //     </Button>
      //   </div>
    );
  }
);

TablePagination.displayName = 'TablePagination';
