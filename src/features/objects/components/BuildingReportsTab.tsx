/**
 * Hisobotlar tab — obyekt bo‘yicha moliyaviy hisobot: jami kelishuv, kirim, qoldiq,
 * umumiy harajatlar jadvali va harajatlar taqsimoti (donut chart).
 */
import { useMemo } from "react";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
} from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { BuildingItem } from "../types/building";

export interface BuildingReportsTabProps {
  buildingId: number | null;
  building?: BuildingItem | null;
  /** Moliyaviy summary (kelishuv, kirim, qoldiq) — kelajakda API dan */
  summary?: {
    jamiKelishuv: number;
    kirim: number;
    qoldiq: number;
    jamiKelishuvPercent?: number;
  };
  /** Umumiy harajatlar ro‘yxati — kelajakda API dan */
  expenses?: Array<{
    name: string;
    type: string;
    summa: number;
  }>;
}

const defaultSummary = {
  jamiKelishuv: 12,
  kirim: 346_225_472,
  qoldiq: -346_225_460,
  jamiKelishuvPercent: 100,
};

const defaultExpenses = [
  { name: "Ойликларга", type: "naxt", summa: 397_000_000 },
  { name: "Объёмчиларга", type: "naxt", summa: 611_200_000 },
  { name: "Ҳисоб рақам + Солиқ", type: "schet", summa: 107_833_598 },
  { name: "Нақтлаштириш", type: "schet", summa: 98_497_043 },
  { name: "Бошқа харажатлар", type: "naxt", summa: 205_093_900 },
  { name: "Инвентарлар", type: "", summa: 54_150_000 },
];

