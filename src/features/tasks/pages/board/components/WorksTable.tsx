import { memo, useCallback, useEffect, useState } from 'react';
import { Loader2, Package, TrendingUp, CheckCircle2, Clock } from 'lucide-react';
import { getWorksTable, type WorksTableItem } from '../api/boardApi';
import { TablePagination } from '@/components/common/TablePagination';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

interface WorksTableProps {
  page: number;
  size: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
}

export const WorksTable = memo(function WorksTable({
  page,
  size,
  onPageChange,
  onSizeChange,
}: WorksTableProps) {
  const [data, setData] = useState<WorksTableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getWorksTable({ page, size });
      setData(res.data || []);
      setTotal(res.metadata?.total || 0);
    } catch (error) {
      console.error('Error fetching works table:', error);
      setData([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, size]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const formatNumber = useCallback((num: number | null) => {
    if (num === null || num === undefined) return '-';
    return new Intl.NumberFormat('ru-RU').format(num);
  }, []);

  const calculateProgress = useCallback((item: WorksTableItem) => {
    if (!item.amount || item.amount === 0) return 0;
    const completed = item.completeAmount || 0;
    return Math.round((completed / item.amount) * 100);
  }, []);

  const getProgressColor = useCallback((progress: number) => {
    if (progress >= 100) return 'bg-green-500';
    if (progress >= 50) return 'bg-blue-500';
    if (progress > 0) return 'bg-yellow-500';
    return 'bg-gray-300';
  }, []);

  const getCellBgColor = useCallback((percentage: number) => {
    if (percentage >= 70) return 'bg-green-100';
    if (percentage >= 40) return 'bg-yellow-100';
    return 'bg-red-100';
  }, []);

  const getTextColor = useCallback((percentage: number) => {
    if (percentage >= 70) return 'text-green-700';
    if (percentage >= 40) return 'text-yellow-700';
    return 'text-red-700';
  }, []);

  const calculateCompletePercentage = useCallback((item: WorksTableItem) => {
    if (!item.amount || item.amount === 0) return 0;
    const completed = item.completeAmount || 0;
    return Math.round((completed / item.amount) * 100);
  }, []);

  const calculateProgressPercentage = useCallback((item: WorksTableItem) => {
    if (!item.restPlanAmount || item.restPlanAmount === 0) return 0;
    const progress = item.progressAmount || 0;
    return Math.round((progress / item.restPlanAmount) * 100);
  }, []);

  const calculateRestPercentage = useCallback((item: WorksTableItem) => {
    if (!item.amount || item.amount === 0) return 0;
    const completed = item.completeAmount || 0;
    const rest = item.amount - completed;
    return Math.round((rest / item.amount) * 100);
  }, []);

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-slate-50 to-white rounded-xl border border-gray-200 shadow-sm">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 bg-[#635bff]/20 rounded-full blur-xl"></div>
            <Loader2 className="h-10 w-10 animate-spin text-[#635bff] relative" />
          </div>
          <div className="text-center space-y-1">
            <p className="text-sm font-medium text-gray-900">Маълумотлар юкланмоқда...</p>
            <p className="text-xs text-gray-500">Илтимос, бироз кутинг</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full flex flex-col bg-gradient-to-br rounded-xl border border-gray-200 shadow-lg overflow-hidden">
      {/* Header */}
      <div className="bg-gradient-to-r p-1 border-b border-[#635bff]/20">
        <div className="flex items-center gap-1">
          <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
            <Package className="h-4 w-4 " />
          </div>
          <div >
            <h1 className="font-bold">
              Жами: {total}
            </h1>
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto">
        <div className="min-w-full">
          <Table>
            <TableHeader className="sticky top-0 z-10 bg-gradient-to-b from-gray-50 to-white">
              <TableRow className="border-b-2 border-gray-200 hover:bg-transparent">
                <TableHead className="w-[70px] px-3 font-semibold text-gray-700 text-xs uppercase tracking-wider">
                  ID
                </TableHead>
                <TableHead className="font-semibold text-gray-700 text-xs uppercase tracking-wider">
                  Иш тури
                </TableHead>
                <TableHead className="text-right font-semibold text-gray-700 text-xs uppercase tracking-wider">
                  Режа
                </TableHead>
                <TableHead className="text-right font-semibold text-gray-700 text-xs uppercase tracking-wider">
                  Бажарилди
                </TableHead>
                <TableHead className="text-right font-semibold text-gray-700 text-xs uppercase tracking-wider">
                  Жараёнда
                </TableHead>
                <TableHead className="text-right font-semibold text-gray-700 text-xs uppercase tracking-wider">
                  Қолдиқ
                </TableHead>
                <TableHead className="w-[100px] font-semibold text-gray-700 text-xs uppercase tracking-wider">
                  Бирлик
                </TableHead>
                <TableHead className="w-[120px] font-semibold text-gray-700 text-xs uppercase tracking-wider">
                  Прогресс
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-16">
                    <div className="flex flex-col items-center gap-4">
                      <div className="p-4 bg-gray-100 rounded-full">
                        <Package className="h-8 w-8 text-gray-400" />
                      </div>
                      <div className="text-center space-y-1">
                        <p className="text-sm font-medium text-gray-900">Маълумот топилмади</p>
                        <p className="text-xs text-gray-500">Жадвалда кўрсатиш учун маълумот йўқ</p>
                      </div>
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                data.map((item, index) => {
                  const progress = calculateProgress(item);
                  const progressColor = getProgressColor(progress);
                  
                  const completePercentage = calculateCompletePercentage(item);
                  const progressPercentage = calculateProgressPercentage(item);
                  const restPercentage = calculateRestPercentage(item);

                  return (
                    <TableRow
                      key={item.id}
                      className="border-b border-gray-100 hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-transparent transition-all duration-200 group"
                    >
                      <TableCell className="font-semibold pl-3">
                        <div className="flex items-center">
                          <span className="text-xs">{index + 1}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="font-medium text-gray-900 group-hover:text-[#635bff] transition-colors">
                          {item.workType}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="font-semibold text-gray-900">
                          {formatNumber(item.amount)}
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        {item.completeAmount !== null ? (
                          <div className={`flex items-center justify-end gap-1.5 px-2 py-1 rounded ${getCellBgColor(completePercentage)}`}>
                            <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                            <span className={`font-semibold ${getTextColor(completePercentage)}`}>
                              {formatNumber(item.completeAmount)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        {item.progressAmount !== null ? (
                          <div className={`flex items-center justify-end gap-1.5 px-2 py-1 rounded ${getCellBgColor(progressPercentage)}`}>
                            <Clock className="h-3.5 w-3.5 text-blue-500" />
                            <span className={`font-semibold ${getTextColor(progressPercentage)}`}>
                              {formatNumber(item.progressAmount)}
                            </span>
                          </div>
                        ) : (
                          <span className="text-gray-400">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className={`flex items-center justify-end gap-1.5 px-2 py-1 rounded ${getCellBgColor(100 - restPercentage)}`}>
                          <TrendingUp className="h-3.5 w-3.5 text-orange-500" />
                          <span className={`font-semibold ${getTextColor(100 - restPercentage)}`}>
                            {formatNumber(item.restPlanAmount)}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="inline-flex items-center px-2.5 py-1 rounded-md bg-gray-100 text-xs font-medium text-gray-700">
                          {item.unit}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div className="flex-1 h-2 bg-gray-200 rounded-full overflow-hidden">
                            <div
                              className={`h-full ${progressColor} transition-all duration-500 rounded-full`}
                              style={{ width: `${Math.min(progress, 100)}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-gray-600 min-w-[35px]">
                            {progress}%
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Pagination */}
      {total > 0 && (
        <div className="border-t border-gray-200 bg-white/80 backdrop-blur-sm px-6 py-4">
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
        </div>
      )}
    </div>
  );
});