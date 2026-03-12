/**
 * WorksTable — доска жадвал кўриниши.
 * Маълумот useWorksTableData, ҳисобловчилар useWorksTableHelpers, модал useWorksTableModal да.
 */
import { memo, useMemo } from "react";
import {
  Loader2,
  Package,
  TrendingUp,
  CheckCircle2,
  Clock,
  AlertCircle,
} from "lucide-react";
import { TruncatedTextWithTooltip } from "@/components/common/TruncatedTextWithTooltip";
import type { WorksTableItem } from "../api/boardApi";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ViewCreatedWorkModal } from "./modals";
import { useAppToast } from "@/components/common/Toast";
import { useWorksTableData } from "../hooks/useWorksTableData";
import { useWorksTableHelpers } from "../hooks/useWorksTableHelpers";
import { useWorksTableModal } from "../hooks/useWorksTableModal";

export interface WorksTableProps {
  size?: number;
  searchQuery?: string;
  refreshTrigger?: number;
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

  const {
    allData,
    total,
    loading,
    error,
    isError,
    isFetching,
    hasNextPage,
    isFetchingNextPage,
    refetch,
    observerTarget,
  } = useWorksTableData({
    size,
    searchQuery,
    dataFromBoard,
    refreshTrigger,
  });

  const {
    formatNumber,
    calculateProgress,
    getProgressColor,
    getCellBgColor,
    getTextColor,
    calculateCompletePercentage,
    calculateProgressPercentage,
    calculateRestPercentage,
    createPartialBoardWorkItem,
  } = useWorksTableHelpers();

  const {
    modalOpen,
    selectedWork,
    handleRowClick,
    handleModalOpenChange,
  } = useWorksTableModal({
    createPartialBoardWorkItem,
    toast,
  });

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
    [],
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
            <div className="absolute inset-0 bg-[#635bff]/20 rounded-full blur-xl" />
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
                            <TruncatedTextWithTooltip
                              text={item.workType}
                              maxLength={40}
                              className="block truncate"
                              side="top"
                            />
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

      {total > 0 && (
        <div className="border-t border-gray-200 bg-white/80 backdrop-blur-sm px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              Кўрсатилмоқда:{" "}
              <span className="font-semibold text-gray-900">
                {allData.length}
              </span>{" "}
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

      {selectedWork && (
        <ViewCreatedWorkModal
          open={modalOpen}
          onOpenChange={handleModalOpenChange}
          work={selectedWork}
        />
      )}
    </div>
  );
});
