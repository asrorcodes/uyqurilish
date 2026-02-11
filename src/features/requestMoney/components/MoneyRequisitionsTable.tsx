import { memo, useCallback, useState, useEffect } from 'react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { useMoneyRequisitionsTable } from '../hooks/useMoneyRequisitionsTable';
import type { MoneyRequisitionItem, MoneyRequisitionStatus, MoneyBoardFiltersType } from '../types';
import { TablePagination } from '@/components/common/TablePagination';
import { formatCurrencyMln } from '../utils/format';

const formatDate = (iso: string | null | undefined) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '-';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
};


const STATUS_LABELS: Record<MoneyRequisitionStatus, string> = {
  PENDING: 'Кутилмоқда',
  ACCEPTED: 'Тасдиқланди',
  ARCHIVED: 'Архивланди',
};

const STATUS_BADGE: Record<string, { color: string; bg: string }> = {
  PENDING: { color: 'text-amber-700', bg: 'bg-amber-50' },
  ACCEPTED: { color: 'text-green-700', bg: 'bg-green-50' },
  ARCHIVED: { color: 'text-gray-700', bg: 'bg-gray-100' },
};

interface MoneyRequisitionsTableProps {
  filters: MoneyBoardFiltersType;
  refreshTrigger?: number;
  onRowClick?: (row: MoneyRequisitionItem) => void;
  /** Tugma yoki element – pagination qatorida (chap tomonda) koʻrsatiladi */
  action?: React.ReactNode;
}

export const MoneyRequisitionsTable = memo(function MoneyRequisitionsTable({
  filters,
  refreshTrigger,
  onRowClick,
  action,
}: MoneyRequisitionsTableProps) {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const statusFilter = filters.statusFilter ?? 'all';

  const { data, metadata, loading, isFetching, refetch } = useMoneyRequisitionsTable(
    filters,
    page,
    size,
    statusFilter
  );

  const total = metadata?.total ?? 0;
  const totalPages = Math.ceil(total / size) || 1;
  const currentPage = Math.min(page, Math.max(0, totalPages - 1));

  const handlePageChange = useCallback((newPage: number) => {
    setPage(Math.max(0, Math.min(newPage, totalPages - 1)));
  }, [totalPages]);

  const handleSizeChange = useCallback((newSize: number) => {
    setSize(newSize);
    setPage(0);
  }, []);

  useEffect(() => {
    if (refreshTrigger !== undefined && refreshTrigger > 0) {
      refetch();
    }
  }, [refreshTrigger, refetch]);

  return (
    <div className="flex flex-col gap-4 h-full overflow-hidden">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        {action != null ? <div className="shrink-0">{action}</div> : null}
        <TablePagination
          page={currentPage}
          size={size}
          total={total}
          onPageChange={handlePageChange}
          onSizeChange={handleSizeChange}
        />
      </div>

      <div className="flex-1 overflow-auto rounded-xl border border-gray-200 bg-white shadow-sm">
        {(loading || isFetching) && data.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-gray-500 text-sm">
            Маълумот юкланмоқда...
          </div>
        ) : data.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-gray-500 text-sm">
            Маълумот топилмади
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow className="border-b border-gray-200 bg-gray-50/80 hover:bg-gray-50/80">
                <TableHead className="w-12 h-11 text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4">#</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4">Сўралган сана</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4">Берилган сана</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4">Статус</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4">Фойдаланувчи</TableHead>
                <TableHead className="h-11 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4">Сўралди</TableHead>
                <TableHead className="h-11 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4">Берилди</TableHead>
                <TableHead className="h-11 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4 min-w-[100px]">Қолди</TableHead>
                <TableHead className="h-11 text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4 min-w-[120px]">Изоҳ</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.map((row, idx) => {
                const rest = row.finance?.rest ?? 0;
                const config = STATUS_BADGE[row.status] ?? STATUS_BADGE.PENDING;
                return (
                  <TableRow
                    key={row.id}
                    className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors cursor-pointer"
                    onClick={() => onRowClick?.(row)}
                  >
                    <TableCell className="font-medium text-gray-600 text-sm py-3 pl-4">
                      {(currentPage * size) + idx + 1}
                    </TableCell>
                    <TableCell className="text-sm text-gray-800 py-3 pl-4">{formatDate(row.date)}</TableCell>
                    <TableCell className="text-sm text-gray-800 py-3 pl-4">{formatDate(row.madeDate)}</TableCell>
                    <TableCell className="py-3 pl-4">
                      <span className={`inline-flex px-2.5 py-1 rounded-md text-xs font-medium ${config.color} ${config.bg}`}>
                        {STATUS_LABELS[row.status] ?? row.status}
                      </span>
                    </TableCell>
                    <TableCell className="font-medium text-gray-900 text-sm py-3 pl-4">{row.userName}</TableCell>
                    <TableCell className="text-right text-sm text-gray-800 py-3 pl-4">
                      {formatCurrencyMln(row.finance?.total ?? 0, row.finance?.moneyType ?? 'UZS')}
                    </TableCell>
                    <TableCell className="text-right text-sm py-3 pl-4">
                      <span className={`font-medium ${row.finance?.made ? 'text-green-600' : 'text-gray-800'}`}>
                        {formatCurrencyMln(row.finance?.made ?? 0, row.finance?.moneyType ?? 'UZS')}
                      </span>
                    </TableCell>
                    <TableCell className={`text-right text-sm font-medium py-3 pl-4 ${rest > 0 ? 'text-green-600' : rest < 0 ? 'text-red-600' : 'text-gray-800'}`}>
                      {formatCurrencyMln(rest, row.finance?.moneyType ?? 'UZS')}
                    </TableCell>
                    <TableCell className="text-sm text-gray-600 py-3 pl-4 max-w-[200px] truncate" title={row.comment ?? ''}>
                      {row.comment?.trim() || '-'}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </div>
    </div>
  );
});
