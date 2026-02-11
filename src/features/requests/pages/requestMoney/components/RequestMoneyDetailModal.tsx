import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useAppToast } from '@/components/common/Toast';
import {
  getRequestMoneyDetails,
  payRequestMoneyDetails,
  type RequestMoneyPayItem,
  type RequestMoneyDetailWork,
} from '../api/requestMoneyApi';
import { formatPhoneDisplay } from '@/features/employees/utils/employeeUtils';

interface RequestMoneyDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestMoneyId: number | null;
  onSuccess?: () => void;
  /** ARCHIVED yoki ACCEPTED bo'lsa Saqlash tugmasi disabled */
  disableSave?: boolean;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('en-US').format(value);

export const RequestMoneyDetailModal = ({
  open,
  onOpenChange,
  requestMoneyId,
  onSuccess,
  disableSave = false,
}: RequestMoneyDetailModalProps) => {
  const toast = useAppToast();
  const [loading, setLoading] = useState(false);
  const [works, setWorks] = useState<RequestMoneyDetailWork[]>([]);
  const [payments, setPayments] = useState<Record<number, number>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (open && requestMoneyId) {
      const fetchDetails = async () => {
        setLoading(true);
        try {
          const response = await getRequestMoneyDetails(requestMoneyId);
          const loadedWorks = response.data?.works || [];
          setWorks(loadedWorks);

          // Har bir қатор учун default қиймат сифатида so'ralayotgan сумма ни ўрнатамиз
          const initialPayments: Record<number, number> = {};
          loadedWorks.forEach((work) => {
            if (work.requestAmount && work.requestAmount > 0) {
              initialPayments[work.id] = work.requestAmount;
            }
          });
          setPayments(initialPayments);
        } catch (error: any) {
          console.error('Error fetching request money details:', error);
          // Use toast without adding it to dependencies to avoid infinite loop
          toast.error(
            'Xatolik',
            error?.response?.data?.message || 'Маълумот юклашда хатолик'
          );
          setWorks([]);
        } finally {
          setLoading(false);
        }
      };
      fetchDetails();
    } else {
      setWorks([]);
      setPayments({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, requestMoneyId]);

  const handlePaymentChange = (workId: number, value: string) => {
    // Faqat рақамларни оламиз
    const cleaned = value.replace(/\D/g, '');

    // Агар input бўш ёки рақам йўқ бўлса, state'дан ўчириб ташлаймиз
    if (!cleaned) {
      setPayments((prev) => {
        const next = { ...prev };
        delete next[workId];
        return next;
      });
      return;
    }

    const numeric = Number(cleaned);
    setPayments((prev) => ({ ...prev, [workId]: numeric }));
  };

  const handleSavePayments = async () => {
    if (!requestMoneyId) return;

    const items: RequestMoneyPayItem[] = works
      .map((work) => ({
        sourceId: work.id,
        amount: payments[work.id] ?? 0,
      }))
      .filter((item) => item.amount > 0);

    if (items.length === 0) {
      toast.error('Хатолик', 'Тўлов суммаларини киритинг');
      return;
    }

    try {
      setSaving(true);
      await payRequestMoneyDetails(requestMoneyId, items);
      toast.success('Муваффақиятли', 'Тўловлар сақланди');
      if (onSuccess) {
        onSuccess();
      }
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error paying request money details:', error);
      toast.error(
        'Хатолик',
        error?.response?.data?.message || 'Тўловларни сақлашда хатолик'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-5xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl font-semibold">
            Пул сўрови деталлари
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Юкланмоқда...</p>
              </div>
            </div>
          ) : works.length === 0 ? (
            <div className="flex items-center justify-center py-20">
              <p className="text-gray-500">Маълумот топилмади</p>
            </div>
          ) : (
            <div className="border rounded-lg overflow-hidden">
              <table className="w-full">
                <thead className="bg-[#635bff] text-white">
                  <tr>
                    <th className="px-4 py-3 text-left text-sm font-semibold">
                      МАСЪУЛ ШАХС
                    </th>
                    <th className="px-4 py-3 text-left text-sm font-semibold">
                      ИШ НОМИ
                    </th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">
                      УМУМИЙ СУММА
                    </th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">
                      БЕРИЛГАН ПУЛ
                    </th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">
                      ҚОЛГАН ПУЛ
                    </th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">
                      СЎРАЛАЁТГАН СУММА
                    </th>
                    <th className="px-4 py-3 text-right text-sm font-semibold">
                      БЕРИЛАДИГАН СУММА
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y bg-gray-50">
                  {works.map((work) => (
                    <tr key={work.id} className="hover:bg-gray-100">
                      <td className="px-4 py-3">
                        <div>
                          <div className="font-medium text-gray-900">
                            {work.username}
                          </div>
                          <div className="text-sm text-gray-500 mt-1">
                            {formatPhoneDisplay(work.phoneNumber)}
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-gray-900">
                        {work.workType}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-900">
                        {formatCurrency(work.totalAmount)} {work.moneyType}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-900">
                        {formatCurrency(work.madeAmount)}
                      </td>
                      <td className="px-4 py-3 text-right text-red-600 font-semibold">
                        {formatCurrency(work.restAmount)}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-900">
                        {formatCurrency(work.requestAmount)}
                      </td>
                      <td className="px-4 py-3 text-right text-gray-900">
                        <input
                          type="text"
                          inputMode="numeric"
                          className="w-32 border rounded px-2 py-1 text-sm text-right"
                          value={
                            payments[work.id] !== undefined
                              ? formatCurrency(payments[work.id])
                              : ''
                          }
                          onChange={(e) =>
                            handlePaymentChange(work.id, e.target.value)
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex justify-between items-center pt-4 border-t">
          <div className="text-xs text-gray-500 pl-1">
            Бериладиган сумма киритилган қаторлар бўйича тўлов амалга оширилади.
          </div>
          <Button
            variant="default"
            onClick={handleSavePayments}
            disabled={saving || works.length === 0 || disableSave}
            className="flex items-center text-white gap-2 bg-[#635bff] hover:bg-[#5548d9]"
          >
            Сақлаш
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
