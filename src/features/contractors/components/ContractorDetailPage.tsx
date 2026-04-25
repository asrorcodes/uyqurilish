import {
  ArrowLeft,
  Edit,
  Trash2,
  ChevronRight,
  Eye,
  Loader2,
} from "lucide-react";
import { useState, useEffect, useRef, useCallback, Fragment } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import {
  getCounterPartyRequisitions,
  getRequisitionResources,
  getCounterPartyById,
} from "../api/contractorsApi";
import type {
  CounterPartyItem,
  CounterPartyRequisitionItem,
  RequisitionResourceItem,
} from "../api/contractorsApi";
import { useAppToast } from "@/components/common/toast";
import { useContractors } from "../hooks/useContractors";
import { RequestMoneyModal } from "./RequestMoneyModal";
import { GiveMoneyModal } from "./GiveMoneyModal";
import { PaymentHistoryModal } from "./PaymentHistoryModal";
import { EditContractorModal } from "./EditContractorModal";
import { useInfiniteScroll } from "../../resources/pages/resourceBoardPage/hooks/useInfiniteScroll";
import { ContractorPaymentHistory } from "./ContractorPaymentHistory";
import type { CreateContractorFormData } from "./CreateContractorModal";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

function formatUzs(value: number | null | undefined) {
  const n = value ?? 0;
  return `${Number(n).toLocaleString("en-US")} `;
}

