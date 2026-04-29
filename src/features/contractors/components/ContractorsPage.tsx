import { Loader2, Plus, Search, Eye } from "lucide-react";
import { useState, useMemo, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { useContractorsInfinite } from "../hooks/useContractors";
import { useAppToast } from "@/components/common/toast";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { RequestMoneyModal } from "./RequestMoneyModal";
import { CreateContractorModal } from "./CreateContractorModal";
import { PaymentHistoryModal } from "./PaymentHistoryModal";

const ContractorsPage = () => {
  const toast = useAppToast();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const isWarehouseman = user?.roles?.includes("WAREHOUSEMAN");
  const isAccountant = user?.roles?.includes("ACCOUNTANT");
  const isAdmin = user?.roles?.includes("ADMIN");
  const isSupplier = user?.roles?.includes("SUPPLIER");

  const [size] = useState(20);

  const {
    contractors,
    loading,
    loadingMore,
    hasMore,
    loadMore,
    error,
    createContractor,
    metadata,
  } = useContractorsInfinite({ size }, { enabled: !isWarehouseman });

  const observerTarget = useRef<HTMLTableRowElement>(null);

  useEffect(() => {
    if (!hasMore || loading || loadingMore || contractors.length === 0) return;
    const el = observerTarget.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { threshold: 0.1 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, contractors.length, loadMore]);

  const other = metadata?.other ?? {};
  const totalAmount = other.totalMade != null ? Number(other.totalMade) : 0;
  const totalMade = other.pending != null ? Number(other.pending) : 0;
  const balance = other.balance != null ? Number(other.balance) : 0;
  const loan = other.loan != null ? Number(other.loan) : 0;

  // Format phone number for display: +998XXXXXXXXX -> +998 (XX) XXX-XX-XX
  const formatPhoneDisplay = (phone: string): string => {
    if (!phone) return "";
    const digits = phone.replace(/\D/g, "");
    if (digits.length < 4) return phone;

    let digitsAfter998 = digits;
    if (digits.startsWith("998")) {
      digitsAfter998 = digits.slice(3);
    }

    if (digitsAfter998.length === 0) return "+998 ";

    let formatted = "+998 ";

    if (digitsAfter998.length > 0) {
      formatted += "(" + digitsAfter998.slice(0, 2);
    }
    if (digitsAfter998.length >= 2) {
      formatted += ") ";
    }
    if (digitsAfter998.length > 2) {
      formatted += digitsAfter998.slice(2, 5);
    }
    if (digitsAfter998.length >= 5) {
      formatted += "-";
    }
    if (digitsAfter998.length > 5) {
      formatted += digitsAfter998.slice(5, 7);
    }
    if (digitsAfter998.length >= 7) {
      formatted += "-";
    }
    if (digitsAfter998.length > 7) {
      formatted += digitsAfter998.slice(7, 9);
    }

    return formatted;
  };

  const [searchText, setSearchText] = useState("");
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [formData, setFormData] = useState({
    name: "",
    responsiblePerson: "",
    phone: "",
    moneyTypeId: null as number | null,
  });
  const [requestMoneyModalOpen, setRequestMoneyModalOpen] = useState(false);
  const [paymentHistoryModalOpen, setPaymentHistoryModalOpen] = useState(false);
  const [paymentHistoryContractorId, setPaymentHistoryContractorId] = useState<
    number | null
  >(null);
  const [paymentHistoryLabel, setPaymentHistoryLabel] = useState<string>("");

  const handleCreateContractor = () => {
    setCreateModalOpen(true);
  };

  const handleSaveContractor = async () => {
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
    const result = await createContractor(data);
    if (result.success) {
      toast.success("Муваффақиятли", "Контрагент қўшилди");
      setCreateModalOpen(false);
      setFormData({
        name: "",
        responsiblePerson: "",
        phone: "",
        moneyTypeId: null,
      });
    } else {
      toast.error("Хатолик", result.error || "Контрагент қўшишда хатолик");
    }
  };

  const filteredContractors = useMemo(() => {
    if (!searchText.trim()) return contractors;
    const q = searchText.toLowerCase().trim();
    return contractors.filter(
      (c) =>
        c.name?.toLowerCase().includes(q) ||
        (c.contact ?? c.contact)?.toLowerCase().includes(q) ||
        c.phone?.includes(searchText),
    );
  }, [contractors, searchText]);

  const hasSelection = selectedIds.length > 0;
  const selectedMoneyType = useMemo(() => {
    if (!hasSelection) return undefined;
    const firstSelected = contractors.find((c) => c.id === selectedIds[0]);
    return firstSelected?.moneyType;
  }, [selectedIds, contractors, hasSelection]);

  const toggleSelect = (id: number) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  };

  // Устунлар: N#, Checkbox, Номи, Тўлов тури, Сўровлар, Контакт, Телефон, Жами, Берилган, Баланс, Қарз
  const tableColumns = useMemo(
    () => [
      { id: "name", label: "Номи", width: 180 },
      { id: "moneyType", label: "Тўлов тури", width: 100 },
      { id: "requestCount", label: "Сўровлар", width: 90 },
      { id: "contact", label: "Контакт", width: 140 },
      { id: "phone", label: "Телефон", width: 140 },
      { id: "total", label: "Жами (UZS)", width: 120 },
      { id: "made", label: "Берилган", width: 120 },
      ...(!isAccountant
        ? [{ id: "balance", label: "Баланс", width: 120 }]
        : []),
      { id: "loan", label: "Қарз", width: 120 },
      ...(isAccountant ? [{ id: "eye", label: "", width: 48 }] : []),
    ],
    [isAccountant],
  );

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    },
  );

  return (
    <div className="w-full flex flex-col">
      {/* Header */}
      <div
        ref={filtersRef}
        className="bg-white border-b shadow-sm py-4 px-6 flex-shrink-0"
      >
        {/* Search and Filter */}
        <div className="flex justify-between gap-3 flex-wrap items-center">
          <div className="relative flex-1 min-w-[200px] max-w-md">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={18}
            />
            <Input
              placeholder="Қидириш..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-10 h-10"
            />
          </div>

          <div className="flex items-center gap-6">
            {(isAdmin || isSupplier || selectedIds.length > 0) && (
              <Button
                variant="default"
                disabled={selectedIds.length === 0}
                className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-10 px-4 flex-shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
                onClick={() => setRequestMoneyModalOpen(true)}
              >
                Пул сўраш
                <span className="ml-1 rounded-full bg-white/20 px-2 py-0.5 text-xs font-medium">
                  {selectedIds.length}
                </span>
              </Button>
            )}
            <div className="text-center">
              <div className="text-xs text-gray-500">Жами тўланган</div>
              <div className="font-medium text-gray-900">
                {totalAmount.toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
            <div className="text-center">
              <div className="text-xs text-gray-500">Кутилмоқда</div>
              <div className="font-medium text-amber-600">
                {totalMade.toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
            {!isAccountant && (
              <div className="text-center">
                <div className="text-xs text-gray-500">Баланс</div>
                <div className="font-medium text-emerald-600">
                  {balance.toLocaleString("en-US", {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 0,
                  })}
                </div>
              </div>
            )}
            <div className="text-center">
              <div className="text-xs text-gray-500">Қарз</div>
              <div className="font-medium text-red-600">
                {loan.toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })}
              </div>
            </div>
            <Button
              onClick={handleCreateContractor}
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-10 px-4 flex-shrink-0"
            >
              <Plus size={18} />
              Контрагент қўшиш
            </Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div
        className="flex-1 overflow-y-auto bg-gray-50 flex-shrink-0"
        style={{ maxHeight: tableHeight }}
      >
        <div className="bg-white border rounded-lg">
          <table
            className="w-full"
            style={{ tableLayout: "fixed", minWidth: "100%" }}
          >
            <colgroup>
              <col style={{ width: "64px" }} />
              {tableColumns.map((col) => (
                <col key={col.id} style={{ width: `${col.width || 150}px` }} />
              ))}
            </colgroup>
            <thead className="sticky top-0 z-10 bg-gray-50">
              <tr className="border-b">
                <th className="py-4 px-2 text-center font-semibold text-sm text-gray-700 w-16">
                  <div className="flex items-center justify-center gap-2">
                    <span>N#</span>
                    {!isAccountant && (
                      <>
                        <Checkbox
                          checked={
                            filteredContractors.length > 0 &&
                            hasSelection &&
                            filteredContractors
                              .filter(
                                (c) =>
                                  c.moneyType ===
                                  (hasSelection
                                    ? selectedMoneyType
                                    : filteredContractors[0]?.moneyType),
                              )
                              .every((c) => selectedIds.includes(c.id))
                          }
                          onCheckedChange={(checked) => {
                            if (checked) {
                              const targetType = hasSelection
                                ? selectedMoneyType
                                : filteredContractors[0]?.moneyType;
                              const validIds = filteredContractors
                                .filter((c) => c.moneyType === targetType)
                                .map((c) => c.id);
                              setSelectedIds(
                                Array.from(
                                  new Set([...selectedIds, ...validIds]),
                                ),
                              );
                            } else {
                              setSelectedIds([]);
                            }
                          }}
                          disabled={filteredContractors.length === 0}
                          aria-label="Барчасини танлаш"
                          className="h-4 w-4 border-2 border-gray-400 data-[state=checked]:bg-[#635bff] data-[state=checked]:border-[#635bff] text-white disabled:opacity-40"
                        />
                        <div className="w-8 h-8" />
                      </>
                    )}
                  </div>
                </th>
                {tableColumns.map((col) => (
                  <th
                    key={col.id}
                    className="text-left py-4 px-4 font-semibold text-sm text-gray-700"
                  >
                    <span className="truncate block">{col.label}</span>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={tableColumns.length + 1}
                    className="py-8 text-center text-gray-500"
                  >
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
                      Юкланмоқда...
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={tableColumns.length + 1}
                    className="py-8 text-center text-red-500"
                  >
                    {error}
                  </td>
                </tr>
              ) : filteredContractors.length === 0 ? (
                <tr>
                  <td
                    colSpan={tableColumns.length + 1}
                    className="py-8 text-center text-gray-500"
                  >
                    Контрагентлар топилмади
                  </td>
                </tr>
              ) : (
                filteredContractors.map((contractor, index) => (
                  <tr
                    key={contractor.id}
                    className={`border-b ${!isAccountant ? "hover:bg-gray-50 cursor-pointer" : ""}`}
                    onClick={() => {
                      navigate(`/contractors/${contractor.id}`, {
                        state: { contractor },
                      });
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        if (!isAccountant) {
                          navigate(`/contractors/${contractor.id}`, {
                            state: { contractor },
                          });
                        }
                      }
                    }}
                  >
                    <td className="py-2" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center justify-center gap-2">
                        <span className="text-gray-600 text-sm tabular-nums">
                          {index + 1}
                        </span>
                        {!isAccountant && (
                          <>
                            <Checkbox
                              checked={selectedIds.includes(contractor.id)}
                              onCheckedChange={() =>
                                toggleSelect(contractor.id)
                              }
                              disabled={
                                hasSelection &&
                                contractor.moneyType !== selectedMoneyType &&
                                !selectedIds.includes(contractor.id)
                              }
                              aria-label={`${contractor.name} ни танлаш`}
                              className="h-4 w-4 border-2 border-gray-400 data-[state=checked]:bg-[#635bff] data-[state=checked]:border-[#635bff] text-white disabled:opacity-40 outline-none"
                            />
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/contractors/${contractor.id}`, {
                                  state: { contractor },
                                });
                              }}
                              className="flex items-center justify-center w-8 h-8 rounded text-blue-500 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                              aria-label={`${contractor.name} деталлари`}
                            ></button>
                          </>
                        )}
                      </div>
                    </td>
                    <td className="py-2 px-4">
                      <div className="flex items-center gap-2">
                        <span className="font-medium truncate">
                          {contractor.name}
                        </span>
                      </div>
                    </td>
                    <td className="py-2 px-4 text-gray-600">
                      {contractor.moneyType ?? "—"}
                    </td>
                    <td className="py-2 px-4 text-gray-600">
                      {contractor.requestCount ?? 0}
                    </td>
                    <td className="py-2 px-4 text-gray-600 truncate">
                      {contractor.contact ??
                        contractor.responsiblePerson ??
                        "-"}
                    </td>
                    <td className="py-2 px-4 text-gray-600 truncate">
                      {formatPhoneDisplay(contractor.phone).replace(
                        "+998 ",
                        "",
                      )}
                    </td>
                    <td className="py-2 px-4 tabular-nums">
                      {(contractor.total ?? 0).toLocaleString("en-US", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </td>
                    <td className="py-2 px-4 tabular-nums">
                      {(contractor.made ?? 0).toLocaleString("en-US", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </td>
                    {!isAccountant && (
                      <td className="py-2 px-4 tabular-nums">
                        {(contractor.balance ?? 0).toLocaleString("en-US", {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 0,
                        })}
                      </td>
                    )}
                    <td className="py-2 px-4 tabular-nums">
                      {(contractor.loan ?? 0).toLocaleString("en-US", {
                        minimumFractionDigits: 0,
                        maximumFractionDigits: 0,
                      })}
                    </td>
                    {isAccountant && (
                      <td
                        className="py-2 px-2 text-center align-middle"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPaymentHistoryContractorId(contractor.id);
                          setPaymentHistoryLabel(
                            contractor.name ?? `#${contractor.id}`,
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
                    )}
                  </tr>
                ))
              )}
              {hasMore && !loadingMore && filteredContractors.length > 0 && (
                <tr ref={observerTarget} className="h-4 border-0">
                  <td colSpan={tableColumns.length + 1}></td>
                </tr>
              )}
              {loadingMore && (
                <tr>
                  <td
                    colSpan={tableColumns.length + 1}
                    className="py-8 text-center text-gray-500"
                  >
                    <div className="flex items-center justify-center">
                      <Loader2 className="animate-spin h-6 w-6 text-[#635bff] mr-3" />
                      Юкланмоқда...
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <CreateContractorModal
        open={createModalOpen}
        onOpenChange={setCreateModalOpen}
        formData={formData}
        onFormDataChange={setFormData}
        onSave={handleSaveContractor}
      />

      <RequestMoneyModal
        open={requestMoneyModalOpen}
        onOpenChange={setRequestMoneyModalOpen}
        selectedIds={selectedIds}
        onSuccess={() => setSelectedIds([])}
      />

      <PaymentHistoryModal
        open={paymentHistoryModalOpen}
        onOpenChange={setPaymentHistoryModalOpen}
        counterpartyId={paymentHistoryContractorId ?? 0}
        requisitionId={null}
        requisitionLabel={paymentHistoryLabel}
      />
    </div>
  );
};

export default ContractorsPage;
