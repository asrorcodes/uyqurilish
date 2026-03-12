import { useState, useEffect } from "react";
import { History, Loader2 } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  getRequisitionPaymentHistories,
  getAccountantCounterpartyTransactions,
  type RequisitionPaymentItem,
  type AccountantTransactionItem,
} from "../api/contractorsApi";

function formatAmount(value: number | null | undefined) {
  const n = value ?? 0;
  return `${Number(n).toLocaleString("en-US")}`;
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  // ISO format bo'lsa: "2026-03-06T14:23:50.950Z" → "06.03.2026"
  try {
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    const day = String(d.getDate()).padStart(2, "0");
    const month = String(d.getMonth() + 1).padStart(2, "0");
    const year = d.getFullYear();
    return `${day}.${month}.${year}`;
  } catch {
    return dateStr;
  }
}

export interface PaymentHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  counterpartyId: number;
  requisitionId: number | null;
  /** Ixtiyoriy: requisition qisqacha (sana, manba) — sarlavhada ko'rsatish uchun */
  requisitionLabel?: string;
}

// Unified row type uchun
interface PaymentRow {
  date: string;
  amount: number;
  moneyType?: string | null;
  comment: string | null;
}

function toPaymentRow(item: RequisitionPaymentItem): PaymentRow {
  return {
    date: item.date,
    amount: item.amount,
    moneyType: item.moneyType,
    comment: item.comment,
  };
}

function fromAccountantTxn(item: AccountantTransactionItem): PaymentRow {
  return {
    date: formatDate(item.createdAt),
    amount: item.amount,
    moneyType: item.moneyType,
    comment: item.comment,
  };
}

export const PaymentHistoryModal = ({
  open,
  onOpenChange,
  counterpartyId,
  requisitionId,
  requisitionLabel,
}: PaymentHistoryModalProps) => {
  const [payments, setPayments] = useState<PaymentRow[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // requisitionId === null → Bugalter uchun yangi API
  const isAccountantMode = requisitionId === null;

  useEffect(() => {
    if (!open || counterpartyId <= 0) {
      setPayments([]);
      setError(null);
      return;
    }
    // Requisition rejimida requisitionId kerak
    if (!isAccountantMode && requisitionId == null) {
      setPayments([]);
      setError(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError(null);
    setPayments([]);

    const fetchPromise = isAccountantMode
      ? getAccountantCounterpartyTransactions(counterpartyId, {
          page: 0,
          size: 100,
        }).then((data) => data.map(fromAccountantTxn))
      : getRequisitionPaymentHistories(counterpartyId, requisitionId!).then(
          (data) => (data ?? []).map(toPaymentRow),
        );

    fetchPromise
      .then((rows) => {
        if (!cancelled) setPayments(rows);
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
  }, [open, counterpartyId, requisitionId, isAccountantMode]);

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
                To&apos;lovlar tarixi
                {requisitionLabel ? ` — ${requisitionLabel}` : ""}
              </DialogTitle>
              <p className="text-sm text-gray-500 mt-0.5">
                {isAccountantMode
                  ? "Kontragent bo'yicha barcha tranzaksiyalar"
                  : "Ushbu buyurtma bo'yicha to'lovlar ro'yxati"}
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
                    Sana
                  </th>
                  <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Miqdor
                  </th>
                  {isAccountantMode && (
                    <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                      Valyuta
                    </th>
                  )}
                  <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Изоҳ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {loading ? (
                  <tr>
                    <td
                      colSpan={isAccountantMode ? 4 : 3}
                      className="px-4 py-12 text-center"
                    >
                      <div className="flex flex-col items-center gap-2 text-gray-500">
                        <Loader2 className="size-8 animate-spin text-blue-500" />
                        <span className="text-sm">Юкланмоқда...</span>
                      </div>
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td
                      colSpan={isAccountantMode ? 4 : 3}
                      className="px-4 py-8 text-center text-red-600 text-sm"
                    >
                      {error}
                    </td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td
                      colSpan={isAccountantMode ? 4 : 3}
                      className="px-4 py-8 text-center text-gray-500"
                    >
                      To&apos;lovlar topilmadi
                    </td>
                  </tr>
                ) : (
                  payments.map((p, index) => (
                    <tr key={index} className="hover:bg-gray-50/80">
                      <td className="px-4 py-3.5 text-sm text-gray-900">
                        {p.date || "—"}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-left text-gray-900 tabular-nums">
                        {formatAmount(p.amount)}
                      </td>
                      {isAccountantMode && (
                        <td className="px-4 py-3.5 text-sm text-gray-700">
                          {p.moneyType || "—"}
                        </td>
                      )}
                      <td className="px-4 py-3.5 text-sm text-gray-700">
                        {p.comment || "—"}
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
