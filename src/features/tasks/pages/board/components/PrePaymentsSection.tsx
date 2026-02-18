import { memo } from "react";
import { Button } from "@/components/ui/button";
import { Wallet, ChevronDown, ChevronUp } from "lucide-react";
import { formatNumberWithDecimals } from "../utils/editWorkOrderModalUtils";
import type { PrePaymentItem } from "../api/boardApi";

export interface PrePaymentsSectionProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  loading: boolean;
  error: string | null;
  payments: PrePaymentItem[];
  sum: number;
  rest: number;
  onRefetch: () => void;
}

export const PrePaymentsSection = memo(function PrePaymentsSection({
  open,
  onOpenChange,
  loading,
  error,
  payments,
  sum,
  rest,
  onRefetch,
}: PrePaymentsSectionProps) {
  return (
    <div className="border rounded-lg overflow-hidden">
      <button
        onClick={() => onOpenChange(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors shadow-sm"
      >
        <div className="flex items-center gap-2 flex-1">
          <Wallet size={18} className="text-gray-600" />
          {!loading && (
            <>
              <span className="text-green-600 font-medium">
                Олинган аванслар: {formatNumberWithDecimals(sum)} сўм
              </span>
              <span className="text-blue-600 font-medium ml-4">
                Қолган сумма: {formatNumberWithDecimals(rest)} сўм
              </span>
            </>
          )}
        </div>
        {open ? (
          <ChevronUp size={20} className="text-gray-500" />
        ) : (
          <ChevronDown size={20} className="text-gray-500" />
        )}
      </button>

      {open && (
        <div className="p-4">
          {loading && (
            <div className="p-10 text-center text-gray-500">
              Маълумот юкланмоқда...
            </div>
          )}
          {error && !loading && (
            <div className="p-10 text-center space-y-3">
              <div className="text-red-600 font-medium">{error}</div>
              <Button variant="outline" size="sm" onClick={onRefetch}>
                Қайта уриниш
              </Button>
            </div>
          )}
          {!loading && !error && payments.length === 0 && (
            <div className="p-10 text-center text-gray-500">
              Аванслар топилмади
            </div>
          )}
          {!loading && !error && payments.length > 0 && (
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full table-fixed">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="w-1/3 px-4 py-2 text-left text-xs font-medium text-gray-600">
                      Берилган сана
                    </th>
                    <th className="w-1/3 px-4 py-2 text-right text-xs font-medium text-gray-600">
                      Пул миқдори (UZS)
                    </th>
                    <th className="w-1/3 px-4 py-2 text-left text-xs font-medium text-gray-600">
                      Изоҳ
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {payments.map((payment) => {
                    const givenDate = payment.createdAt
                      ? new Date(payment.createdAt).toISOString().split("T")[0]
                      : "—";
                    return (
                      <tr
                        key={payment.id}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="w-1/3 px-4 py-3 text-sm text-gray-700">
                          {givenDate}
                        </td>
                        <td className="w-1/3 px-4 py-3 text-sm text-gray-700 text-right">
                          {formatNumberWithDecimals(payment.amount)}
                        </td>
                        <td className="w-1/3 px-4 py-3 text-sm text-gray-700">
                          {payment.comment || "—"}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
