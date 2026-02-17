import { ChevronDown, ChevronRight, ArrowLeft } from 'lucide-react';
import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { getCounterPartyItems } from '../api/contractorsApi';
import type {
  CounterPartyItem,
  CounterPartyItemDetail,
} from '../api/contractorsApi';
import { useAppToast } from '@/components/common/Toast';

const ContractorDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useAppToast();

  const contractor = location.state?.contractor as CounterPartyItem | undefined;

  const [items, setItems] = useState<CounterPartyItemDetail[]>([]);
  const [loading, setLoading] = useState(true);
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set());
  const fetchingIdRef = useRef<number | null>(null);

  useEffect(() => {
    if (!id || !contractor) return;
    const numId = Number(id);
    if (Number.isNaN(numId)) return;

    // Strict Mode yoki qayta mount da ikki marta so'rov yuborilishini oldini olish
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
        <div className="bg-white rounded-lg border">
          {loading ? (
            <div className="text-center py-12 text-gray-500">
              Юкланмоқда...
            </div>
          ) : items.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              Маълумотлар топилмади
            </div>
          ) : (
            <div className="space-y-2 p-4">
              {items.map((item, index) => {
                const itemKey = `${id}-${index}`;
                const isItemExpanded = expandedItems.has(itemKey);

                return (
                  <div
                    key={index}
                    className="bg-gray-50 rounded-lg border border-gray-200"
                  >
                    <div
                      className="p-4 cursor-pointer hover:bg-gray-100 transition-colors"
                      onClick={() =>
                        setExpandedItems((prev) => {
                          const next = new Set(prev);
                          if (isItemExpanded) next.delete(itemKey);
                          else next.add(itemKey);
                          return next;
                        })
                      }
                    >
                      <div className="flex items-center gap-2">
                        {isItemExpanded ? (
                          <ChevronDown size={16} className="text-gray-600" />
                        ) : (
                          <ChevronRight size={16} className="text-gray-600" />
                        )}
                        <div className="grid grid-cols-7 gap-4 flex-1">
                          <div>
                            <div className="text-xs text-gray-500 mb-1">
                              Сана
                            </div>
                            <div className="font-medium">{item.date}</div>
                          </div>
                          <div>
                            <div className="text-xs text-gray-500 mb-1">
                              Манба
                            </div>
                            <div className="font-medium">{item.source}</div>
                          </div>
                          <div>
                            <div className="text-xs text-gray-500 mb-1">
                              Олувчи
                            </div>
                            <div className="font-medium">
                              {item.receiverName}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-gray-500 mb-1">
                              Таъминловчи
                            </div>
                            <div className="font-medium">
                              {item.supplierName}
                            </div>
                          </div>
                          {item.finance && item.finance.length > 0 ? (
                            <>
                              <div>
                                <div className="text-xs text-gray-500 mb-1">
                                  Жами
                                </div>
                                <div className="font-medium">
                                  {item.finance.map((f, idx) => (
                                    <div key={idx} className="text-left">
                                      {f.total.toLocaleString()} {f.moneyType}
                                    </div>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <div className="text-xs text-gray-500 mb-1">
                                  Тўланган
                                </div>
                                <div className="font-medium">
                                  {item.finance.map((f, idx) => (
                                    <div key={idx} className="text-left">
                                      {f.made.toLocaleString()} {f.moneyType}
                                    </div>
                                  ))}
                                </div>
                              </div>
                              <div>
                                <div className="text-xs text-gray-500 mb-1">
                                  Қолдиқ
                                </div>
                                <div className="font-medium">
                                  {item.finance.map((f, idx) => (
                                    <div key={idx} className="text-left">
                                      {f.rest.toLocaleString()} {f.moneyType}
                                    </div>
                                  ))}
                                </div>
                              </div>
                            </>
                          ) : (
                            <>
                              <div>
                                <div className="text-xs text-gray-500 mb-1">
                                  Жами
                                </div>
                                <div className="font-medium text-gray-400">
                                  -
                                </div>
                              </div>
                              <div>
                                <div className="text-xs text-gray-500 mb-1">
                                  Тўланган
                                </div>
                                <div className="font-medium text-gray-400">
                                  -
                                </div>
                              </div>
                              <div>
                                <div className="text-xs text-gray-500 mb-1">
                                  Қолдиқ
                                </div>
                                <div className="font-medium text-gray-400">
                                  -
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    {isItemExpanded && (
                      <div className="px-4 pb-4 pt-0 border-t border-gray-200">
                        {item.items && item.items.length > 0 ? (
                          <div className="mt-4 overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="bg-gray-100">
                                  <th className="px-3 py-2 text-left">№</th>
                                  <th className="px-3 py-2 text-left">Код</th>
                                  <th className="px-3 py-2 text-left">Номи</th>
                                  <th className="px-3 py-2 text-left">
                                    Бирлик
                                  </th>
                                  <th className="px-3 py-2 text-right">
                                    Сўров миқдори
                                  </th>
                                  <th className="px-3 py-2 text-right">
                                    Бэрилган
                                  </th>
                                  <th className="px-3 py-2 text-right">
                                    Бирлик нарх
                                  </th>
                                  <th className="px-3 py-2 text-right">
                                    Умумий нарх
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {item.items.map((resource, idx) => (
                                  <tr key={resource.id} className="border-b">
                                    <td className="px-3 py-2">{idx + 1}</td>
                                    <td className="px-3 py-2">
                                      {resource.code || '-'}
                                    </td>
                                    <td
                                      className="px-3 py-2"
                                      title={resource.name}
                                    >
                                      {resource.name.slice(0, 15)}
                                      {resource.name.length > 15 ? '...' : ''}
                                    </td>
                                    <td className="px-3 py-2">
                                      {resource.unit}
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                      {resource.requestAmount.toLocaleString()}
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                      {resource.madeAmount.toLocaleString()}
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                      {resource.unitPrice.toLocaleString()}
                                    </td>
                                    <td className="px-3 py-2 text-right">
                                      {(
                                        resource.madeAmount *
                                        resource.unitPrice
                                      ).toLocaleString()}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        ) : (
                          <div className="mt-4 text-center py-4 text-gray-500">
                            Маълумот йўқ
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContractorDetailPage;
