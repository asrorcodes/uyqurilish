import { EditableCombobox } from "@/components/common/EditableCombobox";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import { Button } from "@/components/ui/button";
import { permissions } from "@/shared/common/permissionApi";
import { useEffect, useState } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronDown, ChevronRight, Circle, Image, Save } from "lucide-react";
import { useInventarRequest } from "../hooks/useInventarRequest";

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

const STATUS_CONFIG: Record<"Tasdiqlandi" | "Rad etildi" | "Kutilmoqda", { color: string; bg: string; border: string }> = {
  Tasdiqlandi: {
    color: "text-green-700",
    bg: "bg-green-50",
    border: "border-green-200"
  },
  "Rad etildi": {
    color: "text-red-700",
    bg: "bg-red-50",
    border: "border-red-200"
  },
  Kutilmoqda: {
    color: "text-amber-700",
    bg: "bg-amber-50",
    border: "border-amber-200"
  },
};

const InventarRequest = () => {
  const {
    groups,
    loading,
    error,
    expanded,
    setExpanded,
    counterparties,
    savingItems,
    savingStatus,
    loadingDetails,
    handleSaveItem,
    handleStatusUpdate,
    updateItemField,
    loadGroupDetails,
  } = useInventarRequest();

  // Permission-based editing (paymoneytocounterparties)
  const [canConfirmStatus, setCanConfirmStatus] = useState<boolean>(false);
  const [canUpdateItems, setCanUpdateItems] = useState<boolean>(false);
  
  // Track which items have been touched/edited
  const [touchedItems, setTouchedItems] = useState<Record<number, boolean>>({});
  
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const res = await permissions();
        const list = res?.data || [];
        const item = list.find((p: any) => p?.name === "paymoneytocounterparties");
        const isConfirm = Boolean(item?.permission?.isConfirm);
        const isUpdate = Boolean(item?.permission?.isUpdate);
        setCanConfirmStatus(isConfirm);
        setCanUpdateItems(isUpdate);
      } catch (e) {
        setCanConfirmStatus(false);
        setCanUpdateItems(false);
      }
    };
    loadPermissions();
  }, []);

  const toggle = (id: number) => {
    const isCurrentlyOpen = !!expanded[id];
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));
    
    // Agar dropdown ochilayotgan bo'lsa va hali ma'lumotlar yuklanmagan bo'lsa
    if (!isCurrentlyOpen) {
      loadGroupDetails(id);
    }
  };

  const groupTotal = (g: typeof groups[0]) => {
    if (g.total && g.total.length > 0) {
      return g.total[0].amount || 0;
    }
    return g.items.reduce((sum, it) => sum + it.price * (it.givenQty || 0), 0);
  };

  // Mark item as touched when any field is edited
  const markItemTouched = (itemId: number) => {
    setTouchedItems((prev) => ({ ...prev, [itemId]: true }));
  };
  
  // Validate: givenQty, price va contractor majburiy
  const isItemValid = (item: typeof groups[0]["items"][0]) => {
    // givenQty avtomatik ravishda requestedQty dan olinishi mumkin
    const effectiveGivenQty = item.givenQty || item.requestedQty;
    const hasGivenQty = effectiveGivenQty && effectiveGivenQty > 0;
    const hasPrice = item.price && item.price > 0;
    const hasContractor = item.contractor && item.contractor.trim() !== "";
    return hasGivenQty && hasPrice && hasContractor;
  };
  
  // Check if item can be saved (touched AND valid)
  // Agar item valid bo'lsa va hech bo'lmaganda bitta maydon (price yoki contractor) o'zgartirilgan bo'lsa, button aktiv bo'ladi
  // givenQty avtomatik ravishda requestedQty dan olingan bo'lsa ham, bu valid deb hisoblanadi
  const canSaveItem = (item: typeof groups[0]["items"][0]) => {
    return touchedItems[item.id] && isItemValid(item);
  };

  // Wrapper function to handle save and clear touched state on success
  const handleSaveItemWrapper = async (groupId: number, item: typeof groups[0]["items"][0]) => {
    const success = await handleSaveItem(groupId, item);
    if (success) {
      // Saqlash muvaffaqiyatli bo'lgandan keyin touchedItems dan olib tashlash
      setTouchedItems((prev) => {
        const newState = { ...prev };
        delete newState[item.id];
        return newState;
      });
      // Ma'lumotlarni yangilash - faqat o'sha group uchun (force reload)
      await loadGroupDetails(groupId, true);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-2"></div>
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

  if (groups.length === 0) {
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
      <div className="grid grid-cols-12 bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-semibold w-full">
        <div className="col-span-1 px-4 py-4 border-r border-orange-400 min-w-0">НОМЕР</div>
        <div className="col-span-2 px-4 py-4 border-r border-orange-400 min-w-0">МАНБА</div>
        <div className="col-span-2 px-4 py-4 border-r border-orange-400 min-w-0">СЎРАЛГАН САНА</div>
        <div className="col-span-2 px-4 py-4 border-r border-orange-400 min-w-0">ЕТКАЗИБ БЕРИШ</div>
        <div className="col-span-2 px-4 py-4 border-r border-orange-400 min-w-0">БЕРИЛГАН САНА</div>
        <div className="col-span-1 px-4 py-4 border-r border-orange-400 min-w-0">СТАТУС</div>
        <div className="col-span-1 px-4 py-4 border-r border-orange-400 min-w-0">ИЗОҲ</div>
        <div className="col-span-1 px-4 py-4 text-right min-w-0">ЖАМИ</div>
      </div>

      {/* Groups */}
      <div className="divide-y divide-gray-100 w-full">
        {groups.map((g) => {
          const isOpen = !!expanded[g.id];
          const total = groupTotal(g);
          const statusConfig = STATUS_CONFIG[g.status];
          

          return (
            <div key={g.id} className="bg-white hover:bg-gray-50 transition-colors w-full">
              {/* Group Header */}
              <button
                className="grid grid-cols-12 w-full text-left items-center p-4 hover:bg-orange-50/50 transition-colors border-b border-gray-100"
                onClick={() => toggle(g.id)}
              >
                <div className="col-span-1 text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0 font-medium">
                  {g.id}
                </div>
                
                <div className="col-span-2 flex items-center gap-3 border-r border-gray-200 pr-4 min-w-0">
                  <div className="text-orange-500 flex items-center flex-shrink-0">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4" />
                    ) : (
                      <ChevronRight className="h-4 w-4" />
                    )}
                  </div>
                  <Circle className="h-2 w-2 text-orange-500 fill-current flex-shrink-0" />
                  <span className="font-medium text-gray-900 truncate min-w-0" title={g.sourceName}>
                    {g.sourceName}
                  </span>
                </div>
                
                <div className="col-span-2 text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0">
                  {formatDate(g.requestedDate)}
                </div>
                <div className="col-span-2 text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0">
                  {formatDate(g.deliveryDate)}
                </div>
                <div className="col-span-2 text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0">
                  {formatDate(g.givenDate || null)}
                </div>
                
                <div className="col-span-1 border-r border-gray-200 px-4 min-w-0" onClick={(e) => e.stopPropagation()}>
                  {(() => {
                    const requisitionStatusUpper = (g.requisitionStatus || "").toUpperCase();
                    const statusEditable = canConfirmStatus && requisitionStatusUpper !== "ACCEPTED" && requisitionStatusUpper !== "REJECTED";
                    if (statusEditable) {
                      return (
                    <Select
                      value={g.status}
                      onValueChange={(val) => handleStatusUpdate(g.id, val as typeof g.status)}
                      disabled={savingStatus[g.id]}
                    >
                      <SelectTrigger className={`h-7 px-2.5 text-xs font-medium ${statusConfig.bg} ${statusConfig.color} ${statusConfig.border} border-0`}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Tasdiqlandi">Tasdiqlandi</SelectItem>
                        <SelectItem value="Rad etildi">Rad etildi</SelectItem>
                        <SelectItem value="Kutilmoqda">Kutilmoqda</SelectItem>
                      </SelectContent>
                    </Select>
                      );
                    }
                    return (
                      <span
                        className={`inline-block px-2.5 py-1 text-xs font-medium rounded ${statusConfig.bg} ${statusConfig.color} ${statusConfig.border}`}
                      >
                        {g.status}
                      </span>
                    );
                  })()}
                </div>
                
                <div className="col-span-1 text-xs text-gray-600 border-r border-gray-200 px-4 truncate min-w-0" title={g.note || ""}>
                  {g.note || "-"}
                </div>
                
                <div className="col-span-1 text-right font-semibold text-gray-900 px-4 truncate min-w-0">
                  {formatCurrency(total)}
                </div>
              </button>

              {/* Expanded Content */}
              {isOpen && (
                <div className="p-4 bg-gray-50 w-full">
                  {loadingDetails[g.id] ? (
                    <div className="flex items-center justify-center py-8">
                      <div className="text-center">
                        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-2"></div>
                        <div className="text-gray-600 text-sm">Юкланмоқда...</div>
                      </div>
                    </div>
                  ) : (
                    <>
                      {/* Items Table Header */}
                      <div className="flex items-center bg-white border border-gray-300 rounded-lg px-3 py-3 mb-2 font-medium text-xs text-gray-500 w-full">
                    <div className="flex-[0.5] px-2 border-r border-gray-200 text-center">РАСМ</div>
                    <div className="flex-[1] px-2 border-r border-gray-200">КОДИ</div>
                    <div className="flex-[2] px-2 border-r border-gray-200">НОМИ</div>
                    <div className="flex-[0.5] px-2 border-r border-gray-200 text-center">БИРЛИК</div>
                    <div className="flex-[0.8] px-2 border-r border-gray-200 text-right">СЎРАЛДИ</div>
                    <div className="flex-[0.8] px-2 border-r border-gray-200 text-right">БЕРИЛДИ</div>
                    <div className="flex-[1] px-2 border-r border-gray-200 text-right">НАРХ</div>
                    <div className="flex-[1] px-2 border-r border-gray-200 text-right">ЖАМИ</div>
                    <div className="flex-[1.5] px-2 border-r border-gray-200">КОНТРАГЕНТ</div>
                    <div className="flex-[1] px-2 border-r border-gray-200">ИЗОҲ</div>
                    <div className="flex-[0.8] px-2 text-center">АМАЛ</div>
                  </div>

                  {g.items.length === 0 ? (
                    <div className="text-center py-6 text-gray-500 text-sm bg-white rounded-lg border border-gray-200 w-full">
                      Материаллар топилмади
                    </div>
                  ) : (
                    <div className="space-y-2 w-full">
                      {g.items.map((it) => {
                        const totalRow = it.price * (it.givenQty || 0);
                        const groupCounterparties = counterparties[g.id] || [];
                        const contractorOptions = groupCounterparties.map((cp) => ({
                          label: cp.name,
                          value: cp.id > 0 ? String(cp.id) : cp.name,
                        }));
                        const selectedContractorValue = it.contractorId && it.contractorId > 0
                          ? String(it.contractorId)
                          : (it.contractor || "");
                        
                        // Permission + Status: items faqat isUpdate true va status PENDING bo'lsa editable
                        const requisitionStatusUpper = g.requisitionStatus?.toUpperCase() || "";
                        const isItemsEditable = canUpdateItems && (
                          requisitionStatusUpper === "PENDING" ||
                          (requisitionStatusUpper === "" && g.status === "Kutilmoqda")
                        );

                        return (
                          <div key={it.id} className="flex items-center bg-white border border-gray-200 rounded-lg px-3 py-3 hover:border-orange-300 transition-colors w-full">
                            {/* Image */}
                            <div className="flex-[0.5] px-2 border-r border-gray-200 flex justify-center">
                              <div className="w-10 h-10 rounded bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                                {it.imageUrl ? (
                                  <img 
                                    src={it.imageUrl} 
                                    alt={it.name} 
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <Image className="h-5 w-5 text-gray-400" />
                                )}
                              </div>
                            </div>

                            {/* Code */}
                            <div className="flex-[1] px-2 border-r border-gray-200 font-mono text-sm text-gray-600 truncate min-w-0">
                              {it.code}
                            </div>
                            
                            {/* Name */}
                            <div className="flex-[2] px-2 border-r border-gray-200 font-medium text-gray-900 truncate min-w-0" title={it.name}>
                              {it.name}
                            </div>
                            
                            {/* Unit */}
                            <div className="flex-[0.5] px-2 border-r border-gray-200 text-gray-700 uppercase text-xs text-center truncate min-w-0">
                              {it.unit}
                            </div>
                            
                            {/* Requested Quantity */}
                            <div className="flex-[0.8] px-2 border-r border-gray-200 text-right tabular-nums text-gray-900 truncate min-w-0">
                              {it.requestedQty}
                            </div>
                            
                            {/* Given Quantity */}
                            <div className="flex-[0.8] px-2 border-r border-gray-200 min-w-0">
                              <FormattedNumberInput
                                value={it.givenQty || it.requestedQty}
                                onChange={(val) => {
                                  markItemTouched(it.id);
                                  updateItemField(g.id, it.id, "givenQty", val);
                                }}
                                className="h-8 text-sm border-gray-300 focus:border-orange-500 focus:ring-orange-500 w-full"
                                allowDecimals={true}
                                emptyWhenZero={true}
                                disabled={!isItemsEditable}
                              />
                            </div>
                            
                            {/* Price */}
                            <div className="flex-[1] px-2 border-r border-gray-200 min-w-0">
                              <FormattedNumberInput
                                value={it.price}
                                onChange={(val) => {
                                  markItemTouched(it.id);
                                  updateItemField(g.id, it.id, "price", val);
                                }}
                                className="h-8 text-sm border-gray-300 focus:border-orange-500 focus:ring-orange-500 w-full"
                                allowDecimals={true}
                                emptyWhenZero={true}
                                disabled={!isItemsEditable}
                              />
                            </div>
                            
                            {/* Total */}
                            <div className="flex-[1] px-2 border-r border-gray-200 text-right tabular-nums font-semibold text-gray-900 truncate min-w-0">
                              {formatCurrency(totalRow)}
                            </div>
                            
                            {/* Contractor */}
                            <div className="flex-[1.5] px-2 border-r border-gray-200 min-w-0">
                              <EditableCombobox
                                value={selectedContractorValue}
                                options={contractorOptions}
                                onChange={(val) => {
                                  markItemTouched(it.id);
                                  const selectedCpById = groupCounterparties.find((cp) => String(cp.id) === val);
                                  const selectedCpByName = groupCounterparties.find((cp) => cp.name === val);
                                  const selectedCp = selectedCpById || selectedCpByName;
                                  
                                  if (selectedCp && selectedCp.id > 0) {
                                    updateItemField(g.id, it.id, "contractor", selectedCp.name);
                                    updateItemField(g.id, it.id, "contractorId", selectedCp.id);
                                  } else {
                                    updateItemField(g.id, it.id, "contractor", val);
                                    updateItemField(g.id, it.id, "contractorId", null);
                                  }
                                }}
                                placeholder="Танланг..."
                                searchPlaceholder="Қидириш..."
                                emptyMessage="Натижа топилмади"
                                allowCustomValue={true}
                                disabled={!isItemsEditable}
                              />
                            </div>
                            
                            {/* Note */}
                            <div className="flex-[1] px-2 border-r border-gray-200 text-xs text-gray-600 truncate min-w-0" title={it.note || "-"}>
                              {it.note || "-"}
                            </div>
                            
                            {/* Action */}
                            <div className="flex-[0.8] px-2 flex justify-center min-w-0">
                              <Button
                                onClick={() => handleSaveItemWrapper(g.id, it)}
                                disabled={savingItems[it.id] || !canSaveItem(it)}
                                className="h-8 text-xs px-3 bg-orange-500 hover:bg-orange-600 text-white border-0 w-full max-w-[100px] disabled:opacity-50 disabled:cursor-not-allowed"
                                size="sm"
                              >
                                {savingItems[it.id] ? (
                                  <>
                                    <div className="animate-spin rounded-full h-3 w-3 border-b-2 border-white mr-1"></div>
                                    Сақланиш...
                                  </>
                                ) : (
                                  <>
                                    <Save className="h-3 w-3 mr-1" />
                                    Сақлаш
                                  </>
                                )}
                              </Button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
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

export default InventarRequest;
