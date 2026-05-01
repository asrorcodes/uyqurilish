import { memo, useRef, useEffect } from "react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useMoneyRequisitionsTableInfinite } from "../hooks/useMoneyRequisitionsTableInfinite";
import type {
  MoneyRequisitionItem,
  MoneyRequisitionStatus,
  MoneyBoardFiltersType,
} from "../types";
import { formatCurrencyMln } from "../utils/format";

/**
 * MoneyRequisitionsTable – пул сўровларининг жуфтланган (инфинит скролл) жадвали.
 *
 * Маълумотларни `useMoneyRequisitionsTableInfinite` hook'и орқали олади:
 * - фильтрлар (status, user, date range, search) ни қабул қилади;
 * - скролл охирига келганда навбатдаги саҳифани юклайди.
 *
 * Бу ерда асосий эътибор:
 * - жадвал структураси;
 * - infinite scroll учун `observerRef` ва `scrollRootRef`;
 * - статус badge'лари ва суммани форматлаш.
 */
import { Loader2 } from "lucide-react";

const formatDate = (iso: string | null | undefined) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
};

const STATUS_LABELS: Record<MoneyRequisitionStatus, string> = {
  PENDING: "Кутилмоқда",
  ACCEPTED: "Тасдиқланди",
  ARCHIVED: "Архивланди",
};

const STATUS_BADGE: Record<string, { color: string; bg: string }> = {
  PENDING: { color: "text-amber-700", bg: "bg-amber-50" },
  ACCEPTED: { color: "text-green-700", bg: "bg-green-50" },
  ARCHIVED: { color: "text-gray-700", bg: "bg-gray-100" },
};

interface MoneyRequisitionsTableProps {
  filters: MoneyBoardFiltersType;
  refreshTrigger?: number;
  onRowClick?: (row: MoneyRequisitionItem) => void;
  /** Tugma yoki element – yuqori qatorda (chap tomonda) koʻrsatiladi */
  action?: React.ReactNode;
}

