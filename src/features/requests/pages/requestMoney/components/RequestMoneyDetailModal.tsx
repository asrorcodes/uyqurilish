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
  type RequestMoneyDetailWork,
} from '../api/requestMoneyApi';
import { X } from 'lucide-react';
import { formatPhoneDisplay } from '@/features/employees/utils/employeeUtils';

interface RequestMoneyDetailModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  requestMoneyId: number | null;
}

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('uz-UZ').format(value);

export const RequestMoneyDetailModal = ({
  open,
  onOpenChange,
  requestMoneyId,
}: RequestMoneyDetailModalProps) => {
  const toast = useAppToast();
  const [loading, setLoading] = useState(false);
  const [works, setWorks] = useState<RequestMoneyDetailWork[]>([]);

  useEffect(() => {
    if (open && requestMoneyId) {
      const fetchDetails = async () => {
        setLoading(true);
        try {
          const response = await getRequestMoneyDetails(requestMoneyId);
          setWorks(response.data?.works || []);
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
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, requestMoneyId]);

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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="flex justify-end pt-4 border-t">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex items-center gap-2"
          >
            <X size={16} />
            Ёпиш
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};
