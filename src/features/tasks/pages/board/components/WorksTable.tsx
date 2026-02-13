import { memo, useCallback, useEffect, useRef, useState, useMemo } from 'react';
import {
  Loader2,
  Package,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertCircle,
} from 'lucide-react';
import {
  getWorksTableDetail,
  type WorksTableItem,
  type WorksTableDetail,
} from '../api/boardApi';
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
import { useDebounce } from '@/features/resources/pages/resourceBoardPage/hooks/useDebounce';
import { useWorksTableInfiniteQuery } from '../hooks/useWorksTableQuery';

interface WorksTableProps {
  size?: number;
  searchQuery?: string;
  refreshTrigger?: number; // Trigger refresh when this changes
  /** Board cache'dan kelgan ma'lumotlar – berilsa API so'rov yuborilmaydi */
  dataFromBoard?: WorksTableItem[] | null;
}

export const WorksTable = memo(function WorksTable({
  size = 20,
  searchQuery,
  refreshTrigger,
  dataFromBoard,
}: WorksTableProps) {
  const toast = useAppToast();
  const observerTarget = useRef<HTMLTableRowElement>(null);

  // Debounced search
  const debouncedSearch = useDebounce(searchQuery || '', 500);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [selectedWork, setSelectedWork] = useState<BoardWorkItem | null>(null);

  // dataFromBoard berilganda client-side pagination (nechta qator ko'rsatilgani)
  const [visibleCount, setVisibleCount] = useState(size);

  const useBoardCache = Array.isArray(dataFromBoard);

  // dataFromBoard bo'lsa: filter + client-side pagination
  const boardCacheFiltered = useMemo(() => {
    if (!useBoardCache || !dataFromBoard) return [];
    const q = (debouncedSearch || '').trim().toLowerCase();
    if (!q) return dataFromBoard;
    return dataFromBoard.filter(
      (item) =>
        item.workType?.toLowerCase().includes(q) ||
        item.workCode?.toLowerCase().includes(q) ||
        item.workCategory?.toLowerCase().includes(q) ||
        item.buildingName?.toLowerCase().includes(q) ||
        item.username?.toLowerCase().includes(q)
    );
  }, [useBoardCache, dataFromBoard, debouncedSearch]);

  const boardCachePaginated = useMemo(
    () => boardCacheFiltered.slice(0, visibleCount),
    [boardCacheFiltered, visibleCount]
  );

  const hasMoreFromBoardCache = visibleCount < boardCacheFiltered.length;
  const loadMoreFromBoardCache = useCallback(() => {
    setVisibleCount((prev) => prev + size);
  }, [size]);

  // dataFromBoard bo'lmaganda API orqali (useWorksTableInfiniteQuery)
  const queryResult = useWorksTableInfiniteQuery(
    { size, search: debouncedSearch },
    { enabled: !useBoardCache }
  );

  const allData = useBoardCache ? boardCachePaginated : queryResult.data;
  const total = useBoardCache ? boardCacheFiltered.length : queryResult.total;
  const loading = useBoardCache ? false : queryResult.loading;
  const error = useBoardCache ? null : queryResult.error;
  const isError = useBoardCache ? false : queryResult.isError;
  const isFetching = useBoardCache ? false : queryResult.isFetching;
  const fetchNextPage = useBoardCache ? loadMoreFromBoardCache : queryResult.fetchNextPage;
  const hasNextPage = useBoardCache ? hasMoreFromBoardCache : queryResult.hasNextPage;
  const isFetchingNextPage = useBoardCache ? false : queryResult.isFetchingNextPage;
  const refetch = queryResult.refetch;

  // dataFromBoard o'zgarganda visibleCount ni qayta boshlash
  useEffect(() => {
    if (useBoardCache) setVisibleCount(size);
  }, [useBoardCache, size, dataFromBoard]);

  // refreshTrigger faqat API rejimida ishlaydi (board cache parentda yangilanadi)
  useEffect(() => {
    if (!useBoardCache && refreshTrigger !== undefined && refreshTrigger > 0) {
      refetch();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshTrigger, useBoardCache]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    // Wait for observerTarget to be set
    if (!observerTarget.current || !hasNextPage) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (
          entry.isIntersecting &&
          hasNextPage &&
          !loading &&
          !isFetchingNextPage
        ) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 }
    );

    const currentTarget = observerTarget.current;
    observer.observe(currentTarget);

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasNextPage, loading, isFetchingNextPage, fetchNextPage]);

  const formatNumber = useCallback((num: number | null) => {
    if (num === null || num === undefined) return '-';
    return new Intl.NumberFormat('ru-RU').format(num);
  }, []);

  const calculateProgress = useCallback((item: WorksTableItem) => {
    if (item.completePercent != null && item.completePercent !== undefined)
      return item.completePercent;
    if (!item.amount || item.amount === 0) return 0;
    const completed = item.completeAmount ?? 0;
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
    if (item.completePercent != null && item.completePercent !== undefined)
      return item.completePercent;
    if (!item.amount || item.amount === 0) return 0;
    const completed = item.completeAmount ?? 0;
    return Math.round((completed / item.amount) * 100);
  }, []);

  const calculateProgressPercentage = useCallback((item: WorksTableItem) => {
    if (!item.restPlanAmount || item.restPlanAmount === 0) return 0;
    const progress = item.progressAmount ?? 0;
    return Math.round((progress / item.restPlanAmount) * 100);
  }, []);

  const calculateRestPercentage = useCallback((item: WorksTableItem) => {
    if (!item.amount || item.amount === 0) return 0;
    const completed = item.completeAmount ?? 0;
    const rest = item.amount - completed;
    return Math.round((rest / item.amount) * 100);
  }, []);

  // Transform WorksTableDetail to BoardWorkItem
  const transformDetailToBoardWorkItem = useCallback(
    (detail: WorksTableDetail): BoardWorkItem => {
      const progress =
        detail.amount > 0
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
        buildingColor: null
      };
    },
    []
  );

  // Transform WorksTableItem to BoardWorkItem (list item already has full fields from works/boards/requires)
  const createPartialBoardWorkItem = useCallback(
    (item: WorksTableItem): BoardWorkItem => {
      const completeAmount = item.completeAmount ?? 0;
      const progress =
        item.completePercent != null && item.completePercent !== undefined
          ? item.completePercent
          : item.amount > 0
            ? Math.round((completeAmount / item.amount) * 100)
            : 0;

      return {
        id: item.id,
        workType: item.workType,
        workTypeId: 0,
        workCode: item.workCode ?? undefined,
        categoryName: item.workCategory ?? '',
        bossName: item.username ?? '',
        boosId: undefined,
        unit: item.unit,
        unitId: 0,
        amount: item.amount,
        moneyType: '',
        moneyTypeId: item.moneyTypeId ?? 0,
        unitPrice: item.unitPrice ?? 0,
        status: 'CREATED',
        buildingName: item.buildingName ?? '',
        buildingId: 0,
        buildingSectionName: item.buildingSectionName ?? '',
        buildingSectionId: 0,
        requisitionId: undefined,
        requiredWorkId: item.id,
        start: item.startDate ? new Date(item.startDate).toISOString() : new Date().toISOString(),
        end: item.endDate ? new Date(item.endDate).toISOString() : new Date().toISOString(),
        createdAt: undefined,
        comment: item.comment ?? null,
        progress,
        completedAmount: completeAmount,
        totalAmount: item.amount,
        totalPrice: item.amount * (item.unitPrice ?? 0),
        buildingColor: null
      };
    },
    []
  );

  // Handle row click - open modal immediately, load details in background
  const handleRowClick = useCallback(
    async (item: WorksTableItem) => {
      try {
        // 1. Open modal immediately with partial data
        const partialWork = createPartialBoardWorkItem(item);
        setSelectedWork(partialWork);
        setModalOpen(true);

        // 2. Load full details in background
        const detailResponse = await getWorksTableDetail(item.id);
        const detail = detailResponse.data;

        // 3. Update with full data
        const fullBoardWorkItem = transformDetailToBoardWorkItem(detail);
        setSelectedWork(fullBoardWorkItem);
      } catch (error: any) {
        console.error('Error fetching work detail:', error);
        // Don't close modal, just show error
        if (error.name !== 'CanceledError' && error.name !== 'AbortError') {
          toast.error(
            'Хатолик',
            error?.response?.data?.message ||
              'Қўшимча маълумотларни юклашда хатолик'
          );
        }
      }
    },
    [createPartialBoardWorkItem, transformDetailToBoardWorkItem, toast]
  );

  // Memoize empty state
  const emptyState = useMemo(
    () => (
      <TableRow>
        <TableCell colSpan={8} className="text-center py-16">
          <div className="flex flex-col items-center gap-4">
            <div className="p-4 bg-gray-100 rounded-full">
              <Package className="h-8 w-8 text-gray-400" />
            </div>
            <div className="text-center space-y-1">
              <p className="text-sm font-medium text-gray-900">
                Маълумот топилмади
              </p>
              <p className="text-xs text-gray-500">
                Жадвалда кўрсатиш учун маълумот йўқ
              </p>
            </div>
          </div>
        </TableCell>
      </TableRow>
    ),
    []
  );

  if (isError) {
    return (
      <div className="h-full flex items-center justify-center">
        <div className="text-center space-y-4">
          <div className="flex flex-col items-center gap-3">
            <div className="p-4 bg-red-100 rounded-full">
              <AlertCircle className="h-8 w-8 text-red-600" />
            </div>
            <div className="text-red-600 text-lg font-semibold">
              Хатолик юз берди
            </div>
          </div>
          <div className="text-sm text-gray-600">{error?.message}</div>
          <button
            onClick={() => refetch()}
            className="px-4 py-2 bg-[#635bff] text-white rounded-lg hover:bg-[#5548d9] transition-colors text-sm font-medium"
          >
            Қайта юклаш
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="h-full flex items-center justify-center bg-gradient-to-br from-slate-50 to-white rounded-xl border border-gray-200 shadow-sm">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="absolute inset-0 bg-[#635bff]/20 rounded-full blur-xl"></div>
            <Loader2 className="h-10 w-10 animate-spin text-[#635bff] relative" />
          </div>
          <div className="text-center space-y-1">
            <p className="text-sm font-medium text-gray-900">
              Маълумотлар юкланмоқда...
            </p>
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
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1">
            <div className="p-2 bg-white/20 rounded-lg backdrop-blur-sm">
              <Package className="h-4 w-4 " />
            </div>
            <div>
              <h1 className="font-bold">Жами: {total}</h1>
            </div>
          </div>
          {/* Loading indicator */}
          {isFetching && (
            <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 rounded-full">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#635bff]" />
              <span className="text-xs text-[#635bff] font-medium">
                Қидирилмоқда...
              </span>
            </div>
          )}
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
                emptyState
              ) : (
                <>
                  {allData.map((item, index) => {
                    const progress = calculateProgress(item);
                    const progressColor = getProgressColor(progress);

                    const completePercentage =
                      calculateCompletePercentage(item);
                    const progressPercentage =
                      calculateProgressPercentage(item);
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
                            <div
                              className={`flex items-center justify-end gap-1.5 px-2 py-1 rounded ${getCellBgColor(completePercentage)}`}
                            >
                              <CheckCircle2 className="h-3.5 w-3.5 text-green-500" />
                              <span
                                className={`font-semibold ${getTextColor(completePercentage)}`}
                              >
                                {formatNumber(item.completeAmount)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          {item.progressAmount !== null ? (
                            <div
                              className={`flex items-center justify-end gap-1.5 px-2 py-1 rounded ${getCellBgColor(progressPercentage)}`}
                            >
                              <Clock className="h-3.5 w-3.5 text-blue-500" />
                              <span
                                className={`font-semibold ${getTextColor(progressPercentage)}`}
                              >
                                {formatNumber(item.progressAmount)}
                              </span>
                            </div>
                          ) : (
                            <span className="text-gray-400">-</span>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div
                            className={`flex items-center justify-end gap-1.5 px-2 py-1 rounded ${getCellBgColor(100 - restPercentage)}`}
                          >
                            <TrendingUp className="h-3.5 w-3.5 text-orange-500" />
                            <span
                              className={`font-semibold ${getTextColor(100 - restPercentage)}`}
                            >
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
                                style={{
                                  width: `${progress === 0 ? 2 : Math.min(progress, 100)}%`,
                                }}
                              />
                            </div>
                            <span className="text-xs font-semibold text-gray-600 min-w-[35px]">
                              {progress.toFixed(3)}%
                            </span>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}

                  {/* Loading more indicator */}
                  {hasNextPage && (
                    <TableRow ref={observerTarget}>
                      <TableCell colSpan={8} className="text-center py-8">
                        {isFetchingNextPage && (
                          <div className="flex items-center justify-center gap-2">
                            <Loader2 className="h-4 w-4 animate-spin text-[#635bff]" />
                            <span className="text-sm text-gray-600">
                              Юкланмоқда...
                            </span>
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
              Кўрсатилмоқда:{' '}
              <span className="font-semibold text-gray-900">
                {allData.length}
              </span>{' '}
              / <span className="font-semibold text-gray-900">{total}</span>
            </div>
            {!hasNextPage && allData.length > 0 && (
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