export function BuildingReportsTab({
  buildingId,
  building,
  summary = defaultSummary,
  expenses = defaultExpenses,
}: BuildingReportsTabProps) {
  const jamiHarajatlar = useMemo(
    () => expenses.reduce((acc, e) => acc + e.summa, 0),
    [expenses],
  );

  const chartData = useMemo(
    () =>
      expenses.map((e, i) => ({
        name: e.name,
        value: e.summa,
        color: EXPENSE_COLORS[i % EXPENSE_COLORS.length],
      })),
    [expenses],
  );

  const formatSum = (n: number) =>
    n.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });

  const formatCurrency = (amount: number, moneyType: string) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: moneyType === "USD" ? "USD" : "UZS",
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const safeCompletionPercent = useMemo(() => {
    if (!building) return 0;
    const completionPercent = building.completionPercent || 0;
    return Math.max(0, Math.min(100, completionPercent));
  }, [building]);

  return (
    <div className="space-y-6">
      {building && (
        <div className="flex flex-col lg:flex-row items-center gap-6 border-b border-gray-200 pb-1">
          <div className="grid grid-cols-2 md:grid-cols-8 gap-6 lg:flex-shrink-0">
            <div>
              <p className="text-sm text-gray-600 mb-1">Бошланиш санаси</p>
              <p className="font-medium text-gray-900">
                {formatDate(building.startDate)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Тугаш санаси</p>
              <p className="font-medium text-gray-900">
                {formatDate(building.endDate)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Жами</p>
              <p className="font-medium text-gray-900">
                {formatCurrency(
                  building.totalValue || 0,
                  building.totalAmountMoney || "UZS",
                )}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Ишлатилган</p>
              <p className="font-medium text-blue-600">
                {(building.usedMoneyAmount || 0).toLocaleString("en-Us", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Кутилмоқда</p>
              <p className="font-medium text-blue-600">
                {building.pendingMoneyAmount.toLocaleString("en-Us", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600 mb-1">Қолган</p>
              <p className="font-medium text-green-600">
                {(
                  Number(building.totalValue) - Number(building.usedMoneyAmount)
                ).toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </p>
            </div>
            <div className="flex-1 max-w-md flex flex-col gap-3">
              <div className="flex items-center justify-between text-sm text-gray-600">
                <span className="font-medium">Битганлиги</span>
                <span className="font-semibold text-orange-600">
                  {safeCompletionPercent.toLocaleString("en-Us", {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })}
                  %
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-orange-500 h-2 rounded-full transition-all"
                  style={{ width: `${safeCompletionPercent}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Moliyaviy summary jadvali */}
      <div className="rounded-lg border border-gray-200 bg-white overflow-hidden">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="text-left py-3 px-4 font-semibold text-gray-700 w-12">
                Nº
              </th>
              <th className="text-left py-3 px-4 font-semibold text-gray-700">
                Номланиши
              </th>
              <th className="text-right py-3 px-4 font-semibold text-gray-700">
                Бирлик
              </th>
              <th className="text-right py-3 px-4 font-semibold text-gray-700">
                Сумма
              </th>
            </tr>
          </thead>
          <tbody>
            <tr className="border-b border-gray-100">
              <td className="py-2 px-4 text-gray-600">1</td>
              <td className="py-2 px-4 font-medium text-gray-900">
                Жами Келишув
              </td>
              <td className="py-2 px-4 text-right text-gray-600">
                {summary.jamiKelishuvPercent ?? 100}%
              </td>
              <td className="py-2 px-4 text-right font-medium">
                {formatSum(summary.jamiKelishuv)}
              </td>
            </tr>
            <tr className="border-b border-gray-100">
              <td className="py-2 px-4 text-gray-600">2</td>
              <td className="py-2 px-4 font-medium text-gray-900">Киrim</td>
              <td className="py-2 px-4 text-right text-gray-600">%</td>
              <td className="py-2 px-4 text-right font-medium text-green-600">
                {formatSum(summary.kirim)}
              </td>
            </tr>
            <tr>
              <td className="py-2 px-4 text-gray-600">3</td>
              <td className="py-2 px-4 font-medium text-gray-900">Қолдиқ</td>
              <td className="py-2 px-4 text-right text-gray-600">%</td>
              <td className="py-2 px-4 text-right font-medium text-red-600">
                {formatSum(summary.qoldiq)}
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Umumiy harajatlar */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Умумий харажатлар</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="text-left py-2 px-3 font-semibold text-gray-700 w-10">
                      Nº
                    </th>
                    <th className="text-left py-2 px-3 font-semibold text-gray-700">
                      Номланиши
                    </th>
                    <th className="text-left py-2 px-3 font-semibold text-gray-700">
                      Тури
                    </th>
                    <th className="text-right py-2 px-3 font-semibold text-gray-700">
                      Сумма
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {expenses.map((row, idx) => (
                    <tr key={idx} className="border-b border-gray-100">
                      <td className="py-2 px-3 text-gray-600">{idx + 1}</td>
                      <td className="py-2 px-3 font-medium text-gray-900">
                        {row.name}
                      </td>
                      <td className="py-2 px-3 text-gray-600">
                        {row.type || "—"}
                      </td>
                      <td className="py-2 px-3 text-right font-medium">
                        {formatSum(row.summa)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="border-t border-gray-200 px-3 py-2 bg-gray-50 flex justify-end">
              <span className="font-semibold text-gray-900">
                ЖАМИ: {formatSum(jamiHarajatlar)}
              </span>
            </div>
          </CardContent>
        </Card>

        {/* Harajatlar taqsimoti — donut */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Харажатлар тақсимоти</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[280px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={90}
                    paddingAngle={2}
                    dataKey="value"
                    nameKey="name"
                    label={({ name, percent }) =>
                      `${name} ${((percent as number) * 100).toFixed(1)}%`
                    }
                  >
                    {chartData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatSum(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {buildingId == null && (
        <p className="text-sm text-gray-500">Объект танланмаган.</p>
      )}
    </div>
  );
}

const EXPENSE_COLORS = [
  "#3B82F6", // Oyliklarga
  "#22C55E", // Obyomchilarga
  "#F97316", // Hisob raqam + Soliq
  "#EF4444", // Naqtlashtirish
  "#A855F7", // Boshqa xarajatlar
  "#06B6D4", // Inventarlar
];
