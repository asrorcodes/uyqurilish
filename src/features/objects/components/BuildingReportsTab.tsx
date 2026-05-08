import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Legend,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
} from "recharts";
import { useRef, useState, useMemo, useCallback, type RefObject } from "react";
import { useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { FileDown, Loader2, ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import type { BuildingItem } from "../types/building";
import {
  getBuildingReports,
  type BuildingReportPayload,
  type BuildingReportMoneyItem,
} from "../api/buildingApi";
import { cn } from "@/lib/utils";
import { api } from "@/shared/lib/axios";
import { useMoneyTypesQuery } from "@/features/employees/hooks/useEmployees";
import { useAppToast } from "@/components/common/toast";

export interface BuildingReportsTabProps {
  buildingId: number | null;
  building?: BuildingItem | null;
}

const CHART_PALETTE = [
  "#3b82f6",
  "#60a5fa",
  "#93c5fd",
  "#10b981",
  "#f59e0b",
  "#ef4444",
  "#8b5cf6",
  "#ec4899",
  "#2563eb",
  "#1d4ed8",
];

function formatSum(n: number) {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });
}

function formatPercent(n: number) {
  const rounded = Math.round(n * 100) / 100;
  const s = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  return `${s}%`;
}

function formatReportDate(iso?: string) {
  if (!iso || !/^\d{4}-\d{2}-\d{2}/.test(iso)) return "—";
  const [y, m, d] = iso.slice(0, 10).split("-");
  return `${d}.${m}.${y}`;
}

function pieFromItems(
  items: { name: string; amount: number }[],
): { name: string; value: number; color: string }[] {
  const positive = items.filter((i) => i.amount > 0);
  if (positive.length === 0) return [];
  return positive.map((item, index) => ({
    name: item.name,
    value: item.amount,
    color: CHART_PALETTE[index % CHART_PALETTE.length],
  }));
}

function truncateLabel(s: string, max = 14) {
  if (s.length <= max) return s;
  return `${s.slice(0, max - 1)}…`;
}

/** Ҳисоботдаги харажат тури номи бўйича ички саҳифага ўтиш */
function expenseReportPathForItemName(name: string): string | undefined {
  const n = name.trim();
  const routes: Record<string, string> = {
    Oyliklarga: "/accountants",
    Obyomchilarga: "/chiefs",
    Inventarlar: "/contractors",
  };
  return routes[n];
}

