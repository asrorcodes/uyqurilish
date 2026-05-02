import { memo, useState, useEffect, useMemo, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { EditableCombobox } from "@/components/common/editable-combobox";
import { useWorkCategoriesResourceList } from "@/components/common/work-categories";
import { useUnits } from "@/hooks/common/useUnits";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Package,
  Wrench,
  // Truck,
  ChevronDown,
  ChevronUp,
  Plus,
  Undo2,
} from "lucide-react";
import { FormattedNumberInput } from "@/components/common/formatted-number-input";
import {
  formatNumber,
  formatNumberWithDecimals,
  getDisplayName,
} from "../utils/editWorkOrderModalUtils";
import type { ResourceItem } from "../hooks/useEstimateResources";
import type {
  ResourceSelectionItem,
  WorkOrderResourceHistoryItem,
  CreateResourceTypeRequest,
} from "../api/boardApi";
import type { BoardWorkItem } from "../types";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

type ResourceTab = "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
type WorkStatus =
  | "IN_PROGRESS"
  | "PENDING"
  | "FINISHED"
  | "ARCHIVED"
  | "COMPLETED"
  | null;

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
  onAddResourceQuantitiesChange: (
    updater: (prev: Record<number, number>) => Record<number, number>,
  ) => void;
  addResourceUnitPrices?: Record<number, number>;
  onAddResourceUnitPricesChange?: (
    updater: (prev: Record<number, number>) => Record<number, number>,
  ) => void;
  onAddResourcesFromPopover: () => void | Promise<void>;
  addResourceSubmitLoading?: boolean;
  newResourceForm?: CreateResourceTypeRequest;
  onNewResourceFormChange?: (v: Partial<CreateResourceTypeRequest>) => void;
  onAddNewResource?: (data: CreateResourceTypeRequest) => void | Promise<void>;
  newResourceCreating?: boolean;
  newResourceIdsForPlan?: number[];
  addResourceHasNextPage?: boolean;
  addResourceFetchNextPage?: () => void;
  addResourceIsFetchingNextPage?: boolean;
  resourcesLoading: boolean;
  resourcesError: string | null;
  items: ResourceItem[];
  total: number;
  selectedIds: number[];
  toggleSelect: (id: number, item: ResourceItem) => void;
  quantities: Record<number, number>;
  updateQuantity: (id: number, value: number) => void;
  ensureItemInSummary?: (
    id: number,
    item: ResourceItem,
    itemTab: ResourceTab,
  ) => void;
  removeItemFromSummary?: (id: number) => void;
  unitPrices: Record<number, number>;
  updateUnitPrice: (id: number, value: number) => void;
  work: BoardWorkItem | null;
  currentStatus: WorkStatus;
  isForeman?: boolean;
  isWarehouseman?: boolean;
  canRequestResource?: boolean;
  summaryItems: ResourceItem[];
  onSpendResources: () => void;
  onRequestResourcesClick?: () => void;
  submitLoading: boolean;
  onAddResourceFromTypes?: (
    resourceType: { id: number; name: string; code: string; unit: string },
    quantity: number,
    unitPrice?: number,
  ) => void;
  quantityExceededId?: number;
  onClearQuantityExceeded?: () => void;
  /** WAREHOUSEMAN: тарихдаги ишлатилган ресурслар — "Қайтариб олиш" учун */
  historyItems?: WorkOrderResourceHistoryItem[];
  onOpenReturnModal?: (item: WorkOrderResourceHistoryItem) => void;
  allSelected?: boolean;
  toggleSelectAll?: () => void;
}

