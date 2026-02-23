import { useState, useEffect, useMemo, useRef } from 'react';
import { Loader2, Banknote } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';
import { useAppToast } from '@/components/common/Toast';
import { getCounterPartiesSelections, postCounterPartiesRequest } from '../api/contractorsApi';
import type { CounterPartyItem } from '../api/contractorsApi';

export interface RequestMoneyModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedIds: number[];
  onSuccess?: () => void;
}

export const RequestMoneyModal = ({
  open,
  onOpenChange,
  selectedIds,
  onSuccess,
}: RequestMoneyModalProps) => {
  const toast = useAppToast();
  const [selectionDetails, setSelectionDetails] = useState<CounterPartyItem[]>([]);
  const [selectionLoading, setSelectionLoading] = useState(false);
  const [selectionAmounts, setSelectionAmounts] = useState<Record<number, number>>({});
  const [requestComment, setRequestComment] = useState('');
  const [requestSubmitting, setRequestSubmitting] = useState(false);

  const selectedIdsStable = useMemo(
    () => selectedIds.slice().sort((a, b) => a - b).join(','),
    [selectedIds]
  );

  const lastFetchedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!open || selectedIds.length === 0) {
      setSelectionDetails([]);
      setSelectionAmounts({});
      setRequestComment('');
      if (!open) lastFetchedRef.current = null;
      return;
    }
    const cacheKey = `${open}-${selectedIdsStable}`;
    if (lastFetchedRef.current === cacheKey) return;
    lastFetchedRef.current = cacheKey;

    setSelectionLoading(true);
    getCounterPartiesSelections(selectedIds)
      .then((res) => {
        const list = res.data || [];
        setSelectionDetails(list);
        const amounts: Record<number, number> = {};
        list.forEach((c) => {
          const loanVal = c.loan != null ? Number(c.loan) : 0;
          amounts[c.id] = loanVal > 0 ? loanVal : 0;
        });
        setSelectionAmounts(amounts);
      })
      .catch((err) => {
        console.error(err);
        toast.error('Хатолик', 'Маълумотларни юклашда хатолик');
        setSelectionDetails([]);
        lastFetchedRef.current = null;
      })
      .finally(() => setSelectionLoading(false));
    // Faqat open va selectedIdsStable o'zgarganda fetch; toast dependency dan chiqarildi (infinite loop oldini olish)
  }, [open, selectedIdsStable]);

  const updateRequestAmount = (contractorId: number, amount: number) => {
    setSelectionAmounts((prev) => ({ ...prev, [contractorId]: amount }));
  };

  const totalRequested = useMemo(() => {
    return Object.values(selectionAmounts).reduce((s, a) => s + (a || 0), 0);
  }, [selectionAmounts]);

  const handleSubmit = async () => {
    const items = selectionDetails
      .filter((c) => (selectionAmounts[c.id] ?? 0) > 0)
      .map((c) => ({ id: c.id, amount: selectionAmounts[c.id] ?? 0 }));
    if (items.length === 0) {
      toast.error('Хатолик', 'Кам деганда бир контрагент учун сумма киритинг');
      return;
    }
    setRequestSubmitting(true);
    try {
      await postCounterPartiesRequest({ items, comment: requestComment });
      toast.success('Муваффақиятли', 'Пул сўрови юборилди');
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      const message =
        err && typeof err === 'object' && 'response' in err
          ? (err as { response?: { data?: { message?: string } } })?.response?.data?.message
          : undefined;
      toast.error('Хатолик', message || 'Пул сўровини юборишда хатолик');
    } finally {
      setRequestSubmitting(false);
    }
  };

  const handleClose = (isOpen: boolean) => {
    if (!isOpen) setRequestComment('');
    onOpenChange(isOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden flex flex-col p-0 gap-0 sm:rounded-xl">
        <DialogHeader className="px-6 pr-12 pt-6 pb-4 border-b bg-gradient-to-r from-[#635bff]/5 to-transparent">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#635bff]/10 text-[#635bff]">
              <Banknote className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle className="text-xl font-semibold text-gray-900">
                Pul so&apos;rash
              </DialogTitle>
              <p className="text-sm text-gray-500 mt-0.5">
                Tanlangan kontragentlar uchun pul so&apos;rovini yuboring
              </p>
            </div>
          </div>
        </DialogHeader>

        {selectionLoading ? (
          <div className="flex flex-1 items-center justify-center py-16 px-6">
            <div className="flex flex-col items-center gap-4 rounded-xl border border-gray-200 bg-gray-50/80 px-8 py-10">
              <Loader2 className="h-8 w-8 animate-spin text-[#635bff]" />
              <span className="text-gray-600 font-medium">Ma&apos;lumotlar yuklanmoqda...</span>
            </div>
          </div>
        ) : (
          <div className="flex-1 overflow-y-auto px-6 py-4">
            <div className="rounded-xl border border-gray-200 overflow-hidden shadow-sm">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="sticky top-0 z-10 bg-[#635bff]/5">
                    <tr>
                      <th className="px-4 py-3.5 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Kontragent
                      </th>
                      <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Jami
                      </th>
                      <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Berilgan
                      </th>
                      <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Balans
                      </th>
                      <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider">
                        Qarz
                      </th>
                      <th className="px-4 py-3.5 text-right text-xs font-semibold text-gray-600 uppercase tracking-wider min-w-[140px]">
                        So&apos;ralayotgan
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {selectionDetails.map((c) => (
                      <tr key={c.id} className="hover:bg-gray-50/80 transition-colors">
                        <td className="px-4 py-3.5 text-sm font-medium text-gray-900">
                          {c.name || '-'}
                        </td>
                        <td className="px-4 py-3.5 text-sm text-right text-gray-700 tabular-nums">
                          {(c.total ?? 0).toLocaleString('en-US', {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          })}{' '}
                          <span className="text-gray-500 text-xs">UZS</span>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-right text-gray-700 tabular-nums">
                          {(c.made ?? 0).toLocaleString('en-US', {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          })}{' '}
                          <span className="text-gray-500 text-xs">UZS</span>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-right text-gray-700 tabular-nums">
                          {(c.balance ?? 0).toLocaleString('en-US', {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          })}{' '}
                          <span className="text-gray-500 text-xs">UZS</span>
                        </td>
                        <td className="px-4 py-3.5 text-sm text-right text-gray-700 tabular-nums">
                          {(c.loan ?? 0).toLocaleString('en-US', {
                            minimumFractionDigits: 0,
                            maximumFractionDigits: 0,
                          })}{' '}
                          <span className="text-gray-500 text-xs">UZS</span>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <FormattedNumberInput
                            value={selectionAmounts[c.id] ?? 0}
                            onChange={(value) => updateRequestAmount(c.id, value)}
                            className="w-full min-w-[120px] max-w-[160px] h-9 ml-auto text-right rounded-lg border border-gray-300 bg-white px-3 focus:border-[#635bff] focus:ring-2 focus:ring-[#635bff]/20"
                            allowDecimals={false}
                            emptyWhenZero={true}
                            placeholder="0"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-gray-200 bg-gray-50/50 p-4">
              <Label className="text-sm font-medium text-gray-700">Izoh (ixtiyoriy)</Label>
              <Textarea
                value={requestComment}
                onChange={(e) => setRequestComment(e.target.value)}
                placeholder="Qo'shimcha izoh yozing..."
                className="mt-2 min-h-[88px] text-sm rounded-lg border-gray-200 bg-white resize-none focus:border-[#635bff] focus:ring-2 focus:ring-[#635bff]/20"
              />
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-4 px-6 py-4 border-t bg-gray-50/50">
          <div className="text-sm text-gray-600">
            {!selectionLoading && selectionDetails.length > 0 && (
              <>
                Jami so&apos;ralmoqda:{' '}
                <span className="font-semibold text-gray-900 tabular-nums">
                  {totalRequested.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 })}{' '}
                  UZS
                </span>
              </>
            )}
          </div>
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              onClick={() => handleClose(false)}
              disabled={requestSubmitting || selectionLoading}
              className="min-w-[100px]"
            >
              Bekor qilish
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={
                requestSubmitting ||
                selectionLoading ||
                totalRequested === 0
              }
              className="min-w-[120px] bg-[#635bff] hover:bg-[#7200e0] text-white"
            >
              {requestSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Yuborilmoqda...
                </>
              ) : (
                'Yuborish'
              )}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};