export function BuildingReportsTab({
  buildingId,
  building,
}: BuildingReportsTabProps) {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const { data, isLoading, isError, error, refetch, isFetching } = useQuery({
    queryKey: ["buildingReports", buildingId],
    queryFn: () => getBuildingReports(buildingId as number),
    enabled: buildingId != null && buildingId > 0,
    staleTime: 60 * 1000,
  });

  const financeRows = useMemo(() => {
    if (!data) return [] as string[][];
    const t = data.transaction;
    return [
      [
        "1",
        "Jami kelishuv",
        formatPercent(t.totalAgreementPercent),
        formatSum(t.totalAgreement),
      ],
      ["2", "Kirim", formatPercent(t.incomePercent), formatSum(t.income)],
      ["3", "Qoldiq", formatPercent(t.restPercent), formatSum(t.rest)],
    ];
  }, [data]);

  const incomeRows = useMemo(() => {
    if (!data) return [] as string[][];
    const items = data.income.items ?? [];
    if (items.length === 0) return [];
    return items.map((row, i) => [
      String(i + 1),
      row.name || "—",
      row.type || "—",
      formatSum(row.amount ?? 0),
    ]);
  }, [data]);

  const expenseRows = useMemo(() => {
    if (!data) return [] as string[][];
    const items = data.expense.items ?? [];
    if (items.length === 0) return [];
    return items.map((row, i) => [
      String(i + 1),
      row.name || "—",
      row.type || "—",
      formatSum(row.amount ?? 0),
    ]);
  }, [data]);

  const debtRows = useMemo(() => {
    if (!data) return [] as string[][];
    const items = data.loan.items ?? [];
    if (items.length === 0) return [];
    return items.map((row, i) => [
      String(i + 1),
      row.name || "—",
      row.type || "—",
      formatSum(row.amount ?? 0),
    ]);
  }, [data]);

  const ptoRows = useMemo(() => {
    if (!data) return [] as string[][];
    const items = data.ptoF3.items ?? [];
    if (items.length === 0) return [];
    return items.map((row, i) => [
      String(i + 1),
      row.name || "—",
      formatSum(row.other?.amount ?? 0),
      formatReportDate(row.other?.date),
    ]);
  }, [data]);

  const ptoTotalAmount = useMemo(() => {
    if (!data) return 0;
    return data.ptoF3.items.reduce((s, it) => s + (it.other?.amount ?? 0), 0);
  }, [data]);

  const counterpartyRows = useMemo(() => {
    if (!data) return [] as string[][];
    const rows = data.counterpartyReport ?? [];
    if (rows.length === 0) return [];
    return rows.map((c, i) => [
      String(i + 1),
      c.name || "—",
      c.total != null ? formatSum(c.total) : "—",
      c.made != null ? formatSum(c.made) : "—",
      formatSum(c.loan ?? 0),
    ]);
  }, [data]);

  const counterpartyFooter = useMemo(() => {
    if (!data) return undefined as string[] | undefined;
    const rows = data.counterpartyReport ?? [];
    if (rows.length === 0) return undefined;
    const sumTotal = rows.reduce((s, c) => s + (c.total ?? 0), 0);
    const sumMade = rows.reduce((s, c) => s + (c.made ?? 0), 0);
    const sumLoan = rows.reduce((s, c) => s + (c.loan ?? 0), 0);
    return [
      "",
      "ЖАМИ",
      formatSum(sumTotal),
      formatSum(sumMade),
      formatSum(sumLoan),
    ];
  }, [data]);

  const expenseDistribution = useMemo(
    () => (data ? pieFromItems(data.expense.items ?? []) : []),
    [data],
  );

  const debtDistribution = useMemo(
    () => (data ? pieFromItems(data.loan.items ?? []) : []),
    [data],
  );

  const ptoDynamics = useMemo(() => {
    if (!data) return [] as { name: string; value: number }[];
    const map = new Map<string, number>();
    for (const it of data.ptoF3.items ?? []) {
      const key = it.other?.date?.slice(0, 10) || "—";
      map.set(key, (map.get(key) ?? 0) + (it.other?.amount ?? 0));
    }
    const entries = [...map.entries()].sort(([a], [b]) => a.localeCompare(b));
    return entries.map(([date, value]) => ({
      name: formatReportDate(date === "—" ? undefined : date),
      value,
    }));
  }, [data]);

  const contractorCompare = useMemo(() => {
    if (!data) return [] as { name: string; paid: number; debt: number }[];
    const rows = [...(data.counterpartyReport ?? [])].sort(
      (a, b) => (b.loan ?? 0) + (b.made ?? 0) - ((a.loan ?? 0) + (a.made ?? 0)),
    );
    return rows.map((c) => ({
      name: truncateLabel((c.name ?? "").trim() || "—", 18),
      paid: c.made ?? 0,
      debt: c.loan ?? 0,
    }));
  }, [data]);

  const expenseTotal = data?.expense.total ?? 0;
  const loanTotal = data?.loan.total ?? 0;
  const objectTotalSpend = expenseTotal + loanTotal;

  const handleExportPdf = async () => {
    if (!reportRef.current || isExporting) return;
    setIsExporting(true);
    try {
      const canvas = await html2canvas(reportRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#ffffff",
        logging: false,
      });

      const pdf = new jsPDF({
        orientation: "p",
        unit: "mm",
        format: "a4",
      });

      const margin = 8;
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const contentWidth = pageWidth - margin * 2;
      const contentHeight = pageHeight - margin * 2;
      const sourcePageHeightPx = Math.floor(
        (contentHeight * canvas.width) / contentWidth,
      );

      let offsetY = 0;
      let pageIndex = 0;

      while (offsetY < canvas.height) {
        const chunkHeight = Math.min(
          sourcePageHeightPx,
          canvas.height - offsetY,
        );
        const pageCanvas = document.createElement("canvas");
        pageCanvas.width = canvas.width;
        pageCanvas.height = chunkHeight;
        const ctx = pageCanvas.getContext("2d");
        if (!ctx) break;

        ctx.drawImage(
          canvas,
          0,
          offsetY,
          canvas.width,
          chunkHeight,
          0,
          0,
          canvas.width,
          chunkHeight,
        );

        const pageImg = pageCanvas.toDataURL("image/png");
        const renderHeight = (chunkHeight * contentWidth) / canvas.width;

        if (pageIndex > 0) pdf.addPage();
        pdf.addImage(
          pageImg,
          "PNG",
          margin,
          margin,
          contentWidth,
          renderHeight,
        );

        offsetY += chunkHeight;
        pageIndex += 1;
      }

      pdf.save(`building-report-${buildingId ?? "dashboard"}.pdf`);
    } catch (e) {
      console.error("PDF export failed:", e);
    } finally {
      setIsExporting(false);
    }
  };

  const showContent = buildingId != null && buildingId > 0;
  const errorMessage =
    isError && error instanceof Error ? error.message : "Юклашда хатолик";

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-xl font-semibold text-gray-900">
          Объект буйича молиявий ҳисоботлар
        </h2>
        <div className="flex items-center gap-2">
          {showContent && (isFetching || isLoading) && (
            <Loader2
              className="size-4 animate-spin text-gray-400"
              aria-hidden
            />
          )}
          <Button
            size="sm"
            className="bg-[#635bff] hover:bg-[#5548e6] text-white"
            type="button"
            onClick={handleExportPdf}
            disabled={isExporting || !showContent || isLoading}
          >
            <FileDown className="mr-1.5 size-4" />
            {isExporting ? "PDF тайёрланмоқда..." : "PDF юклаб олиш"}
          </Button>
        </div>
      </div>

      {!showContent && (
        <p className="text-sm text-gray-500">Объект танланмаган.</p>
      )}

      {showContent && isLoading && (
        <div className="flex items-center justify-center gap-2 py-16 text-gray-600">
          <Loader2 className="size-8 animate-spin" />
          <span>Ҳисобот юкланмоқда…</span>
        </div>
      )}

      {showContent && isError && (
        <div className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
          {errorMessage}
          <Button
            variant="outline"
            size="sm"
            className="ml-3"
            type="button"
            onClick={() => refetch()}
          >
            Қайта уриниш
          </Button>
        </div>
      )}

      {showContent && data && (
        <ReportBody
          reportRef={reportRef}
          data={data}
          building={building}
          buildingId={buildingId}
          financeRows={financeRows}
          incomeRows={incomeRows}
          expenseRows={expenseRows}
          debtRows={debtRows}
          ptoRows={ptoRows}
          ptoTotalAmount={ptoTotalAmount}
          counterpartyRows={counterpartyRows}
          counterpartyFooter={counterpartyFooter}
          expenseDistribution={expenseDistribution}
          debtDistribution={debtDistribution}
          ptoDynamics={ptoDynamics}
          contractorCompare={contractorCompare}
          expenseTotal={expenseTotal}
          loanTotal={loanTotal}
          objectTotalSpend={objectTotalSpend}
        />
      )}
    </div>
  );
}