export const ResourcesSection = memo(function ResourcesSection({
  open,
  onOpenChange,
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
  addResourceUnitPrices: _addResourceUnitPrices = {},
  onAddResourceUnitPricesChange: _onAddResourceUnitPricesChange,
  onAddResourcesFromPopover,
  addResourceSubmitLoading = false,
  newResourceForm,
  onNewResourceFormChange,
  onAddNewResource,
  newResourceCreating = false,
  newResourceIdsForPlan = [],
  addResourceHasNextPage = false,
  addResourceFetchNextPage,
  addResourceIsFetchingNextPage = false,
  resourcesLoading,
  resourcesError,
  items,
  total,
  selectedIds,
  toggleSelect,
  quantities,
  updateQuantity,
  ensureItemInSummary,
  removeItemFromSummary,
  unitPrices,
  updateUnitPrice,
  currentStatus,
  isForeman = false,
  isWarehouseman = false,
  canRequestResource = false,
  summaryItems,
  onSpendResources,
  onRequestResourcesClick,
  submitLoading,
  quantityExceededId,
  onClearQuantityExceeded,
  historyItems = [],
  onOpenReturnModal,
  work,
  allSelected = false,
  toggleSelectAll,
}: ResourcesSectionProps) {
  const { categoriesAll } = useWorkCategoriesResourceList();
  const { unit: unitsList } = useUnits(tab);
  const { user } = useAuthStore();
  const isPTO = useMemo(
    () => (user?.roles ?? []).some((r) => String(r).toUpperCase() === "PTO"),
    [user?.roles],
  );
  const isACCOUNTANT = useMemo(
    () =>
      (user?.roles ?? []).some((r) => String(r).toUpperCase() === "ACCOUNTANT"),
    [user?.roles],
  );
  const isAdmin = useMemo(
    () => (user?.roles ?? []).some((r) => String(r).toUpperCase() === "ADMIN"),
    [user?.roles],
  );
  const categoryOptions = useMemo(
    () =>
      categoriesAll?.map((c: { name: string }) => ({
        value: c.name,
        label: c.name,
      })) ?? [],
    [categoriesAll],
  );
  const unitOptions = useMemo(
    () =>
      unitsList?.map((u: { code: string }) => ({
        label: u.code,
        value: u.code,
      })) ?? [],
    [unitsList],
  );

  const isArchived =
    currentStatus === "ARCHIVED" || work?.status === "ARCHIVED";
  const isFinished =
    currentStatus === "FINISHED" ||
    currentStatus === "COMPLETED" ||
    work?.status === "FINISHED" ||
    work?.status === "COMPLETED";
  const showCheckboxes =
    (isWarehouseman || isAdmin || canRequestResource) && !isFinished;
  const [showNewResourceForm, setShowNewResourceForm] = useState(false);
  useEffect(() => {
    if (!addResourcePopoverOpen) setShowNewResourceForm(false);
  }, [addResourcePopoverOpen]);

  // EditableCombobox pattern: dialog scroll ni to‘xtatib, popover ichida scroll ishlashi uchun
  useEffect(() => {
    if (!addResourcePopoverOpen) return;
    const dialog = document.querySelector('[role="dialog"]');
    if (dialog) (dialog as HTMLElement).style.overflow = "hidden";
    return () => {
      const d = document.querySelector('[role="dialog"]');
      if (d) (d as HTMLElement).style.overflow = "";
    };
  }, [addResourcePopoverOpen]);
  const canEditResources = isForeman || (!isArchived && !isFinished);
  const canEditQuantity = !isForeman && !isArchived && !isFinished;
  const inputFinishedClass = isFinished
    ? "text-black placeholder:text-black"
    : "";

  const handlePopoverScroll = useCallback(
    (e: React.UIEvent<HTMLDivElement>) => {
      if (!addResourceHasNextPage || addResourceIsFetchingNextPage) return;
      const el = e.currentTarget;
      if (el.scrollTop + el.clientHeight >= el.scrollHeight - 60) {
        addResourceFetchNextPage?.();
      }
    },
    [
      addResourceHasNextPage,
      addResourceIsFetchingNextPage,
      addResourceFetchNextPage,
    ],
  );

  const canShowQuantityInput =
    (canEditResources || isForeman || isWarehouseman || isAdmin) &&
    !isFinished &&
    !isArchived &&
    !isACCOUNTANT &&
    !isPTO &&
    (isWarehouseman ||
      isAdmin ||
      (work?.status !== "IN_PROGRESS" &&
        work?.status !== "FINISHED" &&
        work?.status !== "COMPLETED"));

  return (
    <div className="border rounded-lg overflow-hidden">
      <button
        type="button"
        onClick={() => onOpenChange(!open)}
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
          <div className="flex items-center justify-between gap-3 mb-3 flex-wrap">
            <div className="flex gap-2 bg-gray-100 rounded-full p-1">
              <button
                type="button"
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm ${
                  tab === "MATERIAL"
                    ? "bg-white shadow border"
                    : "text-gray-600 hover:text-gray-900"
                }`}
                onClick={() => onTabChange("MATERIAL")}
              >
                <Package size={16} /> Материал
              </button>
              <button
                type="button"
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm ${
                  tab === "INSTRUMENT"
                    ? "bg-white shadow border"
                    : "text-gray-600 hover:text-gray-900"
                }`}
                onClick={() => onTabChange("INSTRUMENT")}
              >
                <Wrench size={16} /> Инструмент
              </button>
              {/* Техника — hozircha kerak emas, keyinroq qayta ko'rib chiqamiz
              <button
                type="button"
                className={`flex items-center gap-2 px-4 py-2 rounded-full text-sm ${
                  tab === "TECHNIQUE"
                    ? "bg-white shadow border"
                    : "text-gray-600 hover:text-gray-900"
                }`}
                onClick={() => onTabChange("TECHNIQUE")}
              >
                <Truck size={16} /> Техника
              </button>
              */}
            </div>
            <div className="flex items-center gap-2">
              {onRequestResourcesClick && !isFinished && (
                <Button
                  type="button"
                  onClick={onRequestResourcesClick}
                  disabled={selectedIds.length === 0}
                  className={`flex items-center gap-2 justify-center h-9 ${
                    selectedIds.length > 0
                      ? "bg-orange-500 hover:bg-orange-600 text-white"
                      : "bg-gray-200 text-gray-600"
                  }`}
                >
                  <Package className="w-4 h-4" /> Ресурс сўраш (
                  {selectedIds.length})
                </Button>
              )}
              {canShowAddResource && buildingId != null && !isArchived && (
                <Popover
                  open={addResourcePopoverOpen}
                  onOpenChange={(open) =>
                    isWarehouseman && isFinished
                      ? undefined
                      : onAddResourcePopoverOpenChange(open)
                  }
                >
                  <PopoverTrigger asChild>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="h-8 bg-[#635bff] text-white"
                      disabled={isWarehouseman && isFinished}
                    >
                      <Plus size={14} className="mr-1" />
                      Ресурс қўшиш
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent
                    className="w-[340px] sm:w-[380px] md:w-[420px] lg:w-[480px] xl:w-[540px] 2xl:w-[700px] p-0 max-h-[360px] sm:max-h-[380px] md:max-h-[420px] lg:max-h-[460px] xl:max-h-[500px] 2xl:max-h-[540px]"
                    align="start"
                    onWheel={(e) => e.stopPropagation()}
                  >
                    <div className="flex flex-col max-h-[360px] sm:max-h-[380px] md:max-h-[420px] lg:max-h-[460px] xl:max-h-[500px] 2xl:max-h-[540px]">
                      <div className="p-2 border-b flex-shrink-0 bg-white z-10">
                        <Input
                          placeholder="Ресурсларни қидиринг..."
                          value={addResourceSearch}
                          onChange={(e) =>
                            onAddResourceSearchChange(e.target.value)
                          }
                          className={`h-9 ${inputFinishedClass}`}
                        />
                      </div>
                      <div
                        className="overflow-y-auto overflow-x-hidden max-h-[240px] sm:max-h-[260px] md:max-h-[300px] lg:max-h-[340px] xl:max-h-[380px] 2xl:max-h-[420px]"
                        onScroll={handlePopoverScroll}
                        style={{
                          minHeight: 0,
                          WebkitOverflowScrolling: "touch",
                        }}
                      >
                        <div className="p-2">
                          {addResourceListLoading && (
                            <div className="py-4 text-center text-sm text-gray-500">
                              Юкланмоқда...
                            </div>
                          )}
                          {addResourceListError && !addResourceListLoading && (
                            <div className="py-4 text-center text-sm text-red-600">
                              {addResourceListError}
                            </div>
                          )}
                          {!addResourceListLoading &&
                            !addResourceListError &&
                            filteredAddResources.length === 0 && (
                              <div className="py-4 text-center text-sm text-gray-500">
                                Топилмади
                              </div>
                            )}
                          {!addResourceListLoading &&
                            filteredAddResources.length > 0 &&
                            filteredAddResources.map((item) => {
                              const checked =
                                (addResourceQuantities[item.resourceTypeId] ??
                                  0) > 0;
                              return (
                                <label
                                  key={item.resourceTypeId}
                                  className="flex  items-center gap-3 py-2 px-2 rounded-md hover:bg-gray-100 cursor-pointer transition-colors"
                                >
                                  <input
                                    type="checkbox"
                                    checked={checked}
                                    onChange={(e) =>
                                      onAddResourceQuantitiesChange((prev) => ({
                                        ...prev,
                                        [item.resourceTypeId]: e.target.checked
                                          ? 1
                                          : 0,
                                      }))
                                    }
                                    className="size-4 rounded border-gray-300 text-[#635bff] focus:ring-[#635bff] cursor-pointer shrink-0"
                                  />
                                  <div
                                    className="flex-1 min-w-0"
                                    title={item.materialType}
                                  >
                                    <div className="text-sm font-medium truncate">
                                      {item.materialType || "—"} {" ("}
                                      {item.unit}
                                      {")"}
                                    </div>
                                    <div className="text-xs text-gray-500">
                                      {item.code} · Омборда:{" "}
                                      {formatNumber(item.amount)}
                                    </div>
                                  </div>
                                </label>
                              );
                            })}

                          {addResourceHasNextPage && (
                            <div className="py-2 text-center text-sm">
                              {addResourceIsFetchingNextPage ? (
                                <span className="text-gray-500">
                                  Юкланмоқда...
                                </span>
                              ) : null}
                            </div>
                          )}

                          {onAddNewResource &&
                            newResourceForm &&
                            onNewResourceFormChange && (
                              <div className="p-3 border-t mt-2 space-y-2 bg-gray-50/80 rounded-md">
                                {!showNewResourceForm ? (
                                  <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    className="w-full bg-[#635bff] text-white"
                                    onClick={() => setShowNewResourceForm(true)}
                                  >
                                    Янги ресурс қўшиш
                                  </Button>
                                ) : (
                                  <>
                                    <div className="flex items-center justify-between">
                                      <span className="text-xs font-semibold text-gray-700 uppercase tracking-wider">
                                        Янги ресурс (мавжуд эмас)
                                      </span>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setShowNewResourceForm(false)
                                        }
                                        className="text-gray-500 hover:text-gray-700 text-sm"
                                        aria-label="Ёпиш"
                                      >
                                        Ёпиш
                                      </button>
                                    </div>
                                    <div className="grid grid-cols-2 gap-2">
                                      <Input
                                        placeholder="Номи"
                                        value={newResourceForm.name}
                                        onChange={(e) =>
                                          onNewResourceFormChange({
                                            name: e.target.value,
                                          })
                                        }
                                        className="h-8 text-sm"
                                      />
                                      <Input
                                        placeholder="Код"
                                        value={newResourceForm.code}
                                        maxLength={30}
                                        minLength={2}
                                        onChange={(e) =>
                                          onNewResourceFormChange({
                                            code: e.target.value,
                                          })
                                        }
                                        className="h-8 text-sm"
                                      />
                                      <EditableCombobox
                                        value={newResourceForm.category}
                                        options={categoryOptions}
                                        onChange={(val) =>
                                          onNewResourceFormChange({
                                            category: val,
                                          })
                                        }
                                        placeholder="Категория танланг"
                                        searchPlaceholder="Категория қидириш..."
                                        emptyMessage="Категория топилмади"
                                        allowCustomValue={true}
                                      />
                                      <EditableCombobox
                                        value={newResourceForm.unit}
                                        options={unitOptions}
                                        onChange={(val) =>
                                          onNewResourceFormChange({ unit: val })
                                        }
                                        placeholder="Бирлик танланг"
                                        searchPlaceholder="Бирлик қидириш..."
                                        emptyMessage="Бирлик топилмади"
                                        allowCustomValue={true}
                                      />
                                    </div>
                                    <div className="flex gap-2">
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        onClick={() =>
                                          setShowNewResourceForm(false)
                                        }
                                      >
                                        Бекор қилиш
                                      </Button>
                                      <Button
                                        type="button"
                                        variant="outline"
                                        size="sm"
                                        className="bg-[#635bff] text-white"
                                        disabled={
                                          newResourceCreating ||
                                          !newResourceForm.name?.trim() ||
                                          !newResourceForm.code?.trim() ||
                                          !newResourceForm.unit?.trim()
                                        }
                                        onClick={() =>
                                          onAddNewResource({
                                            ...newResourceForm,
                                            type: tab,
                                          })
                                        }
                                      >
                                        {newResourceCreating
                                          ? "Юкланмоқда..."
                                          : "Янги ресурсни қўшиш"}
                                      </Button>
                                    </div>
                                    {newResourceIdsForPlan.length > 0 && (
                                      <p className="text-xs text-gray-500">
                                        Режага қўшилди:{" "}
                                        {newResourceIdsForPlan.length} та
                                      </p>
                                    )}
                                  </>
                                )}
                              </div>
                            )}
                        </div>
                      </div>
                      <div className="flex-none p-2 border-t flex justify-end gap-2 bg-white">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => onAddResourcePopoverOpenChange(false)}
                          disabled={addResourceSubmitLoading}
                        >
                          Бекор қилиш
                        </Button>
                        <Button
                          type="button"
                          size="sm"
                          className="bg-[#635bff] text-white"
                          onClick={onAddResourcesFromPopover}
                          disabled={
                            addResourceSubmitLoading ||
                            (Object.values(addResourceQuantities).every(
                              (q) => !q || q <= 0,
                            ) &&
                              newResourceIdsForPlan.length === 0)
                          }
                        >
                          {addResourceSubmitLoading ? "Юкланмоқда..." : "Қўшиш"}
                        </Button>
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>
              )}
            </div>
          </div>

          <div className="border rounded-xl overflow-hidden">
            <div className="flex items-center justify-end px-4 py-2 bg-gray-50 border-b">
              <span className="text-sm text-gray-600">Жами: {total}</span>
            </div>
            <div className="max-h-[380px] overflow-auto">
              <table className="w-full border-collapse text-sm">
                <thead className="sticky top-0 bg-gray-100 border-b z-10">
                  <tr>
                    {showCheckboxes && (
                      <th className="w-10 py-2 px-2 border-b text-center">
                        <input
                          type="checkbox"
                          checked={allSelected}
                          onChange={() => {
                            if (!(isArchived || isFinished)) {
                              toggleSelectAll?.();
                            }
                          }}
                          disabled={
                            isArchived || isFinished || items.length === 0
                          }
                          className="size-4 cursor-pointer rounded border-gray-300 text-[#635bff] focus:ring-[#635bff] disabled:opacity-50 disabled:cursor-not-allowed"
                        />
                        <span className="sr-only">Танlash</span>
                      </th>
                    )}
                    <th className="text-left py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                      Номи
                    </th>
                    {onOpenReturnModal ? (
                      <th className="text-left py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                        Қайтариш
                      </th>
                    ) : (
                      <th className="text-left py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                        Код
                      </th>
                    )}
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
                          Смета фарқи
                        </th>
                      </>
                    )}
                    {tab === "TECHNIQUE" && (
                      <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                        Бирлик нарх (база)
                      </th>
                    )}
                    {canShowQuantityInput && (
                      <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap min-w-[90px]">
                        Миқдор
                      </th>
                    )}
                    {tab === "TECHNIQUE" && (canEditResources || isForeman) && (
                      <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap min-w-[90px]">
                        Бирлик нарх (киритиш)
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody>
                  {resourcesLoading && (
                    <tr>
                      <td
                        colSpan={15}
                        className="px-4 py-8 text-center text-gray-500 text-sm"
                      >
                        Юкланмоқда...
                      </td>
                    </tr>
                  )}
                  {!resourcesLoading && resourcesError && (
                    <tr>
                      <td
                        colSpan={15}
                        className="px-4 py-8 text-center text-red-600 text-sm"
                      >
                        {resourcesError}
                      </td>
                    </tr>
                  )}
                  {!resourcesLoading &&
                    !resourcesError &&
                    items.length === 0 && (
                      <tr>
                        <td
                          colSpan={15}
                          className="px-4 py-8 text-center text-gray-500 text-sm"
                        >
                          Маълумот топилмади
                        </td>
                      </tr>
                    )}
                  {!resourcesLoading &&
                    !resourcesError &&
                    items.length > 0 &&
                    items.map((item) => {
                      const checked = selectedIds.includes(item.resourceTypeId);
                      const qtyRaw = quantities[item.resourceTypeId] ?? 0;
                      const qty =
                        typeof qtyRaw === "number"
                          ? Number(qtyRaw.toFixed(3))
                          : qtyRaw;
                      const warehouseAmount = Number(item?.amount) ?? 0;
                      // Asosiy disable holati: status bo'yicha (архив/якунланган)
                      const isBaseDisabled =
                        isArchived || (!isForeman && isFinished);
                      // Миқдор input учун disable: status bo'yicha yoki Омборда = 0 (tab != TECHNIQUE)
                      const isQuantityDisabled =
                        isBaseDisabled ||
                        (tab !== "TECHNIQUE" && warehouseAmount === 0);
                      // Qator styling: faqat status bo'yicha disable (Омборда=0 bo'lganda disable emas)
                      const isDisabled = isBaseDisabled;
                      const isCheckboxDisabled = showCheckboxes
                        ? isArchived || isFinished
                        : isBaseDisabled;
                      const remaining =
                        (Number(item?.planAmount) ?? 0) -
                        (Number(item?.usedAmount) ?? 0);
                      const isQuantityExceeded =
                        quantityExceededId === item.resourceTypeId;

                      const handleQtyChange = (value: number | undefined) => {
                        if (!isQuantityDisabled) {
                          const formattedValue =
                            typeof value === "number"
                              ? Number(value.toFixed(3))
                              : (value ?? 0);
                          updateQuantity(item.resourceTypeId, formattedValue);
                          const effectiveQty =
                            isWarehouseman &&
                            tab !== "TECHNIQUE" &&
                            warehouseAmount >= 0 &&
                            formattedValue > warehouseAmount
                              ? warehouseAmount
                              : formattedValue;
                          if (effectiveQty > 0) {
                            ensureItemInSummary?.(
                              item.resourceTypeId,
                              item,
                              tab,
                            );
                          } else {
                            removeItemFromSummary?.(item.resourceTypeId);
                          }
                        }
                      };

                      const name = getDisplayName(item.materialType) || "—";
                      const nameDisplay =
                        name.length > 15 ? `${name.slice(0, 15)}…` : name;

                      return (
                        <tr
                          key={`${item.resourceTypeId}-${item.code}`}
                          className={`border-b border-gray-100 ${
                            checked ? "bg-blue-50/40" : "hover:bg-gray-50/50"
                          }`}
                        >
                          {showCheckboxes && (
                            <td className="w-10 py-1.5 px-2 align-middle text-center">
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() =>
                                  !isCheckboxDisabled &&
                                  toggleSelect(item.resourceTypeId, item)
                                }
                                onClick={(e) => e.stopPropagation()}
                                disabled={isCheckboxDisabled}
                                className="size-4 cursor-pointer rounded border-gray-300 text-[#635bff] focus:ring-[#635bff] disabled:opacity-50 disabled:cursor-not-allowed"
                                aria-label={nameDisplay}
                              />
                            </td>
                          )}
                          <td
                            className="py-1.5 px-2 text-gray-900 whitespace-nowrap max-w-[150px] cursor-pointer"
                            title={item.materialType || ""}
                            onClick={() =>
                              showCheckboxes &&
                              !isCheckboxDisabled &&
                              toggleSelect(item.resourceTypeId, item)
                            }
                          >
                            {nameDisplay}
                          </td>
                          {onOpenReturnModal ? (
                            <td className="py-1.5 px-2 text-gray-600 whitespace-nowrap align-middle text-center">
                              {(() => {
                                const rowHistory = (historyItems ?? []).filter(
                                  (h) =>
                                    h.resourceTypeId === item.resourceTypeId,
                                );
                                if (rowHistory.length === 0) {
                                  return (
                                    <span className="text-gray-400 text-xs">
                                      —
                                    </span>
                                  );
                                }
                                const first = {
                                  ...rowHistory[0],
                                  usedAmount: item.usedAmount || 0,
                                };
                                const usedAmountZero =
                                  (item.usedAmount ?? 0) <= 0;
                                const returnDisabled =
                                  isFinished || usedAmountZero;
                                return (
                                  <button
                                    type="button"
                                    disabled={returnDisabled}
                                    onClick={() =>
                                      !returnDisabled &&
                                      onOpenReturnModal(first)
                                    }
                                    className={`flex items-center justify-center w-full text-xs ${
                                      returnDisabled
                                        ? "text-gray-400 cursor-not-allowed opacity-60"
                                        : "text-blue-600 hover:text-blue-700 hover:underline"
                                    }`}
                                    title={
                                      returnDisabled
                                        ? usedAmountZero
                                          ? "Ишлатилган миқдор 0"
                                          : undefined
                                        : `Қайтариб олиш ${formatNumber(first.amount)} ${first.unit}`
                                    }
                                  >
                                    <Undo2 size={14} />
                                  </button>
                                );
                              })()}
                            </td>
                          ) : (
                            <td className="py-1.5 px-2 text-gray-600 whitespace-nowrap">
                              {item.code || "—"}
                            </td>
                          )}
                          <td className="py-1.5 px-2 text-gray-600 whitespace-nowrap">
                            {item.unit || "—"}
                          </td>
                          {tab !== "TECHNIQUE" && (
                            <>
                              <td
                                className={`py-1.5 px-2 text-right whitespace-nowrap ${
                                  warehouseAmount === 0
                                    ? "text-red-500"
                                    : "text-gray-700"
                                }`}
                              >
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
                          {canShowQuantityInput && (
                            <td className="py-1 px-2">
                              {canEditQuantity || isWarehouseman ? (
                                <>
                                  <FormattedNumberInput
                                    value={
                                      typeof qty === "number"
                                        ? Number(qty.toFixed(3))
                                        : qty
                                    }
                                    onChange={handleQtyChange}
                                    disabled={isQuantityDisabled}
                                    className={`h-8 text-right w-full min-w-[70px] ${inputFinishedClass} ${
                                      isQuantityExceeded
                                        ? "border-2 border-red-500 focus-visible:ring-red-500"
                                        : ""
                                    }`}
                                    allowDecimals
                                    emptyWhenZero
                                    fractionDigits={3}
                                    inputProps={{
                                      onBlur: () => onClearQuantityExceeded?.(),
                                    }}
                                  />
                                  {isQuantityExceeded && (
                                    <p className="text-xs text-red-600 mt-0.5">
                                      Омбордадан ошмаслиги керак (макс:{" "}
                                      {formatNumber(warehouseAmount)})
                                    </p>
                                  )}
                                </>
                              ) : (
                                <span className="text-sm text-gray-700">
                                  {formatNumber(qty)}
                                </span>
                              )}
                            </td>
                          )}
                          {tab === "TECHNIQUE" &&
                            (canEditResources || isForeman) && (
                              <td className="py-1 px-2">
                                {canEditQuantity ? (
                                  <FormattedNumberInput
                                    value={
                                      unitPrices?.[item.resourceTypeId] ??
                                      item.price ??
                                      0
                                    }
                                    onChange={(value) => {
                                      if (!isDisabled) {
                                        updateUnitPrice(
                                          item.resourceTypeId,
                                          value,
                                        );
                                      }
                                    }}
                                    disabled={isDisabled}
                                    className={`h-8 text-right w-full min-w-[70px] ${inputFinishedClass}`}
                                    allowDecimals
                                    emptyWhenZero
                                    placeholder="0"
                                  />
                                ) : (
                                  <span className="text-sm text-gray-700">
                                    {formatNumber(
                                      unitPrices?.[item.resourceTypeId] ??
                                        item.price ??
                                        0,
                                    )}
                                  </span>
                                )}
                              </td>
                            )}
                        </tr>
                      );
                    })}
                </tbody>
              </table>
            </div>
          </div>

          {(() => {
            const displaySummaryItems = summaryItems.filter(
              (item) => (quantities[item.resourceTypeId] ?? 0) > 0,
            );
            if (displaySummaryItems.length === 0) return null;

            // WAREHOUSEMAN / ADMIN: faqat board ustunidagi Жараёнда / Кутилмоқда
            // (IN_PROGRESS / PENDING) ishlar uchun ko'rsatamiz.
            if (isWarehouseman || isAdmin) {
              const columnStatus = work?.status;
              if (columnStatus === "FINISHED" || columnStatus === "ARCHIVED") {
                return null;
              }
            } else if (isForeman) {
              // Foreman uchun umuman ko'rsatilmayди
              return null;
            }

            return (
              <div className="border rounded-xl bg-gray-50 p-4 mt-4">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-semibold text-gray-700">
                    Танланган ресурслар
                  </span>
                  <span className="text-xs text-gray-500">
                    {displaySummaryItems.length} та
                  </span>
                </div>
                <div className="space-y-2 max-h-[120px] overflow-y-auto">
                  {displaySummaryItems.map((item) => {
                    const qty = quantities[item.resourceTypeId] ?? 0;
                    return (
                      <div
                        key={item.resourceTypeId}
                        className="flex items-center justify-between text-sm bg-white px-3 py-2 rounded border"
                      >
                        <span className="font-medium truncate max-w-[200px]">
                          {getDisplayName(item.materialType) || "—"}
                        </span>
                        <span className="text-gray-600">
                          {formatNumberWithDecimals(qty)} {item.unit || ""}
                        </span>
                      </div>
                    );
                  })}
                </div>
                <div className="mt-4 flex justify-end">
                  <Button
                    type="button"
                    onClick={onSpendResources}
                    disabled={submitLoading}
                    className="bg-[#635bff] hover:bg-[#5548d9] text-white"
                  >
                    {submitLoading ? "Юкланмоқда..." : "Ресурсни сарфлаш"}
                  </Button>
                </div>
              </div>
            );
          })()}
        </div>
      )}
    </div>
  );
});