const ContractorDetailPage = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useAppToast();
  const { updateContractor, deleteContractor } = useContractors(
    { page: 0, size: 1 },
    { enabled: true },
  );

  const { user } = useAuthStore();
  const isAccountant = user?.roles?.includes("ACCOUNTANT");

  const contractor = location.state?.contractor as CounterPartyItem | undefined;

  const [activeTab, setActiveTab] = useState<"requisitions" | "paymentHistory">(
    "requisitions",
  );
  const [paymentHistoryLoaded, setPaymentHistoryLoaded] = useState(false);

  useEffect(() => {
    if (activeTab === "paymentHistory" && !paymentHistoryLoaded) {
      setPaymentHistoryLoaded(true);
    }
  }, [activeTab, paymentHistoryLoaded]);

  const [items, setItems] = useState<CounterPartyRequisitionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [requisitionsMeta, setRequisitionsMeta] = useState<{
    total?: number;
    other?: import("../api/contractorsApi").CounterPartyRequisitionsMetadataOther;
  }>({});
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);
  const [resourcesByRequisitionId, setResourcesByRequisitionId] = useState<
    Record<number, RequisitionResourceItem[]>
  >({});
  const [loadingResourcesId, setLoadingResourcesId] = useState<number | null>(
    null,
  );
  const fetchingIdRef = useRef<number | null>(null);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const [formData, setFormData] = useState<CreateContractorFormData>({
    name: "",
    responsiblePerson: "",
    phone: "",
    moneyTypeId: null,
  });
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [requestMoneyModalOpen, setRequestMoneyModalOpen] = useState(false);
  const [giveMoneyModalOpen, setGiveMoneyModalOpen] = useState(false);
  const [paymentHistoryModalOpen, setPaymentHistoryModalOpen] = useState(false);
  const [paymentHistoryRequisitionId, setPaymentHistoryRequisitionId] =
    useState<number | null>(null);
  const [paymentHistoryRequisitionLabel, setPaymentHistoryRequisitionLabel] =
    useState<string>("");

  const fetchData = useCallback(
    (pageToFetch = 0) => {
      if (!id) return;
      const numId = Number(id);
      if (Number.isNaN(numId)) return;

      if (pageToFetch === 0) {
        setLoading(true);
      } else {
        setIsFetchingMore(true);
      }

      getCounterPartyRequisitions(numId, { page: pageToFetch, size: 50 })
        .then((res) => {
          const newItems = res.data || [];
          const total = res.metadata?.total ?? 0;

          setItems((prev) => {
            const combined =
              pageToFetch === 0 ? newItems : [...prev, ...newItems];
            setHasMore(combined.length < total);
            return combined;
          });

          setRequisitionsMeta({
            total: total,
            other: res.metadata?.other,
          });

          setPage(pageToFetch);
        })
        .catch((err) => {
          console.error(err);
          toast.error("Хатолик", "Маълумотларни юклашда хатолик");
          if (pageToFetch === 0) {
            setItems([]);
            setRequisitionsMeta({});
            setHasMore(false);
          }
        })
        .finally(() => {
          if (fetchingIdRef.current === numId) fetchingIdRef.current = null;
          setLoading(false);
          setIsFetchingMore(false);
        });
    },
    [id, toast],
  );

  const handleLoadMore = useCallback(() => {
    if (!loading && !isFetchingMore && hasMore) {
      fetchData(page + 1);
    }
  }, [fetchData, loading, isFetchingMore, hasMore, page]);

  const infiniteScrollRef = useInfiniteScroll({
    hasMore,
    isLoading: loading || isFetchingMore,
    onLoadMore: handleLoadMore,
  });

  useEffect(() => {
    const stateContractor = location.state?.contractor as
      | CounterPartyItem
      | undefined;
    if (!id || !stateContractor) return;
    const numId = Number(id);
    if (Number.isNaN(numId)) return;

    if (fetchingIdRef.current === numId) return;
    fetchingIdRef.current = numId;

    fetchData();
    // Faqat id o'zgarganda fetch qilamiz; contractor/toast dependency qo'shilmasa infinite loop bo'ladi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleExpandRow = useCallback(
    (index: number, item: CounterPartyRequisitionItem) => {
      const isExpanded = expandedIndex === index;
      if (isExpanded) {
        setExpandedIndex(null);
        return;
      }
      setExpandedIndex(index);
      const rid = item.id;
      setLoadingResourcesId(rid);
      getRequisitionResources(rid, Number(id), { page: 0, size: 500 })
        .then((res) => {
          setResourcesByRequisitionId((prev) => ({
            ...prev,
            [rid]: res.data || [],
          }));
        })
        .catch((err) => {
          console.error(err);
          toast.error("Хатолик", "Ресурсларни юклашда хатолик");
        })
        .finally(() => setLoadingResourcesId(null));
    },
    [expandedIndex, toast],
  );

  if (!contractor) {
    return (
      <div className="p-6">
        <Button
          variant="outline"
          onClick={() => navigate("/contractors")}
          className="mb-4 flex items-center gap-2"
        >
          <ArrowLeft size={18} />
          Орқага
        </Button>
        <p className="text-gray-500">Маълумот топилмади. Рўйхатдан киринг.</p>
      </div>
    );
  }

  const other = requisitionsMeta.other;
  const balance = other?.balance != null ? Number(other.balance) : 0;
  const loan = other?.loan != null ? Number(other.loan) : 0;
  const paid = other?.totalMade != null ? Number(other.totalMade) : 0;
  const pending = other?.pending != null ? Number(other.pending) : 0;

  const selectableItems = items.filter(
    (item) => !(Number(item.total) === 0 && Number(item.rest) === 0),
  );

  const [editLoading, setEditLoading] = useState(false);

  const handleEditContractor = useCallback(async () => {
    if (!contractor) return;
    setEditLoading(true);
    try {
      const data = await getCounterPartyById(contractor.id);
      setFormData({
        name: data.name || "",
        responsiblePerson: data.responsiblePerson || data.contact || "",
        phone: data.phone || "",
        moneyTypeId: data.moneyTypeId ?? null,
      });
      setEditModalOpen(true);
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error(
        "Хатолик",
        e?.response?.data?.message ||
          "Контрагент маълумотларини юклашда хатолик",
      );
    } finally {
      setEditLoading(false);
    }
  }, [contractor, toast]);

  const handleDeleteContractor = () => {
    setDeleteDialogOpen(true);
  };

  const toggleSelect = (requisitionId: number) => {
    setSelectedIds((prev) =>
      prev.includes(requisitionId)
        ? prev.filter((id) => id !== requisitionId)
        : [...prev, requisitionId],
    );
  };

  const confirmDelete = async () => {
    if (!contractor) return;
    const result = await deleteContractor(contractor.id);
    if (result.success) {
      toast.success("Муваффақиятли", "Контрагент ўчирилди");
      setDeleteDialogOpen(false);
      navigate("/contractors");
    } else {
      toast.error("Хатолик", result.error || "Контрагент ўчиришда хатолик");
    }
  };

  const handleSaveContractor = async () => {
    if (!contractor) return;
    if (!formData.name.trim()) {
      toast.error("Хатолик", "Номи киритилиши керак");
      return;
    }
    if (!formData.responsiblePerson.trim()) {
      toast.error("Хатолик", "Контакт шахс киритилиши керак");
      return;
    }
    if (!formData.phone.trim()) {
      toast.error("Хатолик", "Телефон киритилиши керак");
      return;
    }
    if (formData.moneyTypeId == null) {
      toast.error("Хатолик", "Пул тури танланиши керак");
      return;
    }
    const data = {
      name: formData.name.trim(),
      responsiblePerson: formData.responsiblePerson.trim(),
      phone: formData.phone.trim(),
      moneyTypeId: formData.moneyTypeId,
    };

    setEditModalOpen(false);
    setFormData({
      name: "",
      responsiblePerson: "",
      phone: "",
      moneyTypeId: null,
    });

    const result = await updateContractor(contractor.id, data);
    if (result.success) {
      toast.success("Муваффақиятли", "Контрагент янгиланди");
      navigate(`/contractors/${contractor.id}`, {
        replace: true,
        state: { contractor: { ...contractor, ...data } },
      });
    } else {
      toast.error("Хатолик", result.error || "Контрагент янгилашда хатолик");
    }
  };

  return (
    <div className="flex flex-col h-full overflow-hidden">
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
                {contractor.contact}
                {contractor.phone && ` • ${contractor.phone}`}
                {contractor.moneyType &&
                  ` • Тўлов тури: ${contractor.moneyType}`}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleEditContractor();
                }}
                disabled={editLoading}
                className="flex items-center gap-1"
              >
                {editLoading ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Edit size={14} />
                )}
                Таҳрирлаш
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDeleteContractor();
                }}
                className="flex items-center gap-1 text-red-600 hover:text-red-700 hover:bg-red-50"
              >
                <Trash2 size={14} />
                Ўчириш
              </Button>
            </div>
          </div>
          <div className="flex items-center gap-6">
            {!isAccountant && (
              <>
                <Button
                  variant="default"
                  className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-10 px-4 flex-shrink-0"
                  onClick={() => setRequestMoneyModalOpen(true)}
                >
                  Пул сўраш
                </Button>
                <Button
                  variant="default"
                  className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-700 text-white h-10 px-4 flex-shrink-0 disabled:opacity-50 disabled:pointer-events-none"
                  onClick={() => setGiveMoneyModalOpen(true)}
                  disabled={selectedIds.length === 0}
                >
                  Пул тақсимлаш
                </Button>
              </>
            )}
            <div className="text-center">
              <div className="text-xs text-gray-500">Жами тўланган</div>
              <div className="font-medium">{Number(paid).toLocaleString()}</div>
            </div>
            <div className="text-center">
              <div className="text-xs text-gray-500">Кутилмоқда</div>
              <div className="font-medium text-amber-600">
                {Number(pending).toLocaleString()}
              </div>
            </div>
            {!isAccountant && (
              <div className="text-center">
                <div className="text-xs text-gray-500">Баланс</div>
                <div className="font-medium text-emerald-600">
                  {Number(balance).toLocaleString()}
                </div>
              </div>
            )}
            <div className="text-center">
              <div className="text-xs text-gray-500">Қарз</div>
              <div className="font-medium text-red-600">
                {Number(loan).toLocaleString()}
              </div>
            </div>
          </div>
        </div>
      </div>

      {isAccountant && (
        <div className="flex border-b bg-white px-4 flex-shrink-0">
          <button
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "requisitions"
                ? "border-[#635bff] text-[#635bff]"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
            onClick={() => setActiveTab("requisitions")}
          >
            Заявкалар
          </button>
          <button
            className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === "paymentHistory"
                ? "border-[#ff9100] text-[#ff9100]"
                : "border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300"
            }`}
            onClick={() => setActiveTab("paymentHistory")}
          >
            Пул тарихи
          </button>
        </div>
      )}

      <div className="flex-1 overflow-y-auto">
        <div
          className={
            !isAccountant || activeTab === "requisitions" ? "block" : "hidden"
          }
        >
          <div className="bg-white border-t rounded-lg overflow-x-auto">
            {loading ? (
              <div className="text-center py-12 text-gray-500">
                Юкланмоқда...
              </div>
            ) : items.length === 0 ? (
              <div className="text-center py-12 text-gray-500">
                Маълумотлар топилмади
              </div>
            ) : (
              <table
                className="w-full"
                style={{ tableLayout: "fixed", minWidth: "100%" }}
              >
                <colgroup>
                  <col style={{ width: "100px" }} />
                  <col style={{ width: "110px" }} />
                  <col style={{ width: "140px" }} />
                  <col style={{ width: "120px" }} />
                  <col style={{ width: "140px" }} />
                  <col style={{ width: "120px" }} />
                  <col style={{ width: "120px" }} />
                  <col style={{ width: "120px" }} />
                  <col style={{ width: "40px" }} />
                </colgroup>
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="py-4 px-2 text-center font-semibold text-sm text-gray-700">
                      <div className="flex items-center justify-center gap-2">
                        <span>N#</span>
                        {!isAccountant && (
                          <>
                            <Checkbox
                              checked={
                                selectableItems.length > 0 &&
                                selectedIds.length === selectableItems.length
                              }
                              onCheckedChange={(checked) => {
                                if (checked) {
                                  setSelectedIds(
                                    selectableItems.map((i) => i.id),
                                  );
                                } else {
                                  setSelectedIds([]);
                                }
                              }}
                              disabled={
                                balance === 0 || selectableItems.length === 0
                              }
                              aria-label="Барчасини танлаш"
                              className="h-5 w-5 border-2 border-gray-400 text-white data-[state=checked]:bg-[#635bff] data-[state=checked]:border-[#635bff] disabled:opacity-40 disabled:cursor-not-allowed"
                            />
                            <div className="w-4 h-4" />
                          </>
                        )}
                      </div>
                    </th>
                    <th className="text-left py-4 px-4 font-semibold text-sm text-gray-700">
                      Сана
                    </th>
                    <th className="text-left py-4 px-4 font-semibold text-sm text-gray-700">
                      Манба
                    </th>
                    <th className="text-left py-4 px-4 font-semibold text-sm text-gray-700">
                      Олувчи
                    </th>
                    <th className="text-left py-4 px-4 font-semibold text-sm text-gray-700">
                      Таъминловчи
                    </th>
                    <th className="text-right py-4 px-4 font-semibold text-sm text-gray-700">
                      Жами (UZS)
                    </th>
                    <th className="text-right py-4 px-4 font-semibold text-sm text-gray-700">
                      Тўланган
                    </th>
                    <th className="text-right py-4 px-4 font-semibold text-sm text-gray-700">
                      Қолдиқ
                    </th>
                    <th className="py-4 px-2 w-10" aria-hidden />
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => {
                    const isExpanded = expandedIndex === index;
                    const resources = resourcesByRequisitionId[item.id] ?? [];
                    const resourcesLoading = loadingResourcesId === item.id;
                    const isDisabled =
                      balance === 0 ||
                      (Number(item.total) === 0 && Number(item.rest) === 0);

                    return (
                      <Fragment key={item.id}>
                        <tr
                          className="border-b hover:bg-gray-50 cursor-pointer"
                          onClick={() => {
                            handleExpandRow(index, item);
                          }}
                        >
                          <td className="py-2 px-2">
                            <div className="flex items-center justify-center gap-2">
                              <span className="text-gray-600 text-sm tabular-nums">
                                {index + 1}
                              </span>
                              {!isAccountant && (
                                <span onClick={(e) => e.stopPropagation()}>
                                  <Checkbox
                                    checked={selectedIds.includes(item.id)}
                                    onCheckedChange={() =>
                                      toggleSelect(item.id)
                                    }
                                    disabled={isDisabled}
                                    aria-label={`Requisition ${item.id} ni tanlash`}
                                    className="h-5 w-5 border-2 border-gray-400 text-white data-[state=checked]:bg-[#635bff] data-[state=checked]:border-[#635bff] disabled:opacity-40 disabled:cursor-not-allowed"
                                  />
                                </span>
                              )}
                              <ChevronRight
                                size={16}
                                strokeWidth={2.5}
                                className={`shrink-0 text-gray-600 rounded p-0.5 ${isExpanded ? "rotate-90" : ""}`}
                              />
                            </div>
                          </td>
                          <td
                            className="py-2 px-4 font-medium text-gray-900 truncate"
                            title={item.deliveryDate}
                          >
                            {item.deliveryDate}
                          </td>
                          <td
                            className="py-2 px-4 font-medium text-gray-900 truncate"
                            title={item.source}
                          >
                            {item.source}
                          </td>
                          <td
                            className="py-2 px-4 font-medium text-gray-900 truncate"
                            title={item.receiver}
                          >
                            {item.receiver}
                          </td>
                          <td
                            className="py-2 px-4 font-medium text-gray-900 truncate"
                            title={item.supplier}
                          >
                            {item.supplier}
                          </td>
                          <td className="py-2 px-4 text-right font-medium text-gray-900 tabular-nums">
                            {formatUzs(item.total)}
                          </td>
                          <td className="py-2 px-4 text-right font-medium text-gray-900 tabular-nums">
                            {item.madeTotal != null
                              ? formatUzs(item.madeTotal)
                              : "0"}
                          </td>
                          <td className="py-2 px-4 text-right font-medium text-gray-900 tabular-nums">
                            {formatUzs(item.rest)}
                          </td>
                          <td
                            className="py-2 px-2 text-center align-middle"
                            onClick={(e) => {
                              e.stopPropagation();
                              setPaymentHistoryRequisitionId(item.id);
                              setPaymentHistoryRequisitionLabel(
                                `${item.deliveryDate ?? ""} • ${item.source ?? ""}`.trim() ||
                                  `#${item.id}`,
                              );
                              setPaymentHistoryModalOpen(true);
                            }}
                          >
                            <Eye
                              size={18}
                              strokeWidth={1.5}
                              className="inline-block text-gray-600 opacity-80 hover:text-gray-900 cursor-pointer"
                            />
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr key={`${item.id}-expanded`}>
                            <td
                              colSpan={9}
                              className="p-0 border-b border-gray-100 bg-gray-50/90"
                            >
                              {resourcesLoading ? (
                                <div className="text-center py-6 text-gray-500 text-sm">
                                  Юкланмоқда...
                                </div>
                              ) : resources.length === 0 ? (
                                <div className="text-center py-6 text-gray-500 text-sm">
                                  Ресурслар топилмади
                                </div>
                              ) : (
                                <div className="px-4 py-4">
                                  <table className="w-full text-sm">
                                    <thead>
                                      <tr className="text-gray-500 text-xs font-normal">
                                        <th className="text-left py-2 pr-3">
                                          №
                                        </th>
                                        <th className="text-left py-2 pr-3">
                                          Код
                                        </th>
                                        <th className="text-left py-2 pr-3">
                                          Номи
                                        </th>
                                        <th className="text-left py-2 pr-3">
                                          Бирлик
                                        </th>
                                        <th className="text-right py-2 pr-3">
                                          Сўров миқдори
                                        </th>
                                        <th className="text-right py-2 pr-3">
                                          Бэрилган
                                        </th>
                                        <th className="text-right py-2 pr-3">
                                          Бирлик нарх
                                        </th>
                                        <th className="text-right py-2">
                                          Умумий нарх
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody>
                                      {resources.map((resource, idx) => (
                                        <tr
                                          key={resource.id}
                                          className="border-t border-gray-100"
                                        >
                                          <td className="py-2 pr-3 text-gray-900">
                                            {idx + 1}
                                          </td>
                                          <td className="py-2 pr-3 text-gray-900">
                                            {resource.code || "-"}
                                          </td>
                                          <td
                                            className="py-2 pr-3 text-gray-900"
                                            title={resource.name}
                                          >
                                            {resource.name.length > 15
                                              ? `${resource.name.slice(0, 15)}...`
                                              : resource.name}
                                          </td>
                                          <td className="py-2 pr-3 text-gray-900">
                                            {resource.unit}
                                          </td>
                                          <td className="py-2 pr-3 text-right text-gray-900 tabular-nums">
                                            {resource.requestAmount.toLocaleString(
                                              "en-US",
                                            )}
                                          </td>
                                          <td className="py-2 pr-3 text-right text-gray-900 tabular-nums">
                                            {resource.madeAmount.toLocaleString(
                                              "en-US",
                                            )}
                                          </td>
                                          <td className="py-2 pr-3 text-right text-gray-900 tabular-nums">
                                            {(
                                              resource.unitPrice || 0
                                            ).toLocaleString("en-US")}
                                          </td>
                                          <td className="py-2 text-right text-gray-900 tabular-nums">
                                            {(
                                              resource.totalPrice || 0
                                            ).toLocaleString("en-US")}
                                          </td>
                                        </tr>
                                      ))}
                                    </tbody>
                                  </table>
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })}
                </tbody>
              </table>
            )}
            <div ref={infiniteScrollRef} className="h-4 w-full" />
            {isFetchingMore && (
              <div className="flex justify-center items-center py-4">
                <Loader2 size={24} className="animate-spin text-[#635bff]" />
                <span className="ml-2 text-sm text-gray-500">
                  Юкланмоқда...
                </span>
              </div>
            )}
          </div>
        </div>
        {isAccountant && paymentHistoryLoaded && (
          <div className={activeTab === "paymentHistory" ? "block" : "hidden"}>
            <ContractorPaymentHistory counterpartyId={contractor.id} />
          </div>
        )}
      </div>

      <EditContractorModal
        open={editModalOpen}
        onOpenChange={setEditModalOpen}
        formData={formData}
        onFormDataChange={setFormData}
        onSave={handleSaveContractor}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={confirmDelete}
        title="Ишончингиз комилми?"
        description={
          contractor
            ? `"${contractor.name}" контрагентни ўчиришни хохлайсизми? Бу амални қайтариб бўлмайди.`
            : "Бу амални қайтариб бўлмайди."
        }
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />

      {/* Pul so'rash modal — joriy kontragent uchun */}
      <RequestMoneyModal
        open={requestMoneyModalOpen}
        onOpenChange={setRequestMoneyModalOpen}
        selectedIds={contractor ? [contractor.id] : []}
        onSuccess={() => {}}
      />

      {/* Pul taqsimlash / Pul berish modal — tanlangan requisition lar uchun */}
      <GiveMoneyModal
        open={giveMoneyModalOpen}
        onOpenChange={setGiveMoneyModalOpen}
        contractorId={contractor?.id ?? 0}
        contractorName={contractor?.name ?? ""}
        selectedRequisitionIds={selectedIds}
        onSuccess={() => {
          setSelectedIds([]);
          fetchData();
        }}
      />

      {/* To'lovlar tarixi modal — Eye icon bosilganda */}
      <PaymentHistoryModal
        open={paymentHistoryModalOpen}
        onOpenChange={setPaymentHistoryModalOpen}
        counterpartyId={contractor?.id ?? 0}
        requisitionId={paymentHistoryRequisitionId}
        requisitionLabel={paymentHistoryRequisitionLabel}
      />
    </div>
  );
};

export default ContractorDetailPage;
