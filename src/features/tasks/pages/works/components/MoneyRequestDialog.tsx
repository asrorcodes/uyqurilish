import { useState, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogHeader,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useAppToast } from '@/components/common/Toast';
import type { WorkItem } from '../types/works';
import { validateMoneyAmount } from '../utils/workValidation';

interface MoneyRequestDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: WorkItem | null;
  onSubmit: (amount: number, comment: string) => Promise<void>;
}

export const MoneyRequestDialog = ({
  open,
  onOpenChange,
  work,
  onSubmit,
}: MoneyRequestDialogProps) => {
  const toast = useAppToast();
  const [moneyAmount, setMoneyAmount] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const remainingAmount = useMemo(() => {
    if (!work) return 0;
    if (work.finance) return work.finance.rest || 0;
    const total = work.amount * work.unitPrice;
    return Math.max(total, 0);
  }, [work]);

  const handleSubmit = async () => {
    if (!work) return;

    const validation = validateMoneyAmount(moneyAmount);
    if (!validation.isValid) {
      toast.error('Хатолик', validation.error || 'Сумма киритинг');
      return;
    }

    setIsSubmitting(true);
    try {
      await onSubmit(Number(moneyAmount), comment);
      setMoneyAmount('');
      setComment('');
      onOpenChange(false);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!work) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Пул сўраш</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2 text-sm">
            <div className="text-gray-600">Объект:</div>
            <div className="text-right font-medium">{work.buildingName}</div>
            <div className="text-gray-600">Умумий нарх:</div>
            <div className="text-right">
              {(work.amount * work.unitPrice).toLocaleString()} {work.moneyType}
            </div>
            <div className="text-gray-600">Берилган сумма:</div>
            <div className="text-right text-green-600">
              {(work.finance?.made || 0).toLocaleString()} {work.moneyType}
            </div>
            <div className="text-gray-600">Бериладиган сумма:</div>
            <div className="text-right text-blue-600 font-semibold">
              {remainingAmount.toLocaleString()} {work.moneyType}
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-sm text-gray-700">
              Пул миқдори ({work.moneyType})
            </label>
            <input
              value={
                moneyAmount ? Number(moneyAmount).toLocaleString('uz-UZ') : ''
              }
              onChange={(e) => {
                const value = e.target.value.replace(/[^\d]/g, '');
                setMoneyAmount(value);
              }}
              placeholder="Сумма киритинг"
              className="w-full h-10 border rounded px-3"
              type="text"
            />
          </div>
          <div className="flex items-center gap-2">
            {[25, 50, 100].map((p) => (
              <button
                key={p}
                onClick={() =>
                  setMoneyAmount(
                    String(Math.floor((remainingAmount * p) / 100))
                  )
                }
                className="flex-1 h-9 border rounded text-sm hover:bg-gray-50"
              >
                {p}%
              </button>
            ))}
          </div>
          <div>
            <label htmlFor="comment">Изоҳ</label>
            <textarea
              value={comment}
              onChange={(e) => {
                e.stopPropagation();
                setComment(e.target.value);
              }}
              id="comment"
              className="w-full h-28 border border-gray-300 resize-none rounded-lg px-2 text-sm"
            ></textarea>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Бекор қилиш
          </Button>
          <Button
            onClick={handleSubmit}
            className="bg-[#635bff] text-white"
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Юкланмоқда...' : 'Сақлаш'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
