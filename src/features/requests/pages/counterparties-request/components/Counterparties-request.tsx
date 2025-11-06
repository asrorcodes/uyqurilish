import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import { Button } from "@/components/ui/button";
import { ChevronDown, ChevronRight, Circle, Image } from "lucide-react";
import { useCounterpartiesRequest } from "../hooks/useCounterpartiesRequest";

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("uz-UZ").format(value) + " UZS";

const formatDate = (iso: string | null | undefined) => {
  if (!iso) return "-";
  const d = new Date(iso);
  if (isNaN(d.getTime())) return "-";
  const dd = String(d.getDate()).padStart(2, "0");
  const mm = String(d.getMonth() + 1).padStart(2, "0");
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
};

const STATUS_CONFIG: Record<
  "Tasdiqlandi" | "Rad etildi" | "Kutilmoqda",
  { color: string; bg: string; border: string }
> = {
  Tasdiqlandi: {
    color: "text-green-700",
    bg: "bg-green-50",
    border: "border-green-200",
  },
  "Rad etildi": {
    color: "text-red-700",
    bg: "bg-red-50",
    border: "border-red-200",
  },
  Kutilmoqda: {
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200",
  },
};

const CounterpartiesRequest = () => {
  const {
    sources,
    loading,
    error,
    expandedSources,
    setExpandedSources,
    expandedContractors,
    setExpandedContractors,
    requestAmounts,
    setRequestAmounts,
    requestingMoney,
    loadingDetails,
    handleRequestMoney,
    loadSourceDetails,
  } = useCounterpartiesRequest();

  const toggleSource = (id: number) => {
    const isCurrentlyOpen = !!expandedSources[id];
    setExpandedSources((prev) => ({ ...prev, [id]: !prev[id] }));
    
    // Agar dropdown ochilayotgan bo'lsa va hali ma'lumotlar yuklanmagan bo'lsa
    if (!isCurrentlyOpen) {
      loadSourceDetails(id);
    }
  };

  const toggleContractor = (id: number) =>
    setExpandedContractors((prev) => ({ ...prev, [id]: !prev[id] }));

  const sourceTotal = (s: typeof sources[0]) => {
    if (s.total && s.total.length > 0) {
      return s.total[0].amount || 0;
    }
    return s.contractors.reduce((sum, c) => sum + c.totalGiven, 0);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto mb-2"></div>
          <div className="text-gray-600 text-sm">Юкланмоқда...</div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center text-red-600 bg-red-50 border border-red-200 rounded-lg p-4 max-w-md">
          <div className="font-medium mb-1">Хатолик</div>
          <div className="text-sm">{error}</div>
        </div>
      </div>
    );
  }

  if (sources.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center text-gray-500 bg-gray-50 border border-gray-200 rounded-lg p-6 max-w-md">
          <div className="font-medium mb-1">Маълумот топилмади</div>
          <div className="text-sm">Ҳеч қандай сўров топилмади</div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden w-full">
      {/* Header */}
      <div className="grid grid-cols-12 bg-gradient-to-r from-green-500 to-green-600 text-white text-sm font-semibold w-full">
        <div className="col-span-1 px-4 py-4 border-r border-green-400 min-w-0">
          НОМЕР
        </div>
        <div className="col-span-2 px-4 py-4 border-r border-green-400 min-w-0">
          МАНБА
        </div>
        <div className="col-span-2 px-4 py-4 border-r border-green-400 min-w-0">
          СЎРАЛГАН САНА
        </div>
        <div className="col-span-2 px-4 py-4 border-r border-green-400 min-w-0">
          ЕТКАЗИБ БЕРИШ
        </div>
        <div className="col-span-2 px-4 py-4 border-r border-green-400 min-w-0">
          БЕРИЛГАН САНА
        </div>
        <div className="col-span-1 px-4 py-4 border-r border-green-400 min-w-0">
          СТАТУС
        </div>
        <div className="col-span-1 px-4 py-4 border-r border-green-400 min-w-0">
          ИЗОҲ
        </div>
        <div className="col-span-1 px-4 py-4 text-right min-w-0">ЖАМИ</div>
      </div>

      {/* Sources (Level 1) */}
      <div className="divide-y divide-gray-100 w-full">
        {sources.map((source) => {
          const isSourceOpen = !!expandedSources[source.id];
          const total = sourceTotal(source);
          const statusConfig = STATUS_CONFIG[source.status];

          return (
            <div
              key={source.id}
              className="bg-white hover:bg-gray-50 transition-colors w-full"
            >
              {/* Source Header (Level 1) */}
              <button
                className="grid grid-cols-12 w-full text-left items-center p-4 hover:bg-green-50/50 transition-colors border-b border-gray-100"
                onClick={() => toggleSource(source.id)}
              >
                <div className="col-span-1 text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0 font-medium">
                  {source.id}
                </div>

                <div className="col-span-2 flex items-center gap-3 border-r border-gray-200 pr-4 min-w-0">
                  <div className="text-green-500 flex items-center flex-shrink-0">
                    {isSourceOpen ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </div>
                  <Circle className="h-2 w-2 text-green-500 fill-current flex-shrink-0" />
                  <span
                    className="font-medium text-gray-900 truncate min-w-0"
                    title={source.sourceName}
                  >
                    {source.sourceName}
                  </span>
                </div>

                <div className="col-span-2 text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0">
                  {formatDate(source.requestedDate)}
                </div>
                <div className="col-span-2 text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0">
                  {formatDate(source.deliveryDate)}
                </div>
                <div className="col-span-2 text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0">
                  {formatDate(source.givenDate || null)}
                </div>

                <div className="col-span-1 border-r border-gray-200 px-4 min-w-0">
                  <span
                    className={`inline-block px-2.5 py-1 text-xs font-medium rounded ${statusConfig.bg} ${statusConfig.color} ${statusConfig.border}`}
                  >
                    {source.status}
                  </span>
                </div>

                <div
                  className="col-span-1 text-xs text-gray-600 border-r border-gray-200 px-4 truncate min-w-0"
                  title={source.note || ""}
                >
                  {source.note || "-"}
                </div>

                <div className="col-span-1 text-right font-semibold text-gray-900 px-4 truncate min-w-0">
                  {formatCurrency(total)}
                </div>
              </button>

              {/* Contractors (Level 2) */}
              {isSourceOpen && (
                <div className="bg-gray-50">
                  {loadingDetails[source.id] ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto mb-2"></div>
                        <div className="text-gray-600 text-sm">Юкланмоқда...</div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {source.contractors.map((contractor) => {
                    const isContractorOpen = !!expandedContractors[contractor.id];
                    const contractorKey = `${source.id}-${contractor.id}`;
                    // Qoldiq - finance -> rest (yoki hisoblab topamiz)
                    const defaultAmount = contractor.restAmount ?? (contractor.totalAmount - contractor.totalGiven);
                    const currentAmount = requestAmounts[contractorKey] ?? defaultAmount;

                    return (
                      <div
                        key={contractor.id}
                        className="border-t border-gray-200"
                      >
                        {/* Contractor Header (Level 2) */}
                        <button
                          className="grid grid-cols-12 w-full text-left items-center p-3 hover:bg-green-50/30 transition-colors border-b border-gray-100 bg-white"
                          onClick={() => toggleContractor(contractor.id)}
                        >
                          <div className="col-span-2 flex items-center gap-3 border-r border-gray-200 pr-4 min-w-0">
                            <div className="text-green-600 flex items-center flex-shrink-0 ml-6">
                              {isContractorOpen ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </div>
                            <span
                              className="font-medium text-gray-800 truncate min-w-0 text-sm"
                              title={contractor.contractorName}
                            >
                              {contractor.contractorName}
                            </span>
                          </div>

                          <div className="col-span-2 text-xs text-gray-600 border-r border-gray-200 px-4 truncate min-w-0">
                            Umumiy summa:{" "}
                            {formatCurrency(contractor.totalAmount)}
                          </div>
                          <div className="col-span-2 text-xs border-r border-gray-200 px-4 truncate min-w-0">
                            <span className="bg-red-50 text-red-700 px-2 py-0.5 rounded text-xs font-medium">
                              Qoldiq:{" "}
                              {formatCurrency(defaultAmount)}
                            </span>
                          </div>
                          <div className="col-span-2 text-xs border-r border-gray-200 px-4 truncate min-w-0">
                            <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs font-medium">
                              So'ralgan summa: {formatCurrency(contractor.requestAmount || 0)}
                            </span>
                          </div>
                          <div className="col-span-2 text-xs border-r border-gray-200 px-4 truncate min-w-0">
                            <span className="bg-green-50 text-green-700 px-2 py-0.5 rounded text-xs font-medium">
                              Berilgan summa: {formatCurrency(contractor.totalGiven || 0)}
                            </span>
                          </div>
                          <div className="col-span-1 border-r border-gray-200 px-4 min-w-0">
                            {(() => {
                              // Debug: statusni console'ga chiqaramiz
                              console.log("Rendering status for contractor:", contractor.contractorName, "status:", contractor.status);
                              
                              // Status mavjud bo'lsa va null/undefined bo'lmasa
                              if (contractor.status !== null && contractor.status !== undefined && contractor.status !== "") {
                                const statusUpper = String(contractor.status).toUpperCase();
                                const isAccepted = statusUpper === "ACCEPTED" || statusUpper === "APPROVED";
                                const isRejected = statusUpper === "REJECTED";
                                
                                return (
                                  <span
                                    className={`inline-block px-2 py-1 text-xs font-medium rounded ${
                                      isAccepted
                                        ? "bg-green-50 text-green-700 border border-green-200"
                                        : isRejected
                                        ? "bg-red-50 text-red-700 border border-red-200"
                                        : "bg-amber-50 text-amber-700 border border-amber-200"
                                    }`}
                                  >
                                    {isAccepted
                                      ? "Tasdiqlandi"
                                      : isRejected
                                      ? "Rad etildi"
                                      : "Kutilmoqda"}
                                  </span>
                                );
                              }
                              // Status null, undefined yoki bo'sh bo'lsa
                              return (
                                <span className="inline-block px-2 py-1 text-xs font-medium rounded bg-amber-50 text-amber-700 border border-amber-200">
                                  Kutilmoqda
                                </span>
                              );
                            })()}
                          </div>
                          <div
                            className="col-span-1 text-right font-semibold text-gray-900 px-4 min-w-0"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="flex items-center gap-2 justify-end">
                              <FormattedNumberInput
                                value={currentAmount}
                                onChange={(value) => {
                                  setRequestAmounts((prev) => ({
                                    ...prev,
                                    [contractorKey]: value,
                                  }));
                                }}
                                className="h-8 text-xs border-gray-300 focus:border-green-500 focus:ring-green-500 w-24"
                                allowDecimals={true}
                                emptyWhenZero={false}
                              />
                              <Button
                                className="h-8 text-xs px-3 bg-green-500 hover:bg-green-600 text-white border-0"
                                size="sm"
                                disabled={
                                  requestingMoney[contractorKey] ||
                                  source.requisitionStatus?.toUpperCase() !== "ACCEPTED"
                                }
                                onClick={() =>
                                  handleRequestMoney(source.id, contractor.id, contractorKey, contractor, currentAmount)
                                }
                              >
                                {requestingMoney[contractorKey] ? "..." : "Pul so'rash"}
                              </Button>
                            </div>
                          </div>
                        </button>

                        {/* Materials (Level 3) */}
                        {isContractorOpen && (
                          <div className="p-4 bg-gray-50">
                            <div className="flex items-center bg-white border border-gray-300 rounded-lg px-3 py-3 mb-2 font-medium text-xs text-gray-500 w-full">
                              <div className="flex-[0.5] px-2 border-r border-gray-200 text-center">
                                РАСМ
                              </div>
                              <div className="flex-[1] px-2 border-r border-gray-200">
                                КОДИ
                              </div>
                              <div className="flex-[2] px-2 border-r border-gray-200">
                                НОМИ
                              </div>
                              <div className="flex-[0.5] px-2 border-r border-gray-200 text-center">
                                БИРЛИК
                              </div>
                              <div className="flex-[0.8] px-2 border-r border-gray-200 text-right">
                                СЎРАЛДИ
                              </div>
                              <div className="flex-[0.8] px-2 border-r border-gray-200 text-right">
                                БЕРИЛДИ
                              </div>
                              <div className="flex-[1] px-2 border-r border-gray-200 text-right">
                                НАРХ
                              </div>
                              <div className="flex-[1] px-2 border-r border-gray-200 text-right">
                                ЖАМИ
                              </div>
                              <div className="flex-[1] px-2">ИЗОҲ</div>
                            </div>

                            {contractor.materials.length === 0 ? (
                              <div className="text-center py-6 text-gray-500 text-sm bg-white rounded-lg border border-gray-200">
                                Материаллар топилмади
                              </div>
                            ) : (
                              <div className="space-y-2">
                                {contractor.materials.map((material) => {
                                  const materialTotal =
                                    material.price * material.givenQty;

                                  return (
                                    <div
                                      key={material.id}
                                      className="flex items-center bg-white border border-gray-200 rounded-lg px-3 py-3 hover:border-green-300 transition-colors"
                                    >
                                      <div className="flex-[0.5] px-2 border-r border-gray-200 flex justify-center">
                                        <div className="w-10 h-10 rounded bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center overflow-hidden">
                                          {material.imageUrl ? (
                                            <img
                                              src={material.imageUrl}
                                              alt={material.name}
                                              className="w-full h-full object-cover"
                                            />
                                          ) : (
                                            <Image className="h-5 w-5 text-gray-400" />
                                          )}
                                        </div>
                                      </div>

                                      <div className="flex-[1] px-2 border-r border-gray-200 font-mono text-sm text-gray-600 truncate">
                                        {material.code}
                                      </div>

                                      <div
                                        className="flex-[2] px-2 border-r border-gray-200 font-medium text-gray-900 truncate"
                                        title={material.name}
                                      >
                                        {material.name}
                                      </div>

                                      <div className="flex-[0.5] px-2 border-r border-gray-200 text-gray-700 uppercase text-xs text-center truncate">
                                        {material.unit}
                                      </div>

                                      <div className="flex-[0.8] px-2 border-r border-gray-200 text-right tabular-nums text-gray-900 truncate">
                                        {material.requestedQty}
                                      </div>

                                      <div className="flex-[0.8] px-2 border-r border-gray-200 text-right tabular-nums text-gray-900 truncate">
                                        {material.givenQty}
                                      </div>

                                      <div className="flex-[1] px-2 border-r border-gray-200 text-right tabular-nums text-gray-900 truncate">
                                        {material.price}
                                      </div>

                                      <div className="flex-[1] px-2 border-r border-gray-200 text-right tabular-nums font-semibold text-gray-900 truncate">
                                        {formatCurrency(materialTotal)}
                                      </div>

                                      <div
                                        className="flex-[1] px-2 text-xs text-gray-600 truncate"
                                        title={material.note || "-"}
                                      >
                                        {material.note || "-"}
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                      })}
                    </>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default CounterpartiesRequest;