export const MoneyRequisitionsTable = memo(function MoneyRequisitionsTable({
  filters,
  refreshTrigger,
  onRowClick,
  action,
}: MoneyRequisitionsTableProps) {
  const statusFilter = filters.statusFilter ?? "all";
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  const {
    data,
    totalCount,
    loading,
    loadingMore,
    hasMore,
    error,
    observerRef,
    refetch,
  } = useMoneyRequisitionsTableInfinite(filters, statusFilter, {
    scrollRootRef: scrollContainerRef,
  });

  // Ташқаридан келган refreshTrigger ўзгарганда – hook'ни қайта refetch қилиш
  useEffect(() => {
    if (refreshTrigger !== undefined && refreshTrigger > 0) {
      refetch();
    }
  }, [refreshTrigger, refetch]);

  return (
    <div className="flex flex-col gap-4 h-full overflow-hidden">
      <div className="flex items-center justify-between gap-4 flex-wrap shrink-0">
        {action != null ? <div className="shrink-0">{action}</div> : null}
        {totalCount > 0 && (
          <div className="text-sm text-gray-600">
            Кўрсатилмоқда:{" "}
            <span className="font-semibold text-gray-900">{data.length}</span> /{" "}
            <span className="font-semibold text-gray-900">{totalCount}</span>
          </div>
        )}
      </div>

      <div
        ref={scrollContainerRef}
        className="flex-1 overflow-auto rounded-xl border border-gray-200 bg-white shadow-sm min-h-0"
      >
        {loading && data.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-gray-500 text-sm">
            Маълумот юкланмоқда...
          </div>
        ) : error && data.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-red-600 text-sm">
            {error}
          </div>
        ) : data.length === 0 ? (
          <div className="flex items-center justify-center py-16 text-gray-500 text-sm">
            Маълумот топилмади
          </div>
        ) : (
          <>
            <Table noWrapper>
              <TableHeader className="sticky top-0 z-10">
                <TableRow className="border-b border-gray-200 bg-gray-50 hover:bg-gray-50">
                  <TableHead className="w-12 h-11 text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4 bg-gray-50">
                    #
                  </TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4 bg-gray-50">
                    Сўралган сана
                  </TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4 bg-gray-50">
                    Берилган сана
                  </TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4 bg-gray-50">
                    Статус
                  </TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4 bg-gray-50">
                    Фойдаланувчи
                  </TableHead>
                  <TableHead className="h-11 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4 bg-gray-50">
                    Сўралди
                  </TableHead>
                  <TableHead className="h-11 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4 bg-gray-50">
                    Берилди
                  </TableHead>
                  <TableHead className="h-11 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4 min-w-[100px] bg-gray-50">
                    Қолди
                  </TableHead>
                  <TableHead className="h-11 text-xs font-semibold text-gray-600 uppercase tracking-wider pl-4 min-w-[120px] bg-gray-50">
                    Изоҳ
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.map((row, idx) => {
                  const rest = row.finance?.rest ?? 0;
                  const config =
                    STATUS_BADGE[row.status] ?? STATUS_BADGE.PENDING;
                  return (
                    <TableRow
                      key={row.id}
                      className="border-b border-gray-100 hover:bg-gray-50/50 transition-colors cursor-pointer"
                      onClick={() => onRowClick?.(row)}
                    >
                      <TableCell className="font-medium text-gray-600 text-sm py-3 pl-4">
                        {idx + 1}
                      </TableCell>
                      <TableCell className="text-sm text-gray-800 py-3 pl-4">
                        {formatDate(row.date)}
                      </TableCell>
                      <TableCell className="text-sm text-gray-800 py-3 pl-4">
                        {formatDate(row.madeDate)}
                      </TableCell>
                      <TableCell className="py-3 pl-4">
                        <span
                          className={`inline-flex px-2.5 py-1 rounded-md text-xs font-medium ${config.color} ${config.bg}`}
                        >
                          {STATUS_LABELS[row.status] ?? row.status}
                        </span>
                      </TableCell>
                      <TableCell className="font-medium text-gray-900 text-sm py-3 pl-4">
                        {row.userName}
                      </TableCell>
                      <TableCell className="text-right text-sm text-gray-800 py-3 pl-4">
                        {formatCurrencyMln(
                          row.finance?.total ?? 0,
                          row.finance?.moneyType ?? "",
                        )}
                      </TableCell>
                      <TableCell className="text-right text-sm py-3 pl-4">
                        <span
                          className={`font-medium ${row.finance?.made ? "text-green-600" : "text-gray-800"}`}
                        >
                          {formatCurrencyMln(
                            row.finance?.made ?? 0,
                            row.finance?.moneyType ?? "",
                          )}
                        </span>
                      </TableCell>
                      <TableCell
                        className={`text-right text-sm font-medium py-3 pl-4 ${rest > 0 ? "text-green-600" : rest < 0 ? "text-red-600" : "text-gray-800"}`}
                      >
                        {formatCurrencyMln(rest, row.finance?.moneyType ?? "")}
                      </TableCell>
                      <TableCell
                        className="text-sm text-gray-600 py-3 pl-4 max-w-[200px] truncate"
                        title={row.comment ?? ""}
                      >
                        {row.comment?.trim() || "-"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            {hasMore && data.length > 0 && (
              <div
                ref={observerRef}
                className="flex items-center justify-center py-4 min-h-[60px]"
              >
                {loadingMore && (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#635bff]" />
                    <span className="text-sm text-gray-600">Юкланмоқда...</span>
                  </div>
                )}
              </div>
            )}

            {!hasMore && data.length > 0 && (
              <div className="py-3 text-center text-xs text-gray-500 border-t border-gray-100">
                Барча маълумотлар кўрсатилди
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
});
