/**
 * Dashboard tab — rasmga mos statik demo UI.
 */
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
import { useRef, useState } from "react";
import html2canvas from "html2canvas";
import { jsPDF } from "jspdf";
import { FileDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import type { BuildingItem } from "../types/building";

export interface BuildingReportsTabProps {
  buildingId: number | null;
  building?: BuildingItem | null;
}

export function BuildingReportsTab({ buildingId }: BuildingReportsTabProps) {
  const reportRef = useRef<HTMLDivElement>(null);
  const [isExporting, setIsExporting] = useState(false);

  const formatSum = (n: number) =>
    n.toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    });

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
        const chunkHeight = Math.min(sourcePageHeightPx, canvas.height - offsetY);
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
        pdf.addImage(pageImg, "PNG", margin, margin, contentWidth, renderHeight);

        offsetY += chunkHeight;
        pageIndex += 1;
      }

      pdf.save(`building-report-${buildingId ?? "dashboard"}.pdf`);
    } catch (error) {
      console.error("PDF export failed:", error);
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      {/* {building && (
        <BuildingStatsHeader
          building={building}
          className="border-b border-gray-200 pb-1 mb-4"
        />
      )} */}

      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold text-gray-900">Dashboard</h2>
        <Button
          size="sm"
          className="bg-[#635bff] hover:bg-[#5548e6] text-white"
          type="button"
          onClick={handleExportPdf}
          disabled={isExporting}
        >
          <FileDown className="mr-1.5 size-4" />
          {isExporting ? "PDF тайёрланмоқда..." : "PDF yuklab olish"}
        </Button>
      </div>

      <div ref={reportRef} className="space-y-4 rounded-md bg-white p-2">
        {/* <h3 className="text-lg font-semibold text-gray-900">Dashboardde</h3> */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-[#e5dcb0] bg-[#fffdf0]">
          <CardHeader className="py-2 border-b border-[#e5dcb0]">
            <CardTitle className="text-sm text-center font-semibold text-[#695f2f]">
              Obyek bo‘yicha umumiy kirim chiqim va foyda MA&apos;LUMOTI
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={["№", "Nomlanishi", "Birlik", "Summa"]}
              rows={FINANCE_SUMMARY_ROWS}
              valueClassName="text-right font-semibold"
            />
          </CardContent>
        </Card>

        <Card className="border-[#b8e4d8] bg-[#f4fffb]">
          <CardHeader className="py-2 border-b border-[#b8e4d8]">
            <CardTitle className="text-sm text-center font-semibold text-[#1d6f5a]">
              Kirimlar
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={["№", "Kimdan", "Pul turi", "Summa"]}
              rows={INCOME_ROWS}
              valueClassName="text-right font-semibold text-emerald-700"
            />
          </CardContent>
        </Card>

        <Card className="border-[#c9d8ea] bg-[#f5f9ff]">
          <CardHeader className="py-2 border-b border-[#c9d8ea]">
            <CardTitle className="text-sm text-center font-semibold text-[#2f5684]">
              Umumiy qilingan harajatlar
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={["№", "Harajat turi nomi", "Pul turi", "Summa"]}
              rows={EXPENSE_ROWS}
              footer={["", "JAMI", "", "1 473 774 541"]}
              valueClassName="text-right font-semibold text-[#355b90]"
            />
          </CardContent>
        </Card>

        <Card className="border-[#ecc8cf] bg-[#fff6f8]">
          <CardHeader className="py-2 border-b border-[#ecc8cf]">
            <CardTitle className="text-sm text-center font-semibold text-[#8b3c4c]">
              Qarzdorlik
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={["№", "Harajat turi nomi", "Pul turi", "Summa"]}
              rows={DEBT_ROWS}
              footer={["", "JAMI", "", "1 515 000 000"]}
              valueClassName="text-right font-semibold text-[#a43e52]"
            />
            <div className="border-t border-[#ecc8cf] bg-[#fff1f4] px-3 py-2 flex items-center justify-between">
              <span className="text-sm font-semibold text-[#5e2f38]">
                Obyekt Umumiy Harajati
              </span>
              <span className="text-sm font-bold text-[#2f2f2f]">
                2 988 774 541
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-[#b8e4d8] bg-[#f4fffb]">
          <CardHeader className="py-2 border-b border-[#b8e4d8]">
            <CardTitle className="text-sm text-center font-semibold text-[#1d6f5a]">
              PTO Topshirgan Obyomlari
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={["№", "F3 forma hujjat", "Summasi", "Topshirilgan sana"]}
              rows={PTO_DELIVERED_ROWS}
              footer={["", "Umumiy topshirilgan", "2 210 000 000", ""]}
              valueClassName="text-right font-semibold text-emerald-700"
            />
          </CardContent>
        </Card>

        <Card className="border-[#d6cdee] bg-[#faf8ff]">
          <CardHeader className="py-2 border-b border-[#d6cdee]">
            <CardTitle className="text-sm text-center font-semibold text-[#5f4a96]">
              Kontragentlar bo‘yicha hisobotlar
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <SimpleTable
              headers={["№", "Kontragent nomi", "Jami summa", "Berilgan", "Qarzdorlik"]}
              rows={CONTRACTOR_REPORT_ROWS}
              footer={["", "JAMI", "2 640 100 154", "1 548 148 986,5", "1 091 951 167,6"]}
              valueClassName="text-right font-semibold"
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-[#c9d8ea] bg-[#f5f9ff]">
          <CardHeader className="py-2 border-b border-[#c9d8ea]">
            <CardTitle className="text-sm text-center font-semibold text-[#2f5684]">
              Harajatlar taqsimoti
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[260px] p-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={EXPENSE_DISTRIBUTION}
                  cx="50%"
                  cy="50%"
                  innerRadius={0}
                  outerRadius={90}
                  dataKey="value"
                  label={({ percent }) => `${Math.round(Number(percent || 0) * 100)}%`}
                >
                  {EXPENSE_DISTRIBUTION.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatSum(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-[#ecc8cf] bg-[#fff6f8]">
          <CardHeader className="py-2 border-b border-[#ecc8cf]">
            <CardTitle className="text-sm text-center font-semibold text-[#8b3c4c]">
              Qarzdorlik taqsimoti
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[260px] p-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={DEBT_DISTRIBUTION}
                  cx="50%"
                  cy="50%"
                  innerRadius={0}
                  outerRadius={90}
                  dataKey="value"
                  label={({ percent }) => `${Math.round(Number(percent || 0) * 100)}%`}
                >
                  {DEBT_DISTRIBUTION.map((entry, index) => (
                    <Cell key={index} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip formatter={(v: number) => formatSum(v)} />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card className="border-[#b8e4d8] bg-[#f4fffb]">
          <CardHeader className="py-2 border-b border-[#b8e4d8]">
            <CardTitle className="text-sm text-center font-semibold text-[#1d6f5a]">
              PTO Topshirilgan dinamika
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[260px] p-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={PTO_DYNAMICS}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis tickFormatter={(v) => `${Math.round(Number(v) / 1_000_000)}M`} />
                <Tooltip formatter={(v: number) => formatSum(v)} />
                <Bar dataKey="value" fill="#10b981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className="border-[#d6cdee] bg-[#faf8ff]">
          <CardHeader className="py-2 border-b border-[#d6cdee]">
            <CardTitle className="text-sm text-center font-semibold text-[#5f4a96]">
              Kontragentlar: Berilgan vs Qarzdorlik
            </CardTitle>
          </CardHeader>
          <CardContent className="h-[260px] p-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={CONTRACTOR_COMPARE}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis tickFormatter={(v) => `${Math.round(Number(v) / 1_000_000)}M`} />
                <Tooltip formatter={(v: number) => formatSum(v)} />
                <Legend />
                <Bar dataKey="paid" fill="#23b58a" name="Berilgan" radius={[4, 4, 0, 0]} />
                <Bar dataKey="debt" fill="#ef5a5a" name="Qarzdorlik" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {buildingId == null && (
        <p className="text-sm text-gray-500">Объект танланмаган.</p>
      )}
      </div>
    </div>
  );
}

const FINANCE_SUMMARY_ROWS = [
  ["1", "Jami Kelishuv", "100%", "4 600 000 000"],
  ["2", "Kirim", "39.57%", "1 820 000 000"],
  ["3", "Qoldiq", "60.43%", "2 780 000 000"],
];

const INCOME_ROWS = [
  ["1", "Abdunabi", "Naqt", "1,200,000,000"],
  ["2", "International Invest", "Bank", "2,000,000,000"],
  ["3", "Investor Asqar", "Dollar", "$ 110 000"],
];

const EXPENSE_ROWS = [
  ["1", "Oyliklarga", "naxt", "397 000 000"],
  ["2", "Obyomchilarga", "naxt", "611 200 000"],
  ["3", "Hisob raqam + Soliq", "schet", "107 833 598"],
  ["4", "Naqtlashtirish", "schet", "98 497 043"],
  ["5", "Boshqa xarajatlar", "naxt", "205 093 900"],
  ["6", "Inventarlar", "naxt", "54 150 000"],
];

const DEBT_ROWS = [
  ["1", "Oyliklarga", "naxt", "20 000 000"],
  ["2", "Obyomchilarga", "naxt", "95 000 000"],
  ["3", "Inventarlar", "naxt", "1 400 000 000"],
];

const PTO_DELIVERED_ROWS = [
  ["1", "document1.xlsx", "450 000 000", "05.09.2025"],
  ["2", "document2.xlsx", "700 000 000", "15.10.2025"],
  ["3", "document3.xlsx", "620 000 000", "05.12.2025"],
  ["4", "document4.xlsx", "440 000 000", "08.08.2026"],
];

const CONTRACTOR_REPORT_ROWS = [
  ["1", "Red Apple", "657 435 000", "295 845 750", "361 589 250"],
  ["2", "Bodomzor Cement", "439 349 000", "241 641 950", "197 707 050"],
  ["3", "Colmart", "342 349 388", "273 879 510,4", "68 469 877,6"],
  ["4", "ABC construction", "876 932 437", "526 159 462,2", "350 772 974,8"],
  ["5", "Artel Engineering", "324 034 329", "210 622 313,9", "113 412 015,2"],
];

const EXPENSE_DISTRIBUTION = [
  { name: "Oyliklarga", value: 27, color: "#3b82f6" },
  { name: "Obyomchilarga", value: 41, color: "#60a5fa" },
  { name: "Hisob raqam + Soliq", value: 7, color: "#93c5fd" },
  { name: "Naqtlashtirish", value: 7, color: "#bfdbfe" },
  { name: "Boshqa xarajatlar", value: 14, color: "#2563eb" },
  { name: "Inventarlar", value: 4, color: "#1d4ed8" },
];

const DEBT_DISTRIBUTION = [
  { name: "Oyliklarga", value: 1, color: "#ef4444" },
  { name: "Obyomchilarga", value: 6, color: "#f87171" },
  { name: "Inventarlar", value: 92, color: "#fca5a5" },
];

const PTO_DYNAMICS = [
  { name: "05.09.2025", value: 450_000_000 },
  { name: "15.10.2025", value: 700_000_000 },
  { name: "05.12.2025", value: 620_000_000 },
  { name: "08.08.2026", value: 440_000_000 },
];

const CONTRACTOR_COMPARE = [
  { name: "Red Apple", paid: 295_845_750, debt: 361_589_250 },
  { name: "Bodomzor Cement", paid: 241_641_950, debt: 197_707_050 },
  { name: "Colmart", paid: 273_879_510, debt: 68_469_878 },
  { name: "ABC construction", paid: 526_159_462, debt: 350_772_975 },
  { name: "Artel Engineering", paid: 210_622_314, debt: 113_412_015 },
];

function SimpleTable({
  headers,
  rows,
  footer,
  valueClassName,
}: {
  headers: string[];
  rows: string[][];
  footer?: string[];
  valueClassName?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr className="bg-black/[0.03] border-b">
            {headers.map((header) => (
              <th
                key={header}
                className="text-left px-3 py-2 text-[13px] font-semibold text-gray-700 whitespace-nowrap"
              >
                {header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, idx) => (
            <tr key={`${row[0]}-${idx}`} className="border-b last:border-b-0">
              {row.map((cell, cellIdx) => (
                <td
                  key={`${cellIdx}-${cell}`}
                  className={`px-3 py-2 text-[13px] ${
                    cellIdx === row.length - 1 ? valueClassName ?? "font-semibold text-right" : ""
                  }`}
                >
                  {cell}
                </td>
              ))}
            </tr>
          ))}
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
