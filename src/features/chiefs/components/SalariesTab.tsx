import { useState, useEffect, useMemo, useRef } from "react";
import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useChiefSalaries } from "../hooks/useChiefs";
import { useInfiniteScroll } from "../../resources/pages/resourceBoardPage/hooks/useInfiniteScroll";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import type { SalaryBodyItem, SalaryHeaderMonth } from "../types";

const MONTH_NAMES: Record<string, string> = {
  JANUARY: "Январь",
  FEBRUARY: "Февраль",
  MARCH: "Март",
  APRIL: "Апрель",
  MAY: "Май",
  JUNE: "Июнь",
  JULY: "Июль",
  AUGUST: "Август",
  SEPTEMBER: "Сентябрь",
  OCTOBER: "Октябрь",
  NOVEMBER: "Ноябрь",
  DECEMBER: "Декабрь",
};

const fmt = (value: number | null | undefined) =>
  value
    ? value.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
      })
    : "0";

const getMonthAmount = (
  body: SalaryBodyItem,
  month: SalaryHeaderMonth,
): number | null => {
  const entry = body.finance.find(
    (f) => f.name === month.name && f.year === month.year,
  );
  return entry ? entry.amount : null;
};

const SalariesTab = () => {
  const { buildings } = useUserBuildings();

  // ── state ──────────────────────────────────────────
  const [selectedBuildingId, setSelectedBuildingId] = useState<number | null>(
    null,
  );
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedYear, setSelectedYear] = useState<number | undefined>(
    undefined,
  );

  const yearOptions = useMemo(() => {
    const current = new Date().getFullYear();
    const years: number[] = [];
    for (let y = current; y >= current - 5; y--) years.push(y);
    return years;
  }, []);

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    { minHeight: 400, topOffset: 0 },
  );

  // Auto select first building
  useEffect(() => {
    if (buildings.length > 0 && selectedBuildingId === null) {
      setSelectedBuildingId(buildings[0].id);
    }
  }, [buildings, selectedBuildingId]);

  // Debounce search
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(search), 400);
    return () => clearTimeout(t);
  }, [search]);

  // ── fetch data with infinite scroll ────────────────
  const { salariesData, loading, loadingMore, error, hasMore, loadMore } =
    useChiefSalaries({
      buildingId: selectedBuildingId,
      search: debouncedSearch.trim() || undefined,
      year: selectedYear,
    });

  // ── infinite scroll sentinel ───────────────────────
  const sentinelRef = useInfiniteScroll({
    hasMore,
    isLoading: loading || loadingMore,
    onLoadMore: loadMore,
  });

  // ── computed ───────────────────────────────────────
  const totalsRow = useMemo(() => {
    if (!salariesData.bodies.length) return null;
    const totalSum = salariesData.bodies.reduce((s, b) => s + b.total, 0);
    const restSum = salariesData.bodies.reduce((s, b) => s + b.rest, 0);
    const monthTotals = salariesData.header.map((month) =>
      salariesData.bodies.reduce(
        (s, b) => s + (getMonthAmount(b, month) ?? 0),
        0,
      ),
    );
    return { totalSum, restSum, monthTotals };
  }, [salariesData]);

  // ── style constants ────────────────────────────────
  const thClass =
    "px-3 py-2.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide bg-gray-50 border border-gray-200 whitespace-nowrap";
  const tdClass = "px-3 py-2 text-sm text-gray-800 border border-gray-200";

  return (
    <div className="w-full flex flex-col">
      <div ref={filtersRef} className="sticky top-0 z-10 pb-4 bg-white">
        <div className="px-4 py-2">
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative w-[200px]">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={16}
              />
              <Input
                placeholder="Қидириш..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="pl-9 h-9 border-gray-300 focus:border-[#635bff] focus:ring-[#635bff] text-sm"
              />
            </div>

            <select
              value={selectedBuildingId ?? ""}
              onChange={(e) => setSelectedBuildingId(Number(e.target.value))}
              className="h-9 px-3 text-sm border border-gray-300 rounded-md bg-white focus:border-[#635bff] focus:ring-1 focus:ring-[#635bff] outline-none"
            >
              {buildings.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>

            <select
              value={selectedYear ?? ""}
              onChange={(e) =>
                setSelectedYear(
                  e.target.value ? Number(e.target.value) : undefined,
                )
              }
              className="h-9 px-3 text-sm border border-gray-300 rounded-md bg-white focus:border-[#635bff] focus:ring-1 focus:ring-[#635bff] outline-none"
            >
              <option value="">Барча йиллар</option>
              {yearOptions.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div
        className="overflow-auto flex-shrink-0 relative"
        style={{ height: tableHeight }}
      >
        {error ? (
          <div className="flex flex-col items-center justify-center py-20 gap-3">
            <p className="text-red-500 text-sm">{error}</p>
          </div>
        ) : loading ? (
          <div className="w-full py-20 flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
          </div>
        ) : salariesData.bodies.length === 0 ? (
          <div className="w-full py-20 flex items-center justify-center">
            <p className="text-gray-500 text-sm">Маълумот топилмади</p>
          </div>
        ) : (
          <table className="w-full border-collapse">
            <thead className="sticky top-0 z-50 bg-white">
              <tr>
                <th className={`${thClass} w-10`}>#</th>
                <th className={`${thClass} min-w-[180px]`}>Бригадир</th>
                <th className={`${thClass} min-w-[120px]`}>Касб</th>
                <th className={`${thClass} min-w-[130px]`}>Жами сумма</th>
                <th className={`${thClass} min-w-[130px]`}>Қолган</th>
                {salariesData.header.map((month) => (
                  <th key={`${month.name}-${month.year}`} className={thClass}>
                    <div>
                      <span>
                        {MONTH_NAMES[month.name] || month.name}{" "}
                        <span className="text-gray-400 font-normal">
                          {month.year}
                        </span>
                      </span>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              <>
                {salariesData.bodies.map(
                  (row: SalaryBodyItem, index: number) => (
                    <tr
                      key={row.id}
                      className="hover:bg-gray-50 bg-white transition-colors"
                    >
                      <td className={`${tdClass} text-gray-400 text-center`}>
                        {index + 1}
                      </td>
                      <td
                        className={`${tdClass} font-medium text-gray-900 whitespace-nowrap`}
                      >
                        {row.fullName}
                      </td>
                      <td className={`${tdClass} text-gray-600`}>{row.job}</td>
                      <td
                        className={`${tdClass} font-semibold text-gray-900 text-right`}
                      >
                        {fmt(row.total)}
                      </td>
                      <td
                        className={`${tdClass} font-semibold text-orange-500 text-right`}
                      >
                        {fmt(row.rest)}
                      </td>
                      {salariesData.header.map((month) => {
                        const amount = getMonthAmount(row, month);
                        return (
                          <td
                            key={`${row.id}-${month.name}-${month.year}`}
                            className={`${tdClass} text-right ${
                              amount
                                ? "font-medium text-green-600"
                                : "text-gray-300"
                            }`}
                          >
                            {amount ? fmt(amount) : "—"}
                          </td>
                        );
                      })}
                    </tr>
                  ),
                )}

                {/* ── INFINITE SCROLL SENTINEL ──────────── */}
                <tr>
                  <td
                    colSpan={5 + salariesData.header.length}
                    className="p-0 border-0"
                  >
                    <div ref={sentinelRef} className="h-1" />
                  </td>
                </tr>

                {/* ── LOADING MORE INDICATOR ────────────── */}
                {loadingMore && (
                  <tr>
                    <td
                      colSpan={5 + salariesData.header.length}
                      className="py-4 text-center border-0"
                    >
                      <div className="inline-block animate-spin rounded-full h-5 w-5 border-b-2 border-indigo-500" />
                    </td>
                  </tr>
                )}

                {/* ── TOTALS ROW ─────────────────────── */}
                {!hasMore && totalsRow && (
                  <tr className="bg-gray-50 font-bold border-t-2 border-gray-300">
                    <td className={`${tdClass} text-center text-gray-500`}></td>
                    <td className={`${tdClass} text-gray-900`} colSpan={2}>
                      Жами
                    </td>
                    <td className={`${tdClass} text-gray-900 text-right`}>
                      {fmt(totalsRow.totalSum)}
                    </td>
                    <td className={`${tdClass} text-orange-500 text-right`}>
                      {fmt(totalsRow.restSum)}
                    </td>
                    {totalsRow.monthTotals.map((mt, i) => (
                      <td
                        key={i}
                        className={`${tdClass} text-right ${
                          mt > 0 ? "text-green-600" : "text-gray-300"
                        }`}
                      >
                        {mt > 0 ? fmt(mt) : "—"}
                      </td>
                    ))}
                  </tr>
                )}
              </>
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default SalariesTab;
