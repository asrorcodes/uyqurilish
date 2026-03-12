import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import {
  getAccountantCounterpartyTransactions,
  type AccountantTransactionItem,
} from "../api/contractorsApi";

function formatAmount(value: number | null | undefined) {
  const n = value ?? 0;
  return `${Number(n).toLocaleString("en-US")}`;
}

function formatDate(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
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

export const ContractorPaymentHistory = ({
  counterpartyId,
}: {
  counterpartyId: number;
}) => {
  const [payments, setPayments] = useState<AccountantTransactionItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (counterpartyId <= 0) return;

    let cancelled = false;
    setLoading(true);
    setError(null);
    setPayments([]);

    getAccountantCounterpartyTransactions(counterpartyId, {
      page: 0,
      size: 100,
    })
      .then((data) => {
        if (!cancelled) setPayments(data);
      })
      .catch(() => {
        if (!cancelled) {
          setError("Маълумотларни юклашда хатолик");
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [counterpartyId]);

  return (
    <div className="bg-white border-t rounded-lg overflow-x-auto">
      <table className="w-full">
        <thead className="bg-gray-50">
          <tr>
            <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
              Сана
            </th>
            <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
              Миқдор
            </th>
            <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
              Валюта
            </th>
            <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
              Изоҳ
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {loading ? (
            <tr>
              <td colSpan={4} className="px-4 py-12 text-center">
                <div className="flex flex-col items-center gap-2 text-gray-500">
                  <Loader2 className="size-8 animate-spin text-blue-500 mx-auto" />
                  <span className="text-sm">Юкланмоқда...</span>
                </div>
              </td>
            </tr>
          ) : error ? (
            <tr>
              <td
                colSpan={4}
                className="px-4 py-8 text-center text-red-600 text-sm"
              >
                {error}
              </td>
            </tr>
          ) : payments.length === 0 ? (
            <tr>
              <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                Тўловлар топилмади
              </td>
            </tr>
          ) : (
            payments.map((p, index) => (
              <tr key={index} className="hover:bg-gray-50/80">
                <td className="px-4 py-3.5 text-sm text-gray-900">
                  {formatDate(p.createdAt) || "—"}
                </td>
                <td className="px-4 py-3.5 text-sm text-left text-gray-900 tabular-nums">
                  {formatAmount(p.amount)}
                </td>
                <td className="px-4 py-3.5 text-sm text-gray-700">
                  {p.moneyType || "—"}
                </td>
                <td className="px-4 py-3.5 text-sm text-gray-700">
                  {p.comment || "—"}
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
};
