import { memo, useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, Package, TrendingUp, CheckCircle2, Clock } from 'lucide-react';
import { getWorksTable, getWorksTableDetail, type WorksTableItem, type WorksTableDetail } from '../api/boardApi';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { ViewCreatedWorkModal } from './ViewCreatedWorkModal';
import type { BoardWorkItem } from '../types';
import { useAppToast } from '@/components/common/Toast';

interface WorksTableProps {
  size?: number;
  searchQuery?: string;
}

export const WorksTable = memo(function WorksTable({
  size = 10,
  searchQuery,
}: WorksTableProps) {
  const toast = useAppToast();
  const [allData, setAllData] = useState<WorksTableItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [currentPage, setCurrentPage] = useState(0);
  const [total, setTotal] = useState(0);
  const observerTarget = useRef<HTMLTableRowElement>(null);
  
  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedWork, setSelectedWork] = useState<BoardWorkItem | null>(null);

  const fetchData = useCallback(async (pageNum: number, append = false) => {
    if (append) {
      setLoadingMore(true);
    } else {
      setLoading(true);
    }
    
    try {
      const res = await getWorksTable({ page: pageNum, size, search: searchQuery });
      const newData = res.data || [];
      const totalCount = res.metadata?.total || 0;
      
      if (append) {
        setAllData((prev) => {
          const updated = [...prev, ...newData];
          setHasMore(updated.length < totalCount);
          return updated;
        });
      } else {
        setAllData(newData);
        setHasMore(newData.length < totalCount);
      }
      
      setTotal(totalCount);
      setCurrentPage(pageNum);
    } catch (error) {
      console.error('Error fetching works table:', error);
      if (!append) {
        setAllData([]);
        setTotal(0);
        setHasMore(false);
      }
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, [size, searchQuery]);

  // Initial load
  useEffect(() => {
    setAllData([]);
    setCurrentPage(0);
    setHasMore(true);
    fetchData(0, false);
  }, [size, searchQuery]); // Size yoki searchQuery o'zgarganda qayta yuklash

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loading && !loadingMore) {
          const nextPage = currentPage + 1;
          fetchData(nextPage, true);
        }
      },
      { threshold: 0.1 }
    );

    const currentTarget = observerTarget.current;
    if (currentTarget) {
      observer.observe(currentTarget);
    }

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, loading, loadingMore, currentPage, fetchData]);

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
    return 'bg-red-500'; // 0% yoki ish boshlanmagan bo'lsa qizil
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

  // Transform WorksTableDetail to BoardWorkItem
  const transformDetailToBoardWorkItem = useCallback((detail: WorksTableDetail): BoardWorkItem => {
    const progress = detail.amount > 0 
      ? Math.round((detail.completeAmount / detail.amount) * 100) 
      : 0;
    
    return {
      id: detail.id,
      workType: detail.workType,
      workTypeId: 0,
      workCode: detail.workCode || undefined,
      categoryName: detail.workCategory,
      bossName: detail.username,
      boosId: undefined,
      unit: detail.unit,
      unitId: 0,
      amount: detail.amount,
      moneyType: '',
      moneyTypeId: detail.moneyTypeId,
      unitPrice: detail.unitPrice,
      status: 'CREATED',
      buildingName: detail.buildingName,
      buildingId: 0,
      buildingSectionName: detail.buildingSectionName,
      buildingSectionId: 0,
      requisitionId: undefined,
      requiredWorkId: detail.id,
      start: detail.startDate || new Date().toISOString(),
      end: detail.endDate || new Date().toISOString(),
      createdAt: undefined,
      comment: detail.comment,
      progress,
      completedAmount: detail.completeAmount,
      totalAmount: detail.amount,
      totalPrice: detail.amount * detail.unitPrice,
    };
  }, []);

  // Handle row click
  const handleRowClick = useCallback(async (item: WorksTableItem) => {
    try {
      setModalOpen(true);
      
      const detailResponse = await getWorksTableDetail(item.id);
      const detail = detailResponse.data;
      
      // Transform to BoardWorkItem format
      const boardWorkItem = transformDetailToBoardWorkItem(detail);
      setSelectedWork(boardWorkItem);
    } catch (error: any) {
      console.error('Error fetching work detail:', error);
      toast.error(
        'Хатолик',
        error?.response?.data?.message || "Маълумот юклашда хатолик"
      );
      setModalOpen(false);
      setSelectedWork(null);
    }
  }, [transformDetailToBoardWorkItem, toast]);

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
              {allData.length === 0 && !loading ? (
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
                <>
                  {allData.map((item, index) => {
                  const progress = calculateProgress(item);
                  const progressColor = getProgressColor(progress);
                  
                  const completePercentage = calculateCompletePercentage(item);
                  const progressPercentage = calculateProgressPercentage(item);
                  const restPercentage = calculateRestPercentage(item);

                  return (
                    <TableRow
                      key={item.id}
                      onClick={() => handleRowClick(item)}
                      className="border-b border-gray-100 hover:bg-gradient-to-r hover:from-blue-50/50 hover:to-transparent transition-all duration-200 group cursor-pointer"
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
                              style={{ width: `${progress === 0 ? 2 : Math.min(progress, 100)}%` }}
                            />
                          </div>
                          <span className="text-xs font-semibold text-gray-600 min-w-[35px]">
                            {progress}%
                          </span>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                  })}
                  
                  {/* Loading more indicator */}
                  {hasMore && (
                    <TableRow ref={observerTarget}>
                      <TableCell colSpan={8} className="text-center py-8">
                        {loadingMore && (
                          <div className="flex items-center justify-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin text-[#635bff]" />
                            <span className="text-sm text-gray-600">Юкланмоқда...</span>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  )}
                </>
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {/* Footer with total count */}
      {total > 0 && (
        <div className="border-t border-gray-200 bg-white/80 backdrop-blur-sm px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Кўрсатилмоқда: <span className="font-semibold text-gray-900">{allData.length}</span> / <span className="font-semibold text-gray-900">{total}</span>
            </div>
            {!hasMore && allData.length > 0 && (
              <div className="text-xs text-gray-500">
                Барча маълумотлар кўрсатилди
              </div>
            )}
          </div>
        </div>
      )}

      {/* Detail Modal */}
      {selectedWork && (
        <ViewCreatedWorkModal
          open={modalOpen}
          onOpenChange={(open) => {
            setModalOpen(open);
            if (!open) {
              setSelectedWork(null);
            }
          }}
          work={selectedWork}
        />
      )}
    </div>
  );
});