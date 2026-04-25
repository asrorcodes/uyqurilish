import { useState, useEffect } from "react";
import { History, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { getStaffHistory } from "../api/accountantsApi";
import type { StaffTransactionItem } from "../types";

function formatAmount(value: number | null | undefined) {
  const n = value ?? 0;
  return `${Number(n).toLocaleString("uz-UZ", { maximumFractionDigits: 0 })}`;
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    const hours = String(d.getHours()).padStart(2, "0");
    const minutes = String(d.getMinutes()).padStart(2, "0");
    return `${day}.${month}.${year} ${hours}:${minutes}`;
  } catch {
    return dateStr;
  }
}

export interface StaffHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  staffId: number | null;
  staffName?: string;
  staffType?: string;
}

export const StaffHistoryModal = ({
  open,
  onOpenChange,
  staffId,
  staffName,
  staffType,
}: StaffHistoryModalProps) => {
  const [payments, setPayments] = useState<StaffTransactionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !staffId) {
      setPayments([]);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setPayments([]);

    getStaffHistory(staffId, staffType || "WORKER")
      .then((data) => {
        if (!cancelled) setPayments(data.data?.items || []);
      })
      .catch(() => {
        if (!cancelled) {
          setPayments([]);
          setError("Маълумотларни юклашда хатолик");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, staffId]);

  const months = (month : string) => {
    switch (month) {
    case "JANUARY": return "Январь";
    case "FEBRUARY": return "Февраль";
    case "MARCH": return "Март";
    case "APRIL": return "Апрель";
    case "MAY": return "Май";
    case "JUNE": return "Июнь";
    case "JULY": return "Июль";
    case "AUGUST": return "Август";
    case "SEPTEMBER": return "Сентябрь";
    case "OCTOBER": return "Октябрь";
    case "NOVEMBER": return "Ноябрь";
    case "DECEMBER": return "Декабрь";
    default: return month;
  };
}

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-hidden flex flex-col p-0 gap-0 sm:rounded-xl">
        <DialogHeader className="px-6 pr-12 pt-6 pb-4 border-b bg-gray-50/80">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gray-200/80 text-gray-600">
              <History className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold text-gray-900">
                Тарих
                {staffName ? ` — ${staffName}` : ""}
              </DialogTitle>
              <p className="text-sm text-gray-500 mt-0.5">
                Ходимга берилган пуллар тарихи
              </p>
            </div>
          </div>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto px-6 py-4">
          <div className="rounded-xl border border-gray-200 overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Йил
                  </th>
                  <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Ой
                  </th>
                  <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Сумма
                  </th>
                  <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Берилган сана
                  </th>
                  <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Изоҳ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center">
                      <div className="flex flex-col items-center gap-2 text-gray-500">
                        <Loader2 className="size-8 animate-spin text-blue-500" />
                        <span className="text-sm">Юкланмоқда...</span>
                      </div>
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-red-600 text-sm"
                    >
                      {error}
                    </td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="px-4 py-8 text-center text-gray-500"
                    >
                      Тарих топилмади
                    </td>
                  </tr>
                ) : (
                  payments.map((p, index) => (
                    <tr key={index} className="hover:bg-gray-50/80">
                      <td className="px-4 py-3.5 text-sm text-gray-900 whitespace-nowrap">
                        {p.year}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-left text-gray-900 tabular-nums whitespace-nowrap">
                        {months(p.month.toUpperCase())}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-left text-gray-900 tabular-nums whitespace-nowrap">
                        {formatAmount(p.amount)}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-gray-700">
                        {formatDate(p.createdAt)}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-gray-700">
                        {p.comment || "Изоҳ йўқ"}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