function ReportBody({
  reportRef,
  data,
  building,
  buildingId,
  financeRows,
  incomeRows,
  expenseRows,
  debtRows,
  ptoRows,
  ptoTotalAmount,
  counterpartyRows,
  counterpartyFooter,
  expenseDistribution,
  debtDistribution,
  ptoDynamics,
  contractorCompare,
  expenseTotal,
  loanTotal,
  objectTotalSpend,
}: {
  reportRef: RefObject<HTMLDivElement | null>;
  data: BuildingReportPayload;
  building?: BuildingItem | null;
  buildingId: number | null;
  financeRows: string[][];
  incomeRows: string[][];
  expenseRows: string[][];
  debtRows: string[][];
  ptoRows: string[][];
  ptoTotalAmount: number;
  counterpartyRows: string[][];
  counterpartyFooter: string[] | undefined;
  expenseDistribution: { name: string; value: number; color: string }[];
  debtDistribution: { name: string; value: number; color: string }[];
  ptoDynamics: { name: string; value: number }[];
  contractorCompare: { name: string; paid: number; debt: number }[];
  expenseTotal: number;
  loanTotal: number;
  objectTotalSpend: number;
}) {
  const navigate = useNavigate();

  const incomeFooter =
    (data.income.items?.length ?? 0) > 0
      ? (["", "ЖАМИ", "", formatSum(data.income.total)] as string[])
      : undefined;

  const handleExpenseRowNavigate = useCallback(
    (rowIndex: number) => {
      const raw = data.expense.items?.[rowIndex]?.name ?? "";
      const path = expenseReportPathForItemName(raw);
      if (path) navigate(path);
    },
    [data.expense.items, navigate],
  );

  const isExpenseRowNavigable = useCallback(
    (rowIndex: number) =>
      !!expenseReportPathForItemName(
        data.expense.items?.[rowIndex]?.name?.trim() ?? "",
      ),
    [data.expense.items],
  );

  const handleDebtRowNavigate = useCallback(
    (rowIndex: number) => {
      const raw = data.loan.items?.[rowIndex]?.name ?? "";
      const path = expenseReportPathForItemName(raw);
      if (path) navigate(path);
    },
    [data.loan.items, navigate],
  );

  const isDebtRowNavigable = useCallback(
    (rowIndex: number) =>
      !!expenseReportPathForItemName(
        data.loan.items?.[rowIndex]?.name?.trim() ?? "",
      ),
    [data.loan.items],
  );

  return (
    <div ref={reportRef} className="space-y-4 rounded-md bg-white p-2">
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border-[#e5dcb0] bg-[#fffdf0]">
          <CardHeader className="border-b border-[#e5dcb0] py-2">
            <CardTitle className="text-center text-sm font-semibold text-[#695f2f]">
              Келишув ва кирим
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={["№", "Номланиши", "Бирлик", "Сумма"]}
              rows={financeRows}
              emptyText="Маълумот мавжуд эмас"
              valueClassName="text-left font-semibold"
            />
          </CardContent>
        </Card>

        <Card className="border-[#b8e4d8] bg-[#f4fffb]">
          <CardHeader className="border-b border-[#b8e4d8] py-2">
            <CardTitle className="text-center text-sm font-semibold text-[#1d6f5a]">
              Киримлар
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={["№", "Кимдан", "Пул тури", "Сумма"]}
              rows={incomeRows}
              footer={incomeFooter}
              emptyText="Киримлар рўйхати бўш"
              valueClassName="text-left font-semibold text-emerald-700"
            />
          </CardContent>
        </Card>

        <Card className="border-[#c9d8ea] bg-[#f5f9ff]">
          <CardHeader className="border-b border-[#c9d8ea] py-2">
            <CardTitle className="text-center text-sm font-semibold text-[#2f5684]">
              Умумий қилинган харажатлар
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={["№", "Харажат тури номи", "Пул тури", "Сумма"]}
              rows={expenseRows}
              footer={["", "ЖАМИ", "", formatSum(expenseTotal)]}
              emptyText="Харажатлар рўйхати бўш"
              valueClassName="text-left font-semibold text-[#355b90]"
              onRowClick={handleExpenseRowNavigate}
              isRowInteractive={isExpenseRowNavigable}
              moreExpense={
                <TaxServiceRow
                  expenseItems={data.expense.items ?? []}
                  expenseRowsCount={expenseRows.length}
                  building={building}
                  buildingId={buildingId}
                />
              }
            />
          </CardContent>
        </Card>

        <Card className="border-[#ecc8cf] bg-[#fff6f8]">
          <CardHeader className="border-b border-[#ecc8cf] py-2">
            <CardTitle className="text-center text-sm font-semibold text-[#8b3c4c]">
              Қарздорлик
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={["№", "Харажат тури номи", "Пул тури", "Сумма"]}
              rows={debtRows}
              footer={["", "ЖАМИ", "", formatSum(loanTotal)]}
              emptyText="Қарздорлик бўйича ёзувлар йўқ"
              valueClassName="text-left font-semibold text-[#a43e52]"
              onRowClick={handleDebtRowNavigate}
              isRowInteractive={isDebtRowNavigable}
            />
            <div className="flex items-center justify-between border-t border-[#ecc8cf] bg-[#fff1f4] px-3 py-2">
              <span className="text-sm font-semibold text-[#5e2f38]">
                Объект умумий харажати (харажат + қарз)
              </span>
              <span className="text-sm font-bold text-[#2f2f2f]">
                {formatSum(objectTotalSpend)}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border-[#b8e4d8] bg-[#f4fffb]">
          <CardHeader className="border-b border-[#b8e4d8] py-2">
            <CardTitle className="text-center text-sm font-semibold text-[#1d6f5a]">
              ПТО топширган объёмлари (F3)
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={["№", "F3 форма ҳужжат", "Суммаси", "Топширилган сана"]}
              rows={ptoRows}
              footer={
                ptoRows.length > 0
                  ? ["", "Жами (суммалар)", formatSum(ptoTotalAmount), ""]
                  : undefined
              }
              emptyText="F3 ҳужжатлари йўқ"
              valueClassName="text-left font-semibold text-emerald-700"
            />
          </CardContent>
        </Card>

        <Card className="border-[#d6cdee] bg-[#faf8ff]">
          <CardHeader className="border-b border-[#d6cdee] py-2">
            <CardTitle className="text-center text-sm font-semibold text-[#5f4a96]">
              Контрагентлар бўйича ҳисоботлар
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={[
                "№",
                "Контрагент номи",
                "Жами сумма",
                "Берилган",
                "Қарздорлик",
              ]}
              rows={counterpartyRows}
              footer={counterpartyFooter}
              emptyText="Контрагентлар ҳисоботи бўш"
              valueClassName="text-left font-semibold"
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border-[#c9d8ea] bg-[#f5f9ff]">
          <CardHeader className="border-b border-[#c9d8ea] py-2">
            <CardTitle className="text-center text-sm font-semibold text-[#2f5684]">
              Харажатлар тақсимоти
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[260px] p-2">
            {expenseDistribution.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={expenseDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={0}
                    outerRadius={90}
                    dataKey="value"
                    nameKey="name"
                    label={({ percent }) =>
                      `${Math.round(Number(percent || 0) * 100)}%`
                    }
                  >
                    {expenseDistribution.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatSum(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-[#ecc8cf] bg-[#fff6f8]">
          <CardHeader className="border-b border-[#ecc8cf] py-2">
            <CardTitle className="text-center text-sm font-semibold text-[#8b3c4c]">
              Қарздорлик тақсимоти
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[260px] p-2">
            {debtDistribution.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={debtDistribution}
                    cx="50%"
                    cy="50%"
                    innerRadius={0}
                    outerRadius={90}
                    dataKey="value"
                    nameKey="name"
                    label={({ percent }) =>
                      `${Math.round(Number(percent || 0) * 100)}%`
                    }
                  >
                    {debtDistribution.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(v: number) => formatSum(v)} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Card className="border-[#b8e4d8] bg-[#f4fffb]">
          <CardHeader className="border-b border-[#b8e4d8] py-2">
            <CardTitle className="text-center text-sm font-semibold text-[#1d6f5a]">
              ПТО топширилган динамика
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[260px] p-2">
            {ptoDynamics.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={ptoDynamics}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" />
                  <YAxis
                    tickFormatter={(v) =>
                      `${Math.round(Number(v) / 1_000_000)}M`
                    }
                  />
                  <Tooltip formatter={(v: number) => formatSum(v)} />
                  <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        <Card className="border-[#d6cdee] bg-[#faf8ff]">
          <CardHeader className="border-b border-[#d6cdee] py-2">
            <CardTitle className="text-center text-sm font-semibold text-[#5f4a96]">
              Контрагентлар: берилган ва қарздорлик
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[260px] p-2">
            {contractorCompare.length === 0 ? (
              <EmptyChart />
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={contractorCompare}
                  margin={{ bottom: 8, left: 4, right: 8 }}
                >
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis
                    dataKey="name"
                    angle={-38}
                    textAnchor="end"
                    height={72}
                    interval={0}
                    tick={{ fontSize: 10 }}
                  />
                  <YAxis
                    tickFormatter={(v) =>
                      `${Math.round(Number(v) / 1_000_000)}M`
                    }
                  />
                  <Tooltip formatter={(v: number) => formatSum(v)} />
                  <Legend />
                  <Bar
                    dataKey="paid"
                    fill="#23b58a"
                    name="Берилган"
                    radius={[4, 4, 0, 0]}
                  />
                  <Bar
                    dataKey="debt"
                    fill="#ef5a5a"
                    name="Қарздорлик"
                    radius={[4, 4, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function EmptyChart() {
  return (
    <div className="flex h-full items-center justify-center text-sm text-gray-500">
      График учун маълумот етарли эмас
    </div>
  );
}

/** Қўшимча Хизматлар — харажатлар жадвалининг охирида */
function TaxServiceRow({
  expenseItems,
  expenseRowsCount,
  building,
  buildingId,
}: {
  expenseItems: BuildingReportMoneyItem[];
  expenseRowsCount: number;
  building?: BuildingItem | null;
  buildingId: number | null;
}) {
  const toast = useAppToast();
  const { data: moneyTypes = [] } = useMoneyTypesQuery();

  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(
    new Set(),
  );
  const [coefficient, setCoefficient] = useState<string>("0");
  const [submitting, setSubmitting] = useState(false);
  const [popoverOpen, setPopoverOpen] = useState(false);

  const toggleItem = useCallback((index: number) => {
    setSelectedIndices((prev) => {
      const next = new Set(prev);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }, []);

  const selectedTotal = useMemo(() => {
    let sum = 0;
    selectedIndices.forEach((i) => {
      sum += expenseItems[i]?.amount ?? 0;
    });
    return sum;
  }, [selectedIndices, expenseItems]);

  const coefNum = parseFloat(coefficient) || 0;
  const taxAmount = Math.round(selectedTotal * coefNum);

  const moneyTypeId = useMemo(() => {
    if (!building?.moneyType) return 0;
    const found = moneyTypes.find(
      (mt) =>
        mt.name.toLowerCase() === building.moneyType.toLowerCase() ||
        mt.code.toLowerCase() === building.moneyType.toLowerCase(),
    );
    return found?.id ?? 0;
  }, [building?.moneyType, moneyTypes]);

  const handleSubmit = useCallback(async () => {
    if (!buildingId || taxAmount <= 0 || !moneyTypeId) return;
    setSubmitting(true);
    try {
      await api.post(`/accountants/buildings/${buildingId}/tax`, {
        moneyTypeId,
        amount: taxAmount,
      });
      toast.success("Муваффақиятли", "Қўшимча хизмат қўшилди");
    } catch (e: any) {
      toast.error(
        "Хатолик",
        e?.response?.data?.message || e?.message || "Юборишда хатолик",
      );
    } finally {
      setSubmitting(false);
    }
  }, [buildingId, taxAmount, moneyTypeId, toast]);

  if (expenseItems.length === 0) return null;

  return (
    <div className="flex items-center gap-2 border-t border-[#c9d8ea] px-3 py-2 bg-[#eef4fb]">
      <span className="text-[13px] font-semibold text-[#2f5684] whitespace-nowrap">
        {expenseRowsCount + 1}
      </span>
      <span className="text-[13px] font-semibold text-[#2f5684] whitespace-nowrap">
        Қўшимча Хизматлар
      </span>

      {/* Dropdown — tanlash */}
      <Popover open={popoverOpen} onOpenChange={setPopoverOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            size="sm"
            className="h-7 gap-1 text-xs border-[#c9d8ea] bg-white"
          >
            {selectedIndices.size > 0
              ? `${selectedIndices.size} та танланди`
              : "Танланг"}
            <ChevronDown className="size-3" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[280px] p-2" align="start">
          <div className="space-y-1 max-h-[240px] overflow-auto">
            {expenseItems.map((item, idx) => (
              <label
                key={idx}
                className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-gray-50 cursor-pointer"
              >
                <Checkbox
                  checked={selectedIndices.has(idx)}
                  onCheckedChange={() => toggleItem(idx)}
                />
                <span className="flex-1 text-sm truncate">{item.name}</span>
                <span className="text-xs text-gray-500 whitespace-nowrap">
                  {formatSum(item.amount)}
                </span>
              </label>
            ))}
          </div>
        </PopoverContent>
      </Popover>

      {/* Koeffitsient */}
      <span className="text-[13px] text-gray-500">×</span>
      <Input
        type="number"
        step="0.001"
        min="0"
        value={coefficient}
        onChange={(e) => setCoefficient(e.target.value)}
        className="w-[80px] h-7 text-xs text-center"
      />

      {/* Natija */}
      <span className="ml-auto text-[13px] font-bold text-[#355b90] whitespace-nowrap">
        {formatSum(taxAmount)}
      </span>

      {/* Qo'shish tugmasi */}
      <Button
        size="sm"
        className="h-7 text-xs bg-[#635bff] hover:bg-[#5548e6] text-white"
        onClick={handleSubmit}
        disabled={submitting || taxAmount <= 0 || !moneyTypeId}
      >
        {submitting ? <Loader2 className="size-3 animate-spin" /> : "Қўшиш"}
      </Button>
    </div>
  );
}

function SimpleTable({
  headers,
  rows,
  footer,
  valueClassName,
  emptyText,
  onRowClick,
  isRowInteractive,
  moreExpense,
}: {
  headers: string[];
  rows: string[][];
  footer?: string[];
  valueClassName?: string;
  /** Бўш рўйхатда кўрсатилади. */
  emptyText?: string;
  onRowClick?: (rowIndex: number) => void;
  isRowInteractive?: (rowIndex: number) => boolean;
  /** Қўшимча контент — footer дан олдин кўрсатилади */
  moreExpense?: React.ReactNode;
}) {
  const showEmptyPlaceholder = rows.length === 0 && emptyText;

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="border-b bg-black/[0.03]">
            {headers.map((header) => (
              <th
                key={header}
                className="whitespace-nowrap px-3 py-2 text-left text-[13px] font-semibold text-gray-700"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {showEmptyPlaceholder ? (
            <tr>
              <td
                colSpan={headers.length}
                className="px-3 py-8 text-center text-[13px] text-gray-500"
              >
                {emptyText}
              </td>
            </tr>
          ) : (
            rows.map((row, idx) => {
              const interactive =
                !!onRowClick && (isRowInteractive?.(idx) ?? false);
              return (
                <tr
                  key={`row-${idx}`}
                  className={cn(
                    "border-b last:border-b-0",
                    interactive &&
                      "cursor-pointer hover:bg-blue-50/70 transition-colors",
                  )}
                  onClick={interactive ? () => onRowClick?.(idx) : undefined}
                  onKeyDown={
                    interactive
                      ? (e) => {
                          if (e.key === "Enter" || e.key === " ") {
                            e.preventDefault();
                            onRowClick?.(idx);
                          }
                        }
                      : undefined
                  }
                  tabIndex={interactive ? 0 : undefined}
                  role={interactive ? "button" : undefined}
                >
                  {row.map((cell, cellIdx) => (
                    <td
                      key={`${idx}-${cellIdx}`}
                      className={`px-3 py-2 text-[13px] ${
                        cellIdx === row.length - 1
                          ? (valueClassName ?? "text-right font-semibold")
                          : ""
                      }`}
                    >
                      {cell}
                    </td>
                  ))}
                </tr>
              );
            })
          )}
          {moreExpense && (
            <tr>
              <td colSpan={headers.length} className="p-0">
                {moreExpense}
              </td>
            </tr>
          )}
          {footer && (
            <tr className="bg-black/[0.03] font-semibold">
              {footer.map((cell, idx) => (
                <td
                  key={`footer-${idx}`}
                  className={`px-3 py-2 text-[13px] ${idx >= 2 ? "text-right" : ""}`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
