import { memo, useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Package, Wrench, Truck, ChevronDown, ChevronUp, Search, Plus, X } from "lucide-react";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import {
  formatNumber,
  formatNumberWithDecimals,
  getDisplayName,
} from "../utils/editWorkOrderModalUtils";
import type { ResourceItem } from "../hooks/useEstimateResources";
import { createResourceType, type ResourceSelectionItem } from "../api/boardApi";
import type { BoardWorkItem } from "../types";

type ResourceTab = "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
type WorkStatus = "IN_PROGRESS" | "FINISHED" | "ARCHIVED" | null;

export interface ResourcesSectionProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onRefetch: (() => void) | undefined;
  tab: ResourceTab;
  onTabChange: (tab: ResourceTab) => void;
  canShowAddResource: boolean;
  addResourcePopoverOpen: boolean;
  onAddResourcePopoverOpenChange: (open: boolean) => void;
  addResourceSearch: string;
  onAddResourceSearchChange: (v: string) => void;
  addResourceListLoading: boolean;
  addResourceListError: string | null;
  buildingId: number | null;
  filteredAddResources: ResourceSelectionItem[];
  addResourceQuantities: Record<number, number>;
  onAddResourceQuantitiesChange: (updater: (prev: Record<number, number>) => Record<number, number>) => void;
  addResourceUnitPrices?: Record<number, number>;
  onAddResourceUnitPricesChange?: (updater: (prev: Record<number, number>) => Record<number, number>) => void;
  onAddResourcesFromPopover: () => void;
  resourcesLoading: boolean;
  resourcesError: string | null;
  items: ResourceItem[];
  total: number;
  selectedIds: number[];
  toggleSelect: (id: number, item: ResourceItem) => void;
  quantities: Record<number, number>;
  updateQuantity: (id: number, value: number) => void;
  unitPrices: Record<number, number>;
  updateUnitPrice: (id: number, value: number) => void;
  work: BoardWorkItem | null;
  currentStatus: WorkStatus;
  /** FOREMAN: архив/якунланган ишда ҳам миқдорни киритиш имконияти */
  isForeman?: boolean;
  /** WAREHOUSEMAN: Ресурслар жадвалида чекбокс устуни кўрсатиш */
  isWarehouseman?: boolean;
  /** app_permissions.resourcerequest.permission.isCreate — Resurs so'rash тугмасини кўрсатиш */
  canRequestResource?: boolean;
  summaryItems: ResourceItem[];
  onSpendResources: () => void;
  /** WAREHOUSEMAN: Resurs so'rash — ResourceFilterBar dagi kabi so'rov dialogini ochish */
  onRequestResourcesClick?: () => void;
  submitLoading: boolean;
  onAddResourceFromTypes?: (
    resourceType: { id: number; name: string; code: string; unit: string },
    quantity: number,
    unitPrice?: number,
  ) => void;
}

