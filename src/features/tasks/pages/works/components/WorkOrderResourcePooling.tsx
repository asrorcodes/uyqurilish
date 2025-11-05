import React from "react";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Search, Package, Wrench, Truck, X } from "lucide-react";
import {
  useWorkOrderResourcePooling,
  type WorkOrderResourceItem,
} from "./hooks/useWorkOrderResourcePooling";

type WorkOrderResourcePoolingProps = {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  onSave?: (payload: {
    materials: WorkOrderResourceItem[];
    instruments: WorkOrderResourceItem[];
    techniques: WorkOrderResourceItem[];
  }) => void;
  requiredWorkId?: number;
};

const WorkOrderResourcePooling = ({
  open,
  onOpenChange,
  onSave,
  requiredWorkId,
}: WorkOrderResourcePoolingProps) => {
  const {
    tab,
    search,
    page,
    size,
    loading,
    error,
    items,
    total,
    selectedIds,
    quantities,
    unitPrices,
    allSelected,
    setTab,
    setSearch,
    setPage,
    toggleSelect,
    toggleSelectAll,
    updateQuantity,
    updateUnitPrice,
    getAllSelectedItems,
  } = useWorkOrderResourcePooling({ open, requiredWorkId });

  // Display values for grouped quantity inputs
  const [displayQuantities, setDisplayQuantities] = React.useState<
    Record<number, string>
  >({});
  // Display values for unit price inputs (TECHNIQUE tab)
  const [displayUnitPrices, setDisplayUnitPrices] = React.useState<
    Record<number, string>
  >({});
  const groupInt = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  const fmtDisplay = (raw: string | number) => {
    const str = String(raw ?? "");
    if (!str) return "";
    const cleaned = str.replace(/[^0-9.,\s]/g, "").replace(/\s+/g, "");
    const norm = cleaned.replace(/,/g, ".");
    const [i, d = ""] = norm.split(".");
    const gi = groupInt(i.replace(/[^0-9]/g, ""));
    return d ? `${gi}.${d}` : gi;
  };
  const parseNum = (raw: string) => {
    if (!raw) return 0;
    const norm = raw
      .replace(/\s+/g, "")
      .replace(/,/g, ".")
      .replace(/[^0-9.]/g, "");
    const n = Number(norm);
    return isNaN(n) ? 0 : n;
  };

  const handleSave = () => {
    const allSelected = getAllSelectedItems();
    // Group by type
    const materials = allSelected
      .filter((item) => item.tab === "MATERIAL")
      .map(({ tab, ...item }) => item); // Remove tab from returned items
    const instruments = allSelected
      .filter((item) => item.tab === "INSTRUMENT")
      .map(({ tab, ...item }) => item); // Remove tab from returned items
    const techniques = allSelected
      .filter((item) => item.tab === "TECHNIQUE")
      .map(({ tab, ...item }) => item); // Remove tab from returned items

    // Return all types in one call
    onSave?.({ materials, instruments, techniques });
    onOpenChange?.(false);
  };

  const getDisplayName = (name: string, max = 28) => {
    if (!name) return "-";
    return name.length > max ? name.slice(0, max) + "…" : name;
  };

  // Get all selected items for summary
  const summaryItems = getAllSelectedItems();
  const totalAmount = summaryItems.reduce((sum, item) => {
    const qty = quantities[item.resourceTypeId] ?? 0;
    const price = item.price || 0;
    return sum + qty * price;
  }, 0);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl">
            Ресурсларни бириктириш
          </AlertDialogTitle>
          <AlertDialogDescription>
            Ишга ишлатиладиган ресурсларни танланг.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {/* Tabs + Search */}
        <div className="flex items-center gap-3 mb-3">
          <div className="flex gap-2 bg-gray-100 rounded-full p-1">
            <button
              className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                tab === "MATERIAL" ? "bg-white shadow border" : "text-gray-600"
              }`}
              onClick={() => setTab("MATERIAL")}
            >
              <Package size={16} /> Материал
            </button>
            <button
              className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                tab === "INSTRUMENT"
                  ? "bg-white shadow border"
                  : "text-gray-600"
              }`}
              onClick={() => setTab("INSTRUMENT")}
            >
              <Wrench size={16} /> Инструмент
            </button>
            <button
              className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                tab === "TECHNIQUE"
                  ? "bg-white shadow border"
                  : "text-gray-600"
              }`}
              onClick={() => setTab("TECHNIQUE")}
            >
              <Truck size={16} /> Техника
            </button>
          </div>
          <div className="relative flex-1">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={16}
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              type="search"
              placeholder="Ресурсларни қидиринг..."
              className="pl-9 h-10"
            />
          </div>
        </div>

        {/* List */}
        <div className="border rounded-xl overflow-hidden">
          <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleSelectAll}
              />
              <span className="text-sm text-gray-600">
                Саҳифадаги ҳаммасини танлаш
              </span>
            </div>
            <div className="text-sm text-gray-600">Жами: {total}</div>
          </div>

          <div className="max-h-[380px] overflow-auto divide-y">
            {loading && (
              <div className="p-10 text-center text-gray-500">
                Юкланмоқда...
              </div>
            )}
            {error && !loading && (
              <div className="p-10 text-center text-red-600">{error}</div>
            )}
            {!loading && !error && items.length === 0 && (
              <div className="p-10 text-center text-gray-500">
                Маълумот топилмади
              </div>
            )}

            {!loading &&
              !error &&
              items.map((item) => {
                const checked = selectedIds.includes(item.resourceTypeId);
                const qty = quantities[item.resourceTypeId] ?? 0;
                // TECHNIQUE tabida omborda tekshirilmaydi, faqat birlik narx bo'ladi
                const isDisabled = tab === "TECHNIQUE" ? false : item.amount === 0;

                return (
                  <div
                    key={`${item.resourceTypeId}-${item.code}`}
                    className={`px-4 py-3 rounded-md transition ${
                      checked
                        ? "bg-blue-50/40"
                        : isDisabled
                        ? "bg-gray-100 cursor-not-allowed opacity-60"
                        : "hover:bg-gray-50"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* ✅ Checkbox disable bo'ladi */}
                      <input
                        className="mt-1"
                        type="checkbox"
                        checked={checked}
                        disabled={isDisabled}
                        onChange={() =>
                          !isDisabled && toggleSelect(item.resourceTypeId, item)
                        }
                      />

                      {/* Image yoki fallback */}
                      {item.url ? (
                        <img
                          src={item.url}
                          alt={item.materialType}
                          className="w-12 h-12 rounded-md object-cover border"
                          onError={(e) => {
                            // @ts-ignore
                            e.currentTarget.style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="w-12 h-12 rounded-md bg-gray-100 border flex items-center justify-center text-xs text-gray-400">
                          {item.materialType?.[0] || "—"}
                        </div>
                      )}

                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <div
                            className="font-semibold truncate"
                            title={item.materialType}
                          >
                            {getDisplayName(item.materialType)}
                          </div>
                          <span className="text-xs bg-gray-100 border rounded px-2 py-0.5">
                            {item.unit || "-"}
                          </span>
                          <span className="text-xs text-gray-500">
                            {item.code}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-sm mt-1">
                          {tab !== "TECHNIQUE" && (
                            <span className="text-blue-600 font-medium">
                              Омборда: {item?.amount || 0}
                            </span>
                          )}
                          {tab === "TECHNIQUE" && (
                            <span className="text-blue-600 font-medium">
                              Бирлик нарх: {item?.price?.toLocaleString() || 0}
                            </span>
                          )}
                          <span className="text-gray-500">
                            • Режада: {Number(item?.planAmount || 0).toFixed(2)}
                          </span>
                          <span className="text-gray-500">
                            • Ишлатилган: {item?.usedAmount || 0}
                          </span>
                        </div>
                      </div>

                      {/* ✅ Input ham disable bo'ladi */}
                      {tab === "TECHNIQUE" ? (
                        <div className="flex items-end gap-3">
                          <div className="w-[120px]">
                            <div className="text-xs text-gray-500 mb-1">Миқдор</div>
                            <Input
                              type="text"
                              inputMode="decimal"
                              disabled={isDisabled}
                              value={
                                displayQuantities[item.resourceTypeId] ??
                                (qty ? fmtDisplay(qty) : "")
                              }
                              onChange={(e) => {
                                if (isDisabled) return;
                                const display = fmtDisplay(e.target.value);
                                setDisplayQuantities((prev) => ({
                                  ...prev,
                                  [item.resourceTypeId]: display,
                                }));
                                updateQuantity(
                                  item.resourceTypeId,
                                  parseNum(display)
                                );
                              }}
                              onBlur={() => {
                                const val = quantities[item.resourceTypeId] ?? 0;
                                setDisplayQuantities((prev) => ({
                                  ...prev,
                                  [item.resourceTypeId]:
                                    val > 0 ? fmtDisplay(val) : "",
                                }));
                              }}
                              className="h-9 text-right"
                            />
                          </div>
                          <div className="w-[160px]">
                            <div className="text-xs text-gray-500 mb-1">Бирлик нарх</div>
                            <Input
                              type="text"
                              inputMode="decimal"
                              disabled={isDisabled}
                              value={
                                displayUnitPrices[item.resourceTypeId] ??
                                (unitPrices[item.resourceTypeId]
                                  ? fmtDisplay(unitPrices[item.resourceTypeId])
                                  : (item.price ? fmtDisplay(item.price) : ""))
                              }
                              onChange={(e) => {
                                if (isDisabled) return;
                                const display = fmtDisplay(e.target.value);
                                setDisplayUnitPrices((prev) => ({
                                  ...prev,
                                  [item.resourceTypeId]: display,
                                }));
                                updateUnitPrice(
                                  item.resourceTypeId,
                                  parseNum(display)
                                );
                              }}
                              onBlur={() => {
                                const val = unitPrices[item.resourceTypeId] ?? item.price ?? 0;
                                setDisplayUnitPrices((prev) => ({
                                  ...prev,
                                  [item.resourceTypeId]:
                                    val > 0 ? fmtDisplay(val) : "",
                                }));
                              }}
                              className="h-9 text-right"
                              placeholder="0"
                            />
                          </div>
                        </div>
                      ) : (
                        <div className="w-[160px]">
                          <div className="text-xs text-gray-500 mb-1">Миқдор</div>
                          <Input
                            type="text"
                            inputMode="decimal"
                            disabled={isDisabled}
                            value={
                              displayQuantities[item.resourceTypeId] ??
                              (qty ? fmtDisplay(qty) : "")
                            }
                            onChange={(e) => {
                              if (isDisabled) return; // agar 0 bo'lsa input ishlamasin
                              const display = fmtDisplay(e.target.value);
                              setDisplayQuantities((prev) => ({
                                ...prev,
                                [item.resourceTypeId]: display,
                              }));
                              updateQuantity(
                                item.resourceTypeId,
                                parseNum(display)
                              );
                            }}
                            onBlur={() => {
                              const val = quantities[item.resourceTypeId] ?? 0;
                              setDisplayQuantities((prev) => ({
                                ...prev,
                                [item.resourceTypeId]:
                                  val > 0 ? fmtDisplay(val) : "",
                              }));
                            }}
                            className="h-9 text-right"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-t">
            <div className="text-sm text-gray-600">
              {page * size + 1}-{Math.min((page + 1) * size, total)} / {total}
            </div>
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={() => setPage((p) => Math.max(0, p - 1))}
                disabled={page === 0}
              >
                Олдинги
              </Button>
              <Button
                variant="outline"
                onClick={() =>
                  setPage((p) => ((p + 1) * size < total ? p + 1 : p))
                }
                disabled={(page + 1) * size >= total}
              >
                Кейинги
              </Button>
            </div>
          </div>
        </div>

        {/* Selected Items Summary */}
        {summaryItems.length > 0 && (
          <div className="border rounded-xl bg-gray-50 p-4 mt-4">
            <div className="text-sm font-semibold mb-3 text-gray-700">
              Танланган ресурслар:
            </div>
            <div className="space-y-2 max-h-[120px] overflow-y-auto">
              {summaryItems.map((item) => {
                const qty = quantities[item.resourceTypeId] ?? 0;
                const price = item.price || 0;
                const totalPrice = qty * price;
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
                        {qty} {item.unit || "дона"}
                      </span>
                      <span className="text-gray-400">×</span>
                      <span className="text-gray-500">
                        {price.toLocaleString()} {item.moneyType || "сўм"}
                      </span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-blue-600">
                        = {totalPrice.toLocaleString()}{" "}
                        {item.moneyType || "сўм"}
                      </span>
                      <button
                        onClick={() => toggleSelect(item.resourceTypeId, item)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700"
                        title="Ўчириш"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-3 pt-3 border-t flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Жами:</span>
              <span className="text-lg font-bold text-blue-600">
                {totalAmount.toLocaleString()} сўм
              </span>
            </div>
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
          <Button onClick={handleSave} disabled={summaryItems.length === 0}>
            Сақлаш ({summaryItems.length} та ресурс)
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default WorkOrderResourcePooling;

