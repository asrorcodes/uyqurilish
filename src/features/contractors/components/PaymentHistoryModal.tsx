import { useState, useEffect } from 'react';
import { History } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { RequisitionPaymentItem } from '../api/contractorsApi';

function formatUzs(value: number | null | undefined) {
  const n = value ?? 0;
  return `${Number(n).toLocaleString('en-US')} UZS`;
}

// Statik ma'lumotlar — API tayyor bo'lgunga qadar
const STATIC_PAYMENTS: RequisitionPaymentItem[] = [
  { date: '2026-02-10', amount: 280_000, comment: "Qoldiq to'lov" },
  { date: '2026-02-07', amount: 300_000, comment: "Minvata uchun birinchi to'lov" },
  { date: '2026-01-21', amount: 420_000, comment: "Fanera uchun to'liq to'lov" },
];

export interface PaymentHistoryModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requisitionId: number | null;
  /** Ixtiyoriy: requisition qisqacha (sana, manba) — sarlavhada ko'rsatish uchun */
  requisitionLabel?: string;
}

export const PaymentHistoryModal = ({
  open,
  onOpenChange,
  requisitionId,
  requisitionLabel,
}: PaymentHistoryModalProps) => {
  const [payments, setPayments] = useState<RequisitionPaymentItem[]>([]);

  useEffect(() => {
    if (!open || requisitionId == null) {
      setPayments([]);
      return;
    }
    setPayments(STATIC_PAYMENTS);
  }, [open, requisitionId]);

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
                    Izoh
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={3} className="px-4 py-8 text-center text-gray-500">
                      To&apos;lovlar topilmadi
                    </td>
                  </tr>
                ) : (
                  payments.map((p, index) => (
                    <tr key={index} className="hover:bg-gray-50/80">
                      <td className="px-4 py-3.5 text-sm text-gray-900">
                        {p.date || '-'}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-right text-gray-900 tabular-nums">
                        {formatUzs(p.amount)}
                      </td>
                      <td className="px-4 py-3.5 text-sm text-gray-700">
                        {p.comment || '-'}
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