export const ResourcesSection = memo(function ResourcesSection({
  open,
  onOpenChange,
  onRefetch,
  tab,
  onTabChange,
  canShowAddResource,
  addResourcePopoverOpen,
  onAddResourcePopoverOpenChange,
  addResourceSearch,
  onAddResourceSearchChange,
  addResourceListLoading,
  addResourceListError,
  buildingId,
  filteredAddResources,
  addResourceQuantities,
  onAddResourceQuantitiesChange,
  addResourceUnitPrices = {},
  onAddResourceUnitPricesChange,
  onAddResourcesFromPopover,
  resourcesLoading,
  resourcesError,
  items,
  total,
  selectedIds,
  toggleSelect,
  quantities,
  updateQuantity,
  unitPrices,
  updateUnitPrice,
  work,
  currentStatus,
  isForeman = false,
  isWarehouseman = false,
  canRequestResource = false,
  summaryItems,
  onSpendResources,
  onRequestResourcesClick,
  submitLoading,
  onAddResourceFromTypes,
}: ResourcesSectionProps) {
  const status = currentStatus || work?.status;
  const isArchived = status === "ARCHIVED";
  const isFinished = status === "FINISHED";
  const canEditResources = !isArchived && (!isFinished || isForeman);
  const hasAnyQty = Object.values(addResourceQuantities).some((q) => Number(q) > 0);
  const showCheckboxes = isWarehouseman || canRequestResource;

  const [showAddFromTypes, setShowAddFromTypes] = useState(false);
  const [newResourceName, setNewResourceName] = useState("");
  const [newResourceCode, setNewResourceCode] = useState("");
  const [newResourceCategory, setNewResourceCategory] = useState("");
  const [newResourceUnit, setNewResourceUnit] = useState("");
  const [newResourceQty, setNewResourceQty] = useState(0);
  const [newResourcePrice, setNewResourcePrice] = useState(0);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  useEffect(() => {
    if (!addResourcePopoverOpen) {
      setShowAddFromTypes(false);
      setNewResourceName("");
      setNewResourceCode("");
      setNewResourceCategory("");
      setNewResourceUnit("");
      setNewResourceQty(0);
      setNewResourcePrice(0);
      setCreateError(null);
    }
  }, [addResourcePopoverOpen]);

  return (
    <div className="border rounded-lg overflow-hidden">
      <button
        onClick={() => {
          const newState = !open;
          onOpenChange(newState);
          if (newState && onRefetch) onRefetch();
        }}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Package size={18} className="text-gray-600" />
          <span className="font-medium text-gray-900">Ресурслар</span>
        </div>
        {open ? (
          <ChevronUp size={20} className="text-gray-500" />
        ) : (
          <ChevronDown size={20} className="text-gray-500" />
        )}
      </button>

      {open && (
        <div className="p-4">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex gap-1 p-1 bg-gray-100 rounded-xl border border-gray-200/80">
              {(["MATERIAL", "INSTRUMENT", "TECHNIQUE"] as const).map((t) => (
                <button
                  key={t}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    tab === t
                      ? "bg-white text-[#635bff] shadow-sm border border-gray-200"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  }`}
                  onClick={() => onTabChange(t)}
                >
                  {t === "MATERIAL" && <Package size={16} />}
                  {t === "INSTRUMENT" && <Wrench size={16} />}
                  {t === "TECHNIQUE" && <Truck size={16} />}
                  {t === "MATERIAL" && "Материал"}
                  {t === "INSTRUMENT" && "Инструмент"}
                  {t === "TECHNIQUE" && "Техника"}
                </button>
              ))}
            </div>
            {canShowAddResource && (
              <>
              <Popover
                open={addResourcePopoverOpen}
                onOpenChange={(o) => {
                  onAddResourcePopoverOpenChange(o);
                  if (!o) {
                    onAddResourceSearchChange("");
                    onAddResourceQuantitiesChange(() => ({}));
                    onAddResourceUnitPricesChange?.(() => ({}));
                  }
                }}
              >
                <PopoverTrigger asChild>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-9 gap-2 shrink-0 border-[#635bff]/30 text-[#635bff] hover:bg-[#635bff]/10 hover:text-[#5548d9]"
                  >
                    <Plus className="h-4 w-4" />
                    Resurs qo&apos;shish
                  </Button>
                </PopoverTrigger>
                <PopoverContent
                  className="w-[420px] max-h-[85vh] p-0 flex flex-col overflow-hidden z-[100] rounded-xl border border-gray-200 shadow-lg"
                  align="end"
                >
                  <div className="flex flex-col min-h-0 flex-1">
                    <div className="px-4 pt-4 pb-3 border-b border-gray-100 bg-gradient-to-b from-gray-50/80 to-white flex-shrink-0">
                      <h3 className="font-semibold text-gray-900 mb-3 text-base">
                        Ресурсни танланг
                      </h3>
                      <div className="relative rounded-lg border border-gray-200 bg-white shadow-sm">
                        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          placeholder="Қидириш..."
                          value={addResourceSearch}
                          onChange={(e) => onAddResourceSearchChange(e.target.value)}
                          className="pl-9 h-10 border-0 focus-visible:ring-2 focus-visible:ring-[#635bff]/20 rounded-lg"
                        />
                      </div>
                    </div>
                    <div
                      className="overflow-y-auto overscroll-contain flex-shrink min-h-0 px-2"
                      style={{ maxHeight: "280px" }}
                      onWheel={(e) => e.stopPropagation()}
                    >
                      {addResourceListLoading ? (
                        <div className="p-8 text-center">
                          <div className="inline-block h-6 w-6 animate-spin rounded-full border-2 border-[#635bff] border-t-transparent" />
                          <p className="mt-2 text-sm text-gray-500">Юкланмоқда...</p>
                        </div>
                      ) : addResourceListError ? (
                        <div className="p-4 text-center text-sm text-red-600 bg-red-50 rounded-lg border border-red-100">
                          {addResourceListError}
                        </div>
                      ) : !buildingId ? (
                        <div className="p-4 text-center text-sm text-gray-500 bg-gray-50 rounded-lg border border-gray-100">
                          Бинони танланг
                        </div>
                      ) : filteredAddResources.length > 0 ? (
                        filteredAddResources.map((item) => {
                          const qty = addResourceQuantities[item.resourceTypeId] ?? 0;
                          const unitPriceVal = addResourceUnitPrices[item.resourceTypeId];
                          const isTechnique = tab === "TECHNIQUE";
                          const isDisabled = !isTechnique && item.amount <= 0;
                          return (
                            <div
                              key={item.resourceTypeId}
                              className={`flex items-center gap-3 px-3 py-2.5 my-1 rounded-lg border transition-colors ${isDisabled ? "opacity-60 pointer-events-none bg-gray-50 border-gray-100" : "bg-white border-gray-100 hover:border-[#635bff]/20 hover:bg-gray-50/50"}`}
                            >
                              <div className="flex-1 min-w-0">
                                <div className="font-medium text-gray-900 truncate flex items-center gap-2 flex-wrap">
                                  <span>{item.materialType || "—"}</span>
                                  {!isTechnique && (
                                    <span className="text-gray-400 font-normal text-xs shrink-0">
                                      Omborda: {item.amount}
                                    </span>
                                  )}
                                </div>
                                <div className="text-gray-500 text-xs flex items-center gap-2 mt-0.5">
                                  {item.code && <span>{item.code}</span>}
                                  <span>{item.unit || "дона"}</span>
                                </div>
                              </div>
                              <div className="w-24 flex-shrink-0">
                                <span className="text-xs text-gray-500 block mb-1 font-medium">Миқдор</span>
                                <Input
                                  type="number"
                                  min={0}
                                  step={0.01}
                                  value={qty > 0 ? String(qty) : ""}
                                  onChange={(e) => {
                                    const raw = e.target.value;
                                    const num = raw === "" ? 0 : parseFloat(raw) || 0;
                                    onAddResourceQuantitiesChange((prev) => ({
                                      ...prev,
                                      [item.resourceTypeId]: num >= 0 ? num : 0,
                                    }));
                                  }}
                                  className="h-9 text-right rounded-md border-gray-200"
                                  placeholder="0"
                                  disabled={isDisabled}
                                />
                              </div>
                              {isTechnique && (
                                <div className="w-24 flex-shrink-0">
                                  <span className="text-xs text-gray-500 block mb-1 font-medium">Нарх</span>
                                  <Input
                                    type="number"
                                    min={0}
                                    step={0.01}
                                    value={unitPriceVal === undefined || unitPriceVal === 0 ? "" : String(unitPriceVal)}
                                    onChange={(e) => {
                                      const raw = e.target.value;
                                      const num = raw === "" ? 0 : parseFloat(raw) || 0;
                                      onAddResourceUnitPricesChange?.((prev) => ({
                                        ...prev,
                                        [item.resourceTypeId]: num >= 0 ? num : 0,
                                      }));
                                    }}
                                    className="h-9 text-right rounded-md border-gray-200"
                                    placeholder="0"
                                  />
                                </div>
                              )}
                            </div>
                          );
                        })
                      ) : (
                        <div className="p-6 text-center text-sm text-gray-500 bg-gray-50/50 rounded-lg border border-dashed border-gray-200">
                          Натижа топилмади
                        </div>
                      )}

                      {onAddResourceFromTypes && (
                        <div className="border-t border-gray-100 mt-3 pt-3 mx-1">
                          <button
                            type="button"
                            onClick={() => setShowAddFromTypes((v) => !v)}
                            className="w-full text-left text-sm font-medium text-[#635bff] hover:text-[#5548d9] py-2 px-3 rounded-lg flex items-center gap-2 hover:bg-[#635bff]/5 transition-colors"
                          >
                            <Plus className="h-4 w-4 shrink-0" />
                            {showAddFromTypes
                              ? "Yopish"
                              : "Yangi yaratish"}
                          </button>
                          {showAddFromTypes && (
                            <div className="mt-3 p-3 rounded-xl bg-gray-50/80 border border-gray-100 space-y-3">
                              <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-xs font-medium text-gray-600 block mb-1">Nomi *</label>
                                    <Input
                                      placeholder="Resurs nomi"
                                      value={newResourceName}
                                      onChange={(e) => setNewResourceName(e.target.value)}
                                      className="h-9 text-sm rounded-md border-gray-200"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-xs font-medium text-gray-600 block mb-1">Kod *</label>
                                    <Input
                                      placeholder="Kod"
                                      value={newResourceCode}
                                      onChange={(e) => setNewResourceCode(e.target.value)}
                                      className="h-9 text-sm rounded-md border-gray-200"
                                    />
                                  </div>
                                </div>
                                <div className="grid grid-cols-2 gap-2">
                                  <div>
                                    <label className="text-xs font-medium text-gray-600 block mb-1">Kategoriya</label>
                                    <Input
                                      placeholder="Kategoriya"
                                      value={newResourceCategory}
                                      onChange={(e) => setNewResourceCategory(e.target.value)}
                                      className="h-9 text-sm rounded-md border-gray-200"
                                    />
                                  </div>
                                  <div>
                                    <label className="text-xs font-medium text-gray-600 block mb-1">Birlik *</label>
                                    <Input
                                      placeholder="дона, соат..."
                                      value={newResourceUnit}
                                      onChange={(e) => setNewResourceUnit(e.target.value)}
                                      className="h-9 text-sm rounded-md border-gray-200"
                                    />
                                  </div>
                                </div>
                                <div className={`grid gap-2 ${tab === "TECHNIQUE" ? "grid-cols-2" : "grid-cols-1"}`}>
                                  <div>
                                    <label className="text-xs font-medium text-gray-600 block mb-1">Миқдор *</label>
                                    <Input
                                      type="number"
                                      min={0}
                                      step={0.01}
                                      value={newResourceQty > 0 ? String(newResourceQty) : ""}
                                      onChange={(e) => {
                                        const v = e.target.value;
                                        setNewResourceQty(v === "" ? 0 : parseFloat(v) || 0);
                                      }}
                                      className="h-9 text-sm rounded-md border-gray-200"
                                      placeholder="0"
                                    />
                                  </div>
                                  {tab === "TECHNIQUE" && (
                                    <div>
                                      <label className="text-xs font-medium text-gray-600 block mb-1">Бирлик нарх</label>
                                      <Input
                                        type="number"
                                        min={0}
                                        step={0.01}
                                        value={newResourcePrice > 0 ? String(newResourcePrice) : ""}
                                        onChange={(e) => {
                                          const v = e.target.value;
                                          setNewResourcePrice(v === "" ? 0 : parseFloat(v) || 0);
                                        }}
                                        className="h-9 text-sm rounded-md border-gray-200"
                                        placeholder="0"
                                      />
                                    </div>
                                  )}
                                </div>
                                {createError && (
                                  <div className="text-xs text-red-600 bg-red-50 px-2 py-1.5 rounded-md border border-red-100">
                                    {createError}
                                  </div>
                                )}
                                <Button
                                  type="button"
                                  size="sm"
                                  className="w-full h-9 text-sm font-medium rounded-lg bg-[#635bff] hover:bg-[#5548d9] text-white shadow-sm"
                                  disabled={
                                    creating ||
                                    !newResourceName.trim() ||
                                    !newResourceCode.trim() ||
                                    !newResourceUnit.trim() ||
                                    newResourceQty <= 0
                                  }
                                  onClick={async () => {
                                    setCreateError(null);
                                    setCreating(true);
                                    try {
                                      const created = await createResourceType({
                                        name: newResourceName.trim(),
                                        code: newResourceCode.trim(),
                                        category: newResourceCategory.trim(),
                                        unit: newResourceUnit.trim(),
                                        type: tab,
                                      });
                                      onAddResourceFromTypes(
                                        {
                                          id: created.id,
                                          name: created.name ?? newResourceName.trim(),
                                          code: created.code ?? newResourceCode.trim(),
                                          unit: created.unit ?? newResourceUnit.trim(),
                                        },
                                        newResourceQty,
                                        tab === "TECHNIQUE" ? newResourcePrice : undefined,
                                      );
                                      setNewResourceName("");
                                      setNewResourceCode("");
                                      setNewResourceCategory("");
                                      setNewResourceUnit("");
                                      setNewResourceQty(0);
                                      setNewResourcePrice(0);
                                    } catch (err: unknown) {
                                      const msg =
                                        (err as { response?: { data?: { message?: string } } })?.response?.data
                                          ?.message ?? "Yaratishda xatolik";
                                      setCreateError(msg);
                                    } finally {
                                      setCreating(false);
                                    }
                                  }}
                                >
                                  {creating ? "Yuklanmoqda..." : "Yaratish va qo\u2018shish"}
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                    <div className="border-t border-gray-100 px-4 py-3 flex-shrink-0 bg-gray-50/80 flex gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        className="flex-1 h-10 rounded-lg border-gray-200 font-medium"
                        onClick={() => {
                          onAddResourcePopoverOpenChange(false);
                          onAddResourceQuantitiesChange(() => ({}));
                          onAddResourceUnitPricesChange?.(() => ({}));
                          onAddResourceSearchChange("");
                        }}
                      >
                        Bekor qilish
                      </Button>
                      <Button
                        type="button"
                        onClick={onAddResourcesFromPopover}
                        disabled={!hasAnyQty}
                        className="flex-1 h-10 rounded-lg bg-[#635bff] hover:bg-[#5548d9] text-white font-medium shadow-sm"
                      >
                        Qo&apos;shish
                      </Button>
                    </div>
                  </div>
                </PopoverContent>
              </Popover>
              {isWarehouseman && canRequestResource && (
                <Button
                  type="button"
                  size="sm"
                  className="h-9 gap-2 shrink-0 bg-orange-500 hover:bg-orange-600 text-white disabled:opacity-60 disabled:pointer-events-none"
                  onClick={onRequestResourcesClick ?? onSpendResources}
                  disabled={
                    submitLoading ||
                    status === "ARCHIVED" ||
                    selectedIds.length === 0
                  }
                >
                  <Package className="h-4 w-4" />
                  Resurs so&apos;rash ({selectedIds.length})
                </Button>
              )}
              </>
            )}
          </div>

          <div className="border rounded-xl overflow-hidden">
            <div className="flex items-center justify-end px-4 py-2 bg-gray-50 border-b">
              <div className="text-sm text-gray-600">Жами: {total}</div>
            </div>
            <div className="max-h-[380px] overflow-auto">
              {resourcesLoading && (
                <div className="p-10 text-center text-gray-500">
                  Юкланмоқда...
                </div>
              )}
              {resourcesError && !resourcesLoading && (
                <div className="p-10 text-center space-y-3">
                  <div className="text-red-600 font-medium">{resourcesError}</div>
                  <Button variant="outline" size="sm" onClick={onRefetch} className="mt-2">
                    Қайта уриниш
                  </Button>
                </div>
              )}
              {!resourcesLoading && !resourcesError && items.length === 0 && (
                <div className="p-10 text-center text-gray-500">
                  Маълумот топилмади
                </div>
              )}
              {!resourcesLoading && !resourcesError && items.length > 0 && (
                <table className="w-full border-collapse text-sm">
                  <thead className="sticky top-0 bg-gray-100 border-b z-10">
                    <tr>
                      {showCheckboxes && (
                        <th className="w-10 py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap text-center">
                          <span className="sr-only">Танлаш</span>
                        </th>
                      )}
                      <th className="text-left py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                        Номи
                      </th>
                      <th className="text-left py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                        Код
                      </th>
                      <th className="text-left py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                        Бирлик
                      </th>
                      {tab !== "TECHNIQUE" && (
                        <>
                          <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                            Омборда
                          </th>
                          <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                            Режада
                          </th>
                          <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                            Ишлатилган
                          </th>
                          <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                            Қолган
                          </th>
                        </>
                      )}
                      {tab === "TECHNIQUE" && (
                        <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                          Бирлик нарх (база)
                        </th>
                      )}
                      {/* Миқдор — canEditResources бўлганда (FOREMAN да якунланганда ҳам) */}
                      {canEditResources && (
                        <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap min-w-[90px]">
                          Миқдор
                        </th>
                      )}
                      {/* TECHNIQUE: бирлик нархни таҳрирлаш */}
                      {tab === "TECHNIQUE" && canEditResources && (
                          <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap min-w-[90px]">
                            Бирлик нарх (киритиш)
                          </th>
                        )}
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => {
                      const checked = selectedIds.includes(item.resourceTypeId);
                      const qtyRaw = quantities[item.resourceTypeId] ?? 0;
                      const qty =
                        typeof qtyRaw === "number"
                          ? Number(qtyRaw.toFixed(2))
                          : qtyRaw;
                      // TECHNIQUE: миқдор ва бирлик нарх ҳар доим киритиш мумкин (омборда 0 бўлса ҳам)
                      // FOREMAN: якунланган ишда ҳам миқдорни киритиш мумкин; омборда 0 бўлса ҳам киритиш мумкин
                      const isDisabled =
                        isArchived ||
                        (!isForeman && isFinished) ||
                        (tab === "TECHNIQUE" ? false : !isForeman && item.amount === 0);
                      // Чекбокс кўрсатилганда: фақат архив/якунланганда ўчирилади
                      const isCheckboxDisabled = showCheckboxes
                        ? isArchived || isFinished
                        : isDisabled;
                      const remaining =
                        (Number(item?.planAmount) ?? 0) -
                        (Number(item?.usedAmount) ?? 0);

                      const handleQtyChange = (value: number | undefined) => {
                        if (!isDisabled) {
                          const formattedValue =
                            typeof value === "number"
                              ? Number(value.toFixed(2))
                              : (value ?? 0);
                          updateQuantity(item.resourceTypeId, formattedValue);
                          if (
                            formattedValue > 0 &&
                            !selectedIds.includes(item.resourceTypeId)
                          ) {
                            toggleSelect(item.resourceTypeId, item);
                          }
                          if (
                            formattedValue === 0 &&
                            selectedIds.includes(item.resourceTypeId)
                          ) {
                            toggleSelect(item.resourceTypeId, item);
                          }
                        }
                      };

                      const focusNext = () => {
                        const currentIndex = items.findIndex(
                          (i) => i.resourceTypeId === item.resourceTypeId,
                        );
                        const nextItem = items[currentIndex + 1];
                        if (nextItem) {
                          const nextInput = document.querySelector(
                            `input[data-resource-id="${nextItem.resourceTypeId}"]`,
                          ) as HTMLInputElement;
                          nextInput?.focus();
                        }
                      };

                      const name = getDisplayName(item.materialType) || "—";
                      const nameDisplay =
                        name.length > 15 ? `${name.slice(0, 15)}…` : name;

                      return (
                        <tr
                          key={`${item.resourceTypeId}-${item.code}`}
                          className={`border-b border-gray-100 ${
                            checked
                              ? "bg-blue-50/40"
                              : isDisabled
                                ? "bg-gray-50 opacity-60"
                                : "hover:bg-gray-50/50"
                          }`}
                        >
                          {showCheckboxes && (
                            <td className="w-10 py-1.5 px-2 align-middle text-center">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => !isCheckboxDisabled && toggleSelect(item.resourceTypeId, item)}
                                onClick={(e) => e.stopPropagation()}
                                disabled={isCheckboxDisabled}
                                className="size-4 cursor-pointer rounded border-gray-300 text-[#635bff] focus:ring-[#635bff] disabled:opacity-50 disabled:cursor-not-allowed"
                                aria-label={nameDisplay}
                              />
                            </td>
                          )}
                          <td
                            className="py-1.5 px-2 text-gray-900 whitespace-nowrap max-w-[150px] cursor-pointer"
                            title={getDisplayName(item.materialType) || item.materialType || ""}
                            onClick={() => showCheckboxes && !isCheckboxDisabled && toggleSelect(item.resourceTypeId, item)}
                          >
                            {nameDisplay}
                          </td>
                          <td className="py-1.5 px-2 text-gray-600 whitespace-nowrap">
                            {item.code || "—"}
                          </td>
                          <td className="py-1.5 px-2 text-gray-600 whitespace-nowrap">
                            {item.unit || "—"}
                          </td>
                          {tab !== "TECHNIQUE" && (
                            <>
                              <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                {formatNumber(item?.amount)}
                              </td>
                              <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                {formatNumber(item?.planAmount)}
                              </td>
                              <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                {formatNumber(item?.usedAmount)}
                              </td>
                              <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                {formatNumber(remaining)}
                              </td>
                            </>
                          )}
                          {tab === "TECHNIQUE" && (
                            <td className="py-1.5 px-2 text-right whitespace-nowrap">
                              {formatNumber(item?.price)}
                            </td>
                          )}
                          {/* Миқдор — барча таблар (MATERIAL, INSTRUMENT, TECHNIQUE) учун, архив/якунланган эмас бўлса */}
                          {canEditResources && (
                            <td className="py-1 px-2">
                              <FormattedNumberInput
                                value={
                                  typeof qty === "number"
                                    ? Number(qty.toFixed(2))
                                    : qty
                                }
                                onChange={handleQtyChange}
                                onKeyDown={(e: React.KeyboardEvent) => {
                                  if (e.key === "Enter" && !isDisabled) {
                                    e.preventDefault();
                                    focusNext();
                                  }
                                }}
                                disabled={isDisabled}
                                className="h-8 text-right w-full min-w-[70px]"
                                allowDecimals={true}
                                emptyWhenZero={true}
                                data-resource-id={item.resourceTypeId}
                              />
                            </td>
                          )}
                          {/* TECHNIQUE: бирлик нархни киритиш/ўзгартириш */}
                          {tab === "TECHNIQUE" && canEditResources && (
                            <td className="py-1 px-2">
                              <FormattedNumberInput
                                value={
                                  unitPrices?.[item.resourceTypeId] ??
                                  item.price ??
                                  0
                                }
                                onChange={(value) => {
                                  if (!isDisabled) {
                                    updateUnitPrice(item.resourceTypeId, value);
                                  }
                                }}
                                disabled={isDisabled}
                                className="h-8 text-right w-full min-w-[70px]"
                                allowDecimals={true}
                                emptyWhenZero={true}
                                placeholder="0"
                              />
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </div>

          {summaryItems.length > 0 && (
            <div className="border rounded-xl bg-gray-50 p-4 mt-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-gray-700">
                    Танланган ресурслар
                  </span>
                  <span className="text-xs text-gray-500">
                    {summaryItems.length} та
                  </span>
                </div>
              </div>
              <div className="space-y-2 max-h-[120px] overflow-y-auto">
                {summaryItems.map((item) => {
                  const qty = quantities[item.resourceTypeId] ?? 0;
                  return (
                    <div
                      key={item.resourceTypeId}
                      className="flex items-center justify-between text-sm bg-white px-3 py-2 rounded border group"
                    >
                      <div className="flex items-center gap-2 flex-1">
                        <span className="font-medium">
                          {getDisplayName(item.materialType, 30)}
                        </span>
                        <span className="text-gray-500">
                          {formatNumberWithDecimals(qty)}
                        </span>
                        <span className="text-gray-500">
                          {item.unit || "дона"}
                        </span>
                      </div>
                      <button
                        onClick={() => toggleSelect(item.resourceTypeId, item)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700"
                        title="Ўчириш"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  );
                })}
              </div>
              <div className="mt-4 flex items-center justify-end gap-2">
                <Button
                  variant="outline"
                  onClick={() =>
                    summaryItems.forEach((item) =>
                      toggleSelect(item.resourceTypeId, item),
                    )
                  }
                  className="h-9 px-4"
                >
                  Бекор қилиш
                </Button>
                <Button
                  onClick={onSpendResources}
                  className="bg-[#635bff] text-white hover:bg-[#5548e6] h-9 px-4"
                  disabled={submitLoading || status === "ARCHIVED"}
                >
                  Ресурсни сарфлаш
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
});
