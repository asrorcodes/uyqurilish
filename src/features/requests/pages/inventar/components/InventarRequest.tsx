import { EditableCombobox } from "@/components/common/EditableCombobox";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import { Button } from "@/components/ui/button";
import { permissions } from "@/shared/common/permissionApi";
import { useEffect, useState, useMemo, startTransition } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ChevronDown, ChevronRight, Circle, Image, Save, Settings2 } from "lucide-react";
import { ColumnVisibilityDialog } from "@/components/common/ColumnVisibilityDialog";
import { TablePagination } from "@/components/common/TablePagination";
import { useInventarRequest } from "../hooks/useInventarRequest";
import { useInventarRequestColumns } from "../hooks/useInventarRequestColumns";

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("uz-UZ").format(value);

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
  // Pagination states
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [selectedStatus, setSelectedStatus] = useState<string>('');

  const {
    groups,
    loading,
    error,
    metadata,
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
  } = useInventarRequest({ 
    page, 
    size, 
    status: selectedStatus && selectedStatus !== 'all' ? selectedStatus : undefined 
  });

  // Permission-based editing (paymoneytocounterparties)
  const [canConfirmStatus, setCanConfirmStatus] = useState<boolean>(false);
  const [canUpdateItems, setCanUpdateItems] = useState<boolean>(false);
  
  // Track which items have been touched/edited
  const [touchedItems, setTouchedItems] = useState<Record<number, boolean>>({});
  
  // Column visibility dialog
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] = useState(false);
  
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
      // Faqat o'sha item ni state da yangilash, butun group ni qayta yuklamaslik
      // API dan qaytgan ma'lumotlar allaqachon to'g'ri, shuning uchun faqat touched state ni tozalash kifoya
    }
  };

  // Header columns configuration
  const headerColumns = useMemo(() => [
    { id: "number", label: "НОМЕР", accessor: "id" as any },
    { id: "source", label: "МАНБА", accessor: "sourceName" as any },
    { id: "requestedDate", label: "СЎРАЛГАН САНА", accessor: "requestedDate" as any },
    { id: "deliveryDate", label: "ЕТКАЗИБ БЕРИШ", accessor: "deliveryDate" as any },
    { id: "givenDate", label: "БЕРИЛГАН САНА", accessor: "givenDate" as any },
    { id: "status", label: "СТАТУС", accessor: "status" as any },
    { id: "comment", label: "ИЗОҲ", accessor: "note" as any },
    { id: "total", label: "ЖАМИ", accessor: "total" as any },
  ], []);

  // Column visibility and ordering
  const { visibleColumns, columnOrder, onVisibleColumnsChange, onColumnOrderChange } =
    useInventarRequestColumns(headerColumns);

  // Display columns in correct order
  const displayColumns = useMemo(() => {
    return columnOrder
      .map((colId) => headerColumns.find((col) => col.id === colId))
      .filter((col) => col && visibleColumns.includes(col.id)) as typeof headerColumns;
  }, [columnOrder, visibleColumns, headerColumns]);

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
    <div className="w-full">
      {/* Top Bar: Page Size, Pagination, Settings */}
      <div className="bg-white border-b shadow-sm py-3 px-4 mb-4">
        <div className="flex justify-between items-center">
          {/* Left: Page Size Selector + Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Саҳифа ҳажми:</span>
            <Select
              value={String(size)}
              onValueChange={(val) => {
                setSize(Number(val));
                setPage(0); // Reset to first page when size changes
              }}
            >
              <SelectTrigger className="h-9 w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={selectedStatus}
              onValueChange={(value) => {
                setSelectedStatus(value);
                setPage(0); // Reset to first page when filter changes
              }}
            >
              <SelectTrigger className="w-[180px] h-9">
                <SelectValue placeholder="Статус" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Барча статус</SelectItem>
                <SelectItem value="PENDING">Kutilmoqda</SelectItem>
                <SelectItem value="ACCEPTED">Tasdiqlandi</SelectItem>
                <SelectItem value="REJECTED">Rad etildi</SelectItem>
              </SelectContent>
            </Select>

              {/* Pagination */}
          {metadata.total > 0 && (
            <TablePagination
              page={page}
              size={size}
              total={metadata.total}
              onPageChange={setPage}
              onSizeChange={(newSize) => {
                setSize(newSize);
                setPage(0);
              }}
              showSizeSelector={false}
            />
          )}
          </div>

        


          {/* Right: Settings Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setColumnVisibilityDialogOpen(true)}
            className="h-9 flex items-center gap-2"
          >
            <Settings2 size={16} />
            Устунлар
          </Button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden w-full">
        {/* Header */}
        <div className="flex bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-semibold w-full">
          {displayColumns.map((col) => {
            const colSpan = col.id === "source" ? "flex-[2]" : col.id === "total" ? "flex-[2]" : "flex-1";
            const textAlign = col.id === "total" ? "text-right" : "text-left";
            return (
              <div key={col.id} className={`${colSpan} px-4 py-4 border-r border-orange-400 min-w-0 last:border-r-0 ${textAlign}`}>
                {col.label}
              </div>
            );
          })}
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
                className="flex w-full text-left items-center p-4 hover:bg-orange-50/50 transition-colors border-b border-gray-100"
                onClick={() => toggle(g.id)}
              >
                {displayColumns.map((col) => {
                  const colSpan = col.id === "source" ? "flex-[2]" : col.id === "total" ? "flex-[2]" : "flex-1";
                  
                  if (col.id === "number") {
                    return (
                      <div key={col.id} className={`${colSpan} text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0 font-medium`}>
                        {g.id}
                      </div>
                    );
                  }
                  
                  if (col.id === "source") {
                    return (
                      <div key={col.id} className={`${colSpan} flex items-center gap-3 border-r border-gray-200 pr-4 min-w-0`}>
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
                    );
                  }
                  
                  if (col.id === "requestedDate") {
                    return (
                      <div key={col.id} className={`${colSpan} text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0`}>
                        {formatDate(g.requestedDate)}
                      </div>
                    );
                  }
                  
                  if (col.id === "deliveryDate") {
                    return (
                      <div key={col.id} className={`${colSpan} text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0`}>
                        {formatDate(g.deliveryDate)}
                      </div>
                    );
                  }
                  
                  if (col.id === "givenDate") {
                    return (
                      <div key={col.id} className={`${colSpan} text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0`}>
                        {formatDate(g.givenDate || null)}
                      </div>
                    );
                  }
                  
                  if (col.id === "status") {
                    return (
                      <div key={col.id} className={`${colSpan} border-r border-gray-200 px-4 min-w-0`} onClick={(e) => e.stopPropagation()}>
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
                    );
                  }
                  
                  if (col.id === "comment") {
                    return (
                      <div key={col.id} className={`${colSpan} text-xs text-gray-600 border-r border-gray-200 px-4 truncate min-w-0`} title={g.note || ""}>
                        {g.note || "-"}
                      </div>
                    );
                  }
                  
                  if (col.id === "total") {
                    return (
                      <div key={col.id} className={`${colSpan} text-right font-semibold text-gray-900 px-4 truncate min-w-0 border-r-0`}>
                        {formatCurrency(total)}
                      </div>
                    );
                  }
                  
                  return null;
                })}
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
                    <div className="flex-[0.5] px-2 border-r border-gray-200 text-center">РАСМ </div>
                    <div className="flex-[1] px-2 border-r border-gray-200">КОДИ</div>
                    <div className="flex-[1.5] px-2 border-r border-gray-200">НОМИ</div>
                    <div className="flex-[0.5] px-2 border-r border-gray-200 text-center">БИРЛИК</div>
                    <div className="flex-[1] px-2 border-r border-gray-200 text-right">СЎРАЛДИ</div>
                    <div className="flex-[1] px-2 border-r border-gray-200 text-right">БЕРИЛДИ</div>
                    <div className="flex-[1] px-2 border-r border-gray-200 text-right">НАРХ</div>
                    <div className="flex-[1.5] px-2 border-r border-gray-200 text-right">ЖАМИ</div>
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
                        // ЖАМИ ni real-time hisoblash - price yoki givenQty o'zgarganda avtomatik yangilanadi
                        const totalRow = (it.price || 0) * (it.givenQty || it.requestedQty || 0);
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
                            <div className="flex-[1] px-2 border-r border-gray-200 font-mono text-sm text-gray-600 truncate min-w-0" title={it.code}>
                              {it.code}
                            </div>
                            {/* Name */}
                            <div className="flex-[1.5] px-2 border-r border-gray-200 font-medium text-gray-900 truncate min-w-0" title={it.name}>
                              {it.name}
                            </div>
                            {/* Unit */}
                            <div className="flex-[0.5] px-2 border-r border-gray-200 text-gray-700 uppercase text-xs text-center truncate min-w-0" title={it.unit}>
                              {it.unit}
                            </div>
                            {/* Requested Quantity */}
                            <div className="flex-[1] px-2 border-r border-gray-200 text-right tabular-nums text-gray-900 truncate min-w-0" title={it.requestedQty.toString()}>
                              {it.requestedQty}
                            </div>
                            {/* Given Quantity */}
                            <div className="flex-[1] px-2 border-r border-gray-200 min-w-0" title={it.givenQty?.toString() || it.requestedQty?.toString()}>
                              <FormattedNumberInput
                                value={it.givenQty || it.requestedQty}
                                onChange={(val) => {
                                  markItemTouched(it.id);
                                  startTransition(() => {
                                    updateItemField(g.id, it.id, "givenQty", val);
                                  });
                                }}
                                className="h-8 text-sm border-gray-300 focus:border-orange-500 focus:ring-orange-500 w-full"
                                allowDecimals={true}
                                emptyWhenZero={true}
                                disabled={!isItemsEditable}
                              />
                            </div>
                            {/* Price */}
                            <div className="flex-[1] px-2 border-r border-gray-200 min-w-0" title={it.price?.toString()}>
                              <FormattedNumberInput
                                value={it.price}
                                onChange={(val) => {
                                  markItemTouched(it.id);
                                  startTransition(() => {
                                    updateItemField(g.id, it.id, "price", val);
                                  });
                                }}
                                className="h-8 text-sm border-gray-300 focus:border-orange-500 focus:ring-orange-500 w-full"
                                allowDecimals={true}
                                emptyWhenZero={true}
                                disabled={!isItemsEditable}
                              />
                            </div>
                            {/* Total */}
                            <div className="flex-[1.5] px-2 border-r border-gray-200 text-right tabular-nums font-semibold text-gray-900 truncate min-w-0" title={formatCurrency(totalRow)}>
                              {formatCurrency(totalRow)}
                            </div>
                            {/* Contractor */}
                            <div className="flex-[1.5] px-2 border-r border-gray-200 min-w-0" title={it.contractor}>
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

      {/* Column Visibility Dialog */}
      {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={columnVisibilityDialogOpen}
          onOpenChange={setColumnVisibilityDialogOpen}
          columns={headerColumns as any}
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey="inventar-request-table-columns"
        />
      )}
    </div>
  );
};

export default InventarRequest;
