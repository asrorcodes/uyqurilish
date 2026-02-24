import { useState, useEffect } from 'react';
import { History, Loader2 } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  getRequisitionPaymentHistories,
  type RequisitionPaymentItem,
} from '../api/contractorsApi';

function formatAmount(value: number | null | undefined, moneyType?: string | null) {
  const n = value ?? 0;
  const type = moneyType?.trim() || 'UZS';
  return `${Number(n).toLocaleString('en-US')} ${type}`;
}

export interface PaymentHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  counterpartyId: number;
  requisitionId: number | null;
  /** Ixtiyoriy: requisition qisqacha (sana, manba) — sarlavhada ko'rsatish uchun */
  requisitionLabel?: string;
}

export const PaymentHistoryModal = ({
  open,
  onOpenChange,
  counterpartyId,
  requisitionId,
  requisitionLabel,
}: PaymentHistoryModalProps) => {
  const [payments, setPayments] = useState<RequisitionPaymentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || requisitionId == null || counterpartyId <= 0) {
      setPayments([]);
      setError(null);
      return;
    }
    let cancelled = false;
    setLoading(true);
    setError(null);
    getRequisitionPaymentHistories(counterpartyId, requisitionId)
      .then((data) => {
        if (!cancelled) setPayments(data ?? []);
      })
      .catch(() => {
        if (!cancelled) {
          setPayments([]);
          setError('Маълумотларни юклашда хатолик');
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [open, counterpartyId, requisitionId]);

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
                {requisitionLabel ? ` — ${requisitionLabel}` : ''}
              </DialogTitle>
              <p className="text-sm text-gray-500 mt-0.5">
                Ushbu buyurtma bo&apos;yicha to&apos;lovlar ro&apos;yxati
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
                  <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Miqdor
                  </th>
                  <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Пул тури
                  </th>
                  <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Изоҳ
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {loading ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-12 text-center">
                      <div className="flex flex-col items-center gap-2 text-gray-500">
                        <Loader2 className="size-8 animate-spin text-blue-500" />
                        <span className="text-sm">Юкланмоқда...</span>
                      </div>
                    </td>
                  </tr>
                ) : error ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-red-600 text-sm">
                      {error}
                    </td>
                  </tr>
                ) : payments.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="px-4 py-8 text-center text-gray-500">
                      To&apos;lovlar topilmadi
                    </td>
                  </tr>
                ) : (
                  payments.map((p, index) => (
                    <tr key={index} className="hover:bg-gray-50/80">
                      <td className="px-4 py-3.5 text-sm text-gray-900">
                        {p.date || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-right text-gray-900 tabular-nums">
                        {formatAmount(p.amount, p.moneyType)}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-gray-700">
                        {p.moneyType || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-gray-700">
                        {p.comment || '—'}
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
