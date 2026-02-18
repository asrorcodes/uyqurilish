import { ChevronDown, ChevronRight, ArrowLeft } from "lucide-react";
import { useState, useEffect, useRef } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { getCounterPartyItems } from "../api/contractorsApi";
import type {
  CounterPartyItem,
  CounterPartyItemDetail,
} from "../api/contractorsApi";
import { useAppToast } from "@/components/common/Toast";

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

    if (fetchingIdRef.current === numId) return;
    fetchingIdRef.current = numId;

    setLoading(true);
    getCounterPartyItems(numId)
      .then((res) => setItems(res.data || []))
      .catch((err) => {
        console.error(err);
        toast.error("Хатолик", "Маълумотларни юклашда хатолик");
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
          onClick={() => navigate("/contractors")}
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
      {/* Header */}
      <div className="flex-shrink-0 p-4 bg-white border-b">
        <div className="flex items-center justify-between flex-wrap gap-4">
          <div className="flex items-center gap-4">
            <Button
              variant="outline"
              size="icon"
              onClick={() => navigate("/contractors")}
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

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-4">
        <div className="bg-white rounded-lg border">
          {loading ? (
            <div className="text-center py-12 text-gray-500">Юкланмоқда...</div>
          ) : items.length === 0 ? (
            <div className="text-center py-12 text-gray-500">
              Маълумотлар топилмади
            </div>
          ) : (
            <div>
              {/* Sticky column headers */}
              <div className="grid grid-cols-[20px_1fr_1fr_1fr_1fr_1fr_1fr_1fr] gap-2 px-3 py-2 bg-gray-100 border-b text-xs font-semibold text-gray-500 sticky top-0 z-10">
                <div />
                <div>Сана</div>
                <div>Манба</div>
                <div>Олувчи</div>
                <div>Таъминловчи</div>
                <div>Жами</div>
                <div>Тўланган</div>
                <div>Қолдиқ</div>
              </div>

              {/* Items */}
              <div className="divide-y divide-gray-100">
                {items.map((item, index) => {
                  const itemKey = `${id}-${index}`;
                  const isItemExpanded = expandedItems.has(itemKey);

                  return (
                    <div key={index}>
                      {/* Row */}
                      <div
                        className="grid grid-cols-[20px_1fr_1fr_1fr_1fr_1fr_1fr_1fr] gap-2 items-center px-3 py-1.5 cursor-pointer hover:bg-gray-50 transition-colors text-sm"
                        onClick={() =>
                          setExpandedItems((prev) => {
                            const next = new Set(prev);
                            if (isItemExpanded) next.delete(itemKey);
                            else next.add(itemKey);
                            return next;
                          })
                        }
                      >
                        <div className="flex items-center">
                          {isItemExpanded ? (
                            <ChevronDown size={14} className="text-gray-500" />
                          ) : (
                            <ChevronRight size={14} className="text-gray-500" />
                          )}
                        </div>
                        <div className="truncate">{item.date}</div>
                        <div className="truncate">{item.source}</div>
                        <div className="truncate">{item.receiverName}</div>
                        <div className="truncate">{item.supplierName}</div>

                        {item.finance && item.finance.length > 0 ? (
                          <>
                            <div>
                              {item.finance.map((f, idx) => (
                                <div key={idx} className="truncate">
                                  {f.total.toLocaleString()} {f.moneyType}
                                </div>
                              ))}
                            </div>
                            <div>
                              {item.finance.map((f, idx) => (
                                <div key={idx} className="truncate">
                                  {f.made.toLocaleString()} {f.moneyType}
                                </div>
                              ))}
                            </div>
                            <div>
                              {item.finance.map((f, idx) => (
                                <div key={idx} className="truncate">
                                  {f.rest.toLocaleString()} {f.moneyType}
                                </div>
                              ))}
                            </div>
                          </>
                        ) : (
                          <>
                            <div className="text-gray-400">-</div>
                            <div className="text-gray-400">-</div>
                            <div className="text-gray-400">-</div>
                          </>
                        )}
                      </div>

                      {/* Expanded detail */}
                      {isItemExpanded && (
                        <div className="px-4 pb-3 pt-2 bg-gray-50 border-t border-gray-200">
                          {item.items && item.items.length > 0 ? (
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="bg-gray-100">
                                    <th className="px-3 py-1.5 text-left">№</th>
                                    <th className="px-3 py-1.5 text-left">
                                      Код
                                    </th>
                                    <th className="px-3 py-1.5 text-left">
                                      Номи
                                    </th>
                                    <th className="px-3 py-1.5 text-left">
                                      Бирлик
                                    </th>
                                    <th className="px-3 py-1.5 text-right">
                                      Сўров миқдори
                                    </th>
                                    <th className="px-3 py-1.5 text-right">
                                      Бэрилган
                                    </th>
                                    <th className="px-3 py-1.5 text-right">
                                      Бирлик нарх
                                    </th>
                                    <th className="px-3 py-1.5 text-right">
                                      Умумий нарх
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {item.items.map((resource, idx) => (
                                    <tr key={resource.id} className="border-b">
                                      <td className="px-3 py-1.5">{idx + 1}</td>
                                      <td className="px-3 py-1.5">
                                        {resource.code || "-"}
                                      </td>
                                      <td
                                        className="px-3 py-1.5"
                                        title={resource.name}
                                      >
                                        {resource.name.slice(0, 15)}
                                        {resource.name.length > 15 ? "..." : ""}
                                      </td>
                                      <td className="px-3 py-1.5">
                                        {resource.unit}
                                      </td>
                                      <td className="px-3 py-1.5 text-right">
                                        {resource.requestAmount.toLocaleString()}
                                      </td>
                                      <td className="px-3 py-1.5 text-right">
                                        {resource.madeAmount.toLocaleString()}
                                      </td>
                                      <td className="px-3 py-1.5 text-right">
                                        {resource.unitPrice.toLocaleString()}
                                      </td>
                                      <td className="px-3 py-1.5 text-right">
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
                            <div className="text-center py-3 text-gray-500">
                              Маълумот йўқ
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContractorDetailPage;
