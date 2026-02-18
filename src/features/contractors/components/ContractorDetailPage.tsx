import { ChevronRight, ArrowLeft, Eye } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { getCounterPartyItems } from '../api/contractorsApi';
import type {
  CounterPartyItem,
  CounterPartyItemDetail,
  CounterPartyItemFinance,
} from '../api/contractorsApi';
import { useAppToast } from '@/components/common/Toast';

function formatMoney(value: number, moneyType: string) {
  return `${value.toLocaleString('en-US')} ${moneyType}`;
}

const ContractorDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useAppToast();

  const contractor = location.state?.contractor as CounterPartyItem | undefined;

  const [items, setItems] = useState<CounterPartyItemDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const fetchingIdRef = useRef<number | null>(null);

  useEffect(() => {
    const stateContractor = location.state?.contractor as CounterPartyItem | undefined;
    if (!id || !stateContractor) return;
    const numId = Number(id);
    if (Number.isNaN(numId)) return;

    if (fetchingIdRef.current === numId) return;
    fetchingIdRef.current = numId;

    setLoading(true);
    getCounterPartyItems(numId)
      .then((res) => setItems(res.data || []))
      .catch((err) => {
        console.error(err);
        toast.error('Хатолик', 'Маълумотларни юклашда хатолик');
        setItems([]);
      })
      .finally(() => {
        if (fetchingIdRef.current === numId) fetchingIdRef.current = null;
        setLoading(false);
      });
    // Faqat id o'zgarganda fetch qilamiz; contractor/toast dependency qo'shilmasa infinite loop bo'ladi
  }, [id]);

  if (!contractor) {
    return (
      <div className="p-6">
        <Button
          variant="outline"
          onClick={() => navigate('/contractors')}
          className="mb-4 flex items-center gap-2"
        >
          <ArrowLeft size={18} />
          Orqaga
        </Button>
        <p className="text-gray-500">Маълумот топилмади. Рўйхатдан киринг.</p>
      </div>
    );
  }

  const paid = contractor.credit ?? 0;
  const total = contractor.debit ?? 0;
  const pending = Math.max(0, total - paid);

  const getFirstFinance = (item: CounterPartyItemDetail): CounterPartyItemFinance | null =>
    item.finance && item.finance.length > 0 ? item.finance[0] : null;

  return (
    <div className="flex flex-col h-full overflow-hidden">
      <div className="flex-shrink-0 p-4 bg-white border-b">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate('/contractors')}
              className="flex-shrink-0"
            >
              <ArrowLeft size={20} />
            </Button>
            <div>
              <h1 className="text-xl font-semibold text-gray-900">
                {contractor.name}
              </h1>
              <p className="text-sm text-gray-600 mt-0.5">
                {contractor.responsiblePerson}
                {contractor.phone && ` • ${contractor.phone}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-6">
            <div className="text-right">
              <div className="text-xs text-gray-500">To&apos;langan</div>
              <div className="font-medium">{paid.toLocaleString()} UZS</div>
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-500">Kutilmoqda</div>
              <div className="font-medium text-amber-600">
                {pending.toLocaleString()} UZS
              </div>
            </div>
            <div className="text-right">
              <div className="text-xs text-gray-500">Umumiy</div>
              <div className="font-medium">{total.toLocaleString()} UZS</div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        <div
          className="rounded-xl overflow-hidden bg-gray-100/80"
          style={{ border: '1px solid #e5e7eb' }}
        >
          {loading ? (
            <div className="text-center py-12 text-gray-500 bg-white">
              Юкланмоқда...
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-12 text-gray-500 bg-white">
              Маълумотлар топилмади
            </div>
          ) : (
            <>
              {/* Header row */}
              <div className="grid grid-cols-[auto_1fr_1fr_1fr_1fr_1fr_1fr_1fr_auto] gap-4 px-4 py-3 bg-transparent text-gray-500 text-sm font-normal">
                <div className="w-5" />
                <div>Sana</div>
                <div>Manba</div>
                <div>Oluvchi</div>
                <div>Ta&apos;minlovchi</div>
                <div className="text-right">Jami</div>
                <div className="text-right">To&apos;langan</div>
                <div className="text-right">Qoldiq</div>
                <div className="w-8" />
              </div>

              {/* Data rows */}
              {items.map((item, index) => {
                const finance = getFirstFinance(item);
                const isExpanded = expandedIndex === index;
                const hasItems = item.items && item.items.length > 0;

                return (
                  <div key={index}>
                    <div
                      className={`grid grid-cols-[auto_1fr_1fr_1fr_1fr_1fr_1fr_1fr_auto] gap-4 px-4 py-3 items-center bg-white border-b border-gray-100 last:border-b-0 cursor-pointer hover:bg-gray-50/80 transition-colors ${
                        hasItems ? 'cursor-pointer' : ''
                      }`}
                      onClick={() =>
                        hasItems &&
                        setExpandedIndex((prev) => (prev === index ? null : index))
                      }
                    >
                      <div className="flex items-center justify-center w-5 text-gray-600">
                        <ChevronRight size={16} strokeWidth={2.5} />
                      </div>
                      <div className="font-semibold text-gray-900 truncate" title={item.date}>
                        {item.date}
                      </div>
                      <div className="font-semibold text-gray-900 truncate" title={item.source}>
                        {item.source}
                      </div>
                      <div className="font-semibold text-gray-900 truncate" title={item.receiverName}>
                        {item.receiverName}
                      </div>
                      <div className="font-semibold text-gray-900 truncate" title={item.supplierName}>
                        {item.supplierName}
                      </div>
                      <div className="text-right font-semibold text-gray-900">
                        {finance
                          ? formatMoney(finance.total, finance.moneyType)
                          : '-'}
                      </div>
                      <div className="text-right font-semibold text-gray-900">
                        {finance
                          ? formatMoney(finance.made, finance.moneyType)
                          : '-'}
                      </div>
                      <div className="text-right font-semibold text-gray-900">
                        {finance
                          ? formatMoney(finance.rest, finance.moneyType)
                          : '-'}
                      </div>
                      <div
                        className="flex items-center justify-center w-8 text-gray-600 hover:text-gray-900"
                        onClick={(e) => {
                          e.stopPropagation();
                          if (hasItems)
                            setExpandedIndex((prev) => (prev === index ? null : index));
                        }}
                      >
                        <Eye size={18} strokeWidth={1.5} className="opacity-80" />
                      </div>
                    </div>

                    {isExpanded && hasItems && (
                      <div className="bg-gray-50/90 border-b border-gray-100 px-4 py-4">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="text-gray-500 text-xs font-normal">
                              <th className="text-left py-2 pr-3">№</th>
                              <th className="text-left py-2 pr-3">Код</th>
                              <th className="text-left py-2 pr-3">Номи</th>
                              <th className="text-left py-2 pr-3">Бирлик</th>
                              <th className="text-right py-2 pr-3">Сўров миқдори</th>
                              <th className="text-right py-2 pr-3">Бэрилган</th>
                              <th className="text-right py-2 pr-3">Бирлик нарх</th>
                              <th className="text-right py-2">Умумий нарх</th>
                            </tr>
                          </thead>
                          <tbody>
                            {item.items!.map((resource, idx) => (
                              <tr key={resource.id} className="border-t border-gray-100">
                                <td className="py-2 pr-3 text-gray-900">{idx + 1}</td>
                                <td className="py-2 pr-3 text-gray-900">{resource.code || '-'}</td>
                                <td className="py-2 pr-3 text-gray-900" title={resource.name}>
                                  {resource.name.slice(0, 15)}
                                  {resource.name.length > 15 ? '...' : ''}
                                </td>
                                <td className="py-2 pr-3 text-gray-900">{resource.unit}</td>
                                <td className="py-2 pr-3 text-right text-gray-900">
                                  {resource.requestAmount.toLocaleString()}
                                </td>
                                <td className="py-2 pr-3 text-right text-gray-900">
                                  {resource.madeAmount.toLocaleString()}
                                </td>
                                <td className="py-2 pr-3 text-right text-gray-900">
                                  {resource.unitPrice.toLocaleString()}
                                </td>
                                <td className="py-2 text-right text-gray-900">
                                  {(resource.madeAmount * resource.unitPrice).toLocaleString()}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContractorDetailPage;
