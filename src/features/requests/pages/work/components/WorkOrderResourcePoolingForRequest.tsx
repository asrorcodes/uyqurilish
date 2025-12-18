import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Search, Package, Wrench, Truck, X } from 'lucide-react';
import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';
import {
  useWorkOrderResourcePoolingForRequest,
  type WorkOrderResourceItemForRequest,
} from '../hooks/useWorkOrderResourcePoolingForRequest';

type WorkOrderResourcePoolingForRequestProps = {
  open: boolean;
  onOpenChange?: (open: boolean) => void;
  onSave?: (payload: {
    materials: WorkOrderResourceItemForRequest[];
    instruments: WorkOrderResourceItemForRequest[];
    techniques: WorkOrderResourceItemForRequest[];
  }) => void;
  workName?: string;
  /** Tanlangan obyekt ID (resources/selections uchun filter) */
  buildingId?: number;
  maxWidth?: string;
};

const WorkOrderResourcePoolingForRequest = ({
  open,
  onOpenChange,
  onSave,
  workName,
  buildingId,
  maxWidth = 'max-w-4xl',
}: WorkOrderResourcePoolingForRequestProps) => {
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
    setTab,
    setSearch,
    setPage,
    setSize,
    toggleSelect,
    updateQuantity,
    updateUnitPrice,
    getAllSelectedItems,
  } = useWorkOrderResourcePoolingForRequest({ open, buildingId });

  // Format number with all decimal places
  const formatNumberWithDecimals = (value: number) => {
    const num = Number(value || 0);
    // Barcha decimal sonlarni ko'rsatish uchun
    const parts = num.toString().split('.');
    const integerPart = parts[0];
    const decimalPart = parts[1] || '';

    // Integer qismni formatlash (3 xonali guruhlar)
    const formattedInteger = parseInt(integerPart, 10).toLocaleString('uz-UZ');

    // Agar decimal qism bo'lsa, uni qo'shish
    return decimalPart
      ? `${formattedInteger}.${decimalPart}`
      : formattedInteger;
  };

  const handleSave = () => {
    const allSelected = getAllSelectedItems();
    // Group by type
    const materials = allSelected
      .filter(
        (item: WorkOrderResourceItemForRequest & { tab?: string }) =>
          item.tab === 'MATERIAL'
      )
      .map(
        ({
          tab,
          ...item
        }: WorkOrderResourceItemForRequest & { tab?: string }) => item
      ); // Remove tab from returned items
    const instruments = allSelected
      .filter(
        (item: WorkOrderResourceItemForRequest & { tab?: string }) =>
          item.tab === 'INSTRUMENT'
      )
      .map(
        ({
          tab,
          ...item
        }: WorkOrderResourceItemForRequest & { tab?: string }) => item
      ); // Remove tab from returned items
    const techniques = allSelected
      .filter(
        (item: WorkOrderResourceItemForRequest & { tab?: string }) =>
          item.tab === 'TECHNIQUE'
      )
      .map(
        ({
          tab,
          ...item
        }: WorkOrderResourceItemForRequest & { tab?: string }) => item
      ); // Remove tab from returned items

    // Return all types in one call
    onSave?.({ materials, instruments, techniques });
    onOpenChange?.(false);
  };

  const getDisplayName = (name: string, max = 15) => {
    if (!name) return '-';
    return name.length > max ? name.slice(0, max) + '…' : name;
  };

  // Get all selected items for summary
  const summaryItems = getAllSelectedItems();
  const totalAmount = summaryItems.reduce(
    (sum: number, item: WorkOrderResourceItemForRequest) => {
      const qty = quantities[item.resourceTypeId] ?? 0;
      const price = item.price || 0;
      return sum + qty * price;
    },
    0
  );

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className={`${maxWidth} max-h-[90vh] overflow-y-auto`}>
        <AlertDialogHeader>
          <AlertDialogTitle className="text-xl">
            Ресурсларни бириктириш
          </AlertDialogTitle>
          <AlertDialogDescription>
            {workName && (
              <div className="text-sm font-medium text-gray-700 mb-1">
                Иш: <span className="text-blue-600">{workName}</span>
              </div>
            )}
            Ишга ишлатиладиган ресурсларни танланг.
          </AlertDialogDescription>
        </AlertDialogHeader>

        {/* Tabs + Search */}
        <div className="flex items-center gap-3 mb-3">
          <div className="flex gap-2 bg-gray-100 rounded-full p-1">
            <button
              className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                tab === 'MATERIAL' ? 'bg-white shadow border' : 'text-gray-600'
              }`}
              onClick={() => setTab('MATERIAL')}
            >
              <Package size={16} /> Материал
            </button>
            <button
              className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                tab === 'INSTRUMENT'
                  ? 'bg-white shadow border'
                  : 'text-gray-600'
              }`}
              onClick={() => setTab('INSTRUMENT')}
            >
              <Wrench size={16} /> Инструмент
            </button>
            <button
              className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                tab === 'TECHNIQUE' ? 'bg-white shadow border' : 'text-gray-600'
              }`}
              onClick={() => setTab('TECHNIQUE')}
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
            {/* <div className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={toggleSelectAll}
              />
              <span className="text-sm text-gray-600">
                Саҳифадаги ҳаммасини танлаш
              </span>
            </div> */}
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
              items.map(
                (item: WorkOrderResourceItemForRequest, index: number) => {
                  const checked = selectedIds.includes(item.resourceTypeId);
                  const qty = quantities[item.resourceTypeId] ?? 0;
                  // TECHNIQUE tabida omborda tekshirilmaydi, faqat birlik narx bo'ladi
                  const isDisabled =
                    tab === 'TECHNIQUE' ? false : item.amount === 0;

                  return (
                    <div
                      key={`${item.resourceTypeId}-${item.code}-${index}`}
                      className={`px-4 py-3 rounded-md transition ${
                        checked
                          ? 'bg-blue-50/40'
                          : isDisabled
                          ? 'bg-gray-100 cursor-not-allowed opacity-60'
                          : 'hover:bg-gray-50'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {/* ✅ Checkbox disable bo'ladi */}
                        {/* <input
                        className="mt-1"
                        type="checkbox"
                        checked={checked}
                        disabled={isDisabled}
                        onChange={() =>
                          !isDisabled && toggleSelect(item.resourceTypeId, item)
                        }
                      /> */}

                        {/* Image yoki fallback */}
                        {item.url ? (
                          <img
                            src={item.url}
                            alt={item.name || item.materialType}
                            className="w-12 h-12 rounded-md object-cover border"
                            onError={(e) => {
                              // @ts-ignore
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        ) : (
                          <div className="w-12 h-12 rounded-md bg-gray-100 border flex items-center justify-center text-xs text-gray-400">
                            {(item.name || item.materialType || '—')
                              .toString()
                              .charAt(0) || '—'}
                          </div>
                        )}

                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <div
                              className="font-semibold truncate"
                              title={item.name || item.materialType}
                            >
                              {getDisplayName(
                                item.name || item.materialType || '-'
                              )}
                            </div>
                            <span className="text-xs bg-gray-100 border rounded px-2 py-0.5">
                              {item.unit || '-'}
                            </span>
                            <span className="text-xs text-gray-500">
                              {item.code}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-sm mt-1">
                            {tab !== 'TECHNIQUE' && (
                              <span className="text-blue-600 font-medium">
                                Омборда:{' '}
                                {item?.amount.toLocaleString('en-US', {
                                  minimumFractionDigits: 0,
                                  maximumFractionDigits: 3,
                                }) || 0}
                              </span>
                            )}
                            {tab === 'TECHNIQUE' && (
                              <span className="text-blue-600 font-medium">
                                Бирлик нарх:{' '}
                                {item?.price?.toLocaleString('en-US', {
                                  minimumFractionDigits: 0,
                                  maximumFractionDigits: 3,
                                }) || 0}
                              </span>
                            )}
                            {/* <span className="text-gray-500">
                            • Режада: {Number(item?.planAmount || 0).toFixed(2)}
                          </span>
                          <span className="text-gray-500">
                            • Ишлатилган: {item?.usedAmount || 0}
                          </span> */}
                          </div>
                        </div>

                        {/* ✅ Input ham disable bo'ladi */}
                        {tab === 'TECHNIQUE' ? (
                          <div className="flex items-end gap-3">
                            <div className="w-[80px]">
                              <div className="text-xs text-gray-500 mb-1">
                                Миқдор
                              </div>
                              <FormattedNumberInput
                                value={qty}
                                onChange={(value) => {
                                  if (!isDisabled) {
                                    updateQuantity(item.resourceTypeId, value);
                                  }
                                }}
                                onKeyDown={(e: React.KeyboardEvent) => {
                                  if (e.key === 'Enter' && !isDisabled) {
                                    e.preventDefault();
                                    const currentIndex = items.findIndex(
                                      (i: WorkOrderResourceItemForRequest) =>
                                        i.resourceTypeId === item.resourceTypeId
                                    );
                                    const nextItem = items[currentIndex + 1];
                                    if (nextItem) {
                                      const nextInput = document.querySelector(
                                        `input[data-resource-id="${nextItem.resourceTypeId}"]`
                                      ) as HTMLInputElement;
                                      nextInput?.focus();
                                    }
                                  }
                                }}
                                disabled={isDisabled}
                                className="h-9 text-right border border-gray-400"
                                allowDecimals={true}
                                emptyWhenZero={true}
                                data-resource-id={item.resourceTypeId}
                              />
                            </div>
                            <div className="w-[100px]">
                              <div className="text-xs text-gray-500 mb-1">
                                Бирлик нарх
                              </div>
                              <FormattedNumberInput
                                value={
                                  unitPrices[item.resourceTypeId] ??
                                  item.price ??
                                  0
                                }
                                onChange={(value) => {
                                  if (!isDisabled) {
                                    updateUnitPrice(item.resourceTypeId, value);
                                  }
                                }}
                                disabled={isDisabled}
                                className="h-9 text-right border border-gray-400"
                                allowDecimals={true}
                                emptyWhenZero={true}
                                placeholder="0"
                              />
                            </div>
                          </div>
                        ) : (
                          <div className="w-[100px]">
                            <div className="text-xs text-gray-500 mb-1">
                              Миқдор
                            </div>
                            <FormattedNumberInput
                              value={qty}
                              onChange={(value) => {
                                if (!isDisabled) {
                                  updateQuantity(item.resourceTypeId, value);
                                }
                              }}
                              onKeyDown={(e: React.KeyboardEvent) => {
                                if (e.key === 'Enter' && !isDisabled) {
                                  e.preventDefault();
                                  const currentIndex = items.findIndex(
                                    (i: WorkOrderResourceItemForRequest) =>
                                      i.resourceTypeId === item.resourceTypeId
                                  );
                                  const nextItem = items[currentIndex + 1];
                                  if (nextItem) {
                                    const nextInput = document.querySelector(
                                      `input[data-resource-id="${nextItem.resourceTypeId}"]`
                                    ) as HTMLInputElement;
                                    nextInput?.focus();
                                  }
                                }
                              }}
                              disabled={isDisabled}
                              className="h-9 text-right border border-gray-400"
                              allowDecimals={true}
                              emptyWhenZero={true}
                              data-resource-id={item.resourceTypeId}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  );
                }
              )}
          </div>

          {/* Pagination */}
          <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-t">
            <div className="flex items-center gap-3">
              <div className="text-sm text-gray-600">
                {page * size + 1}-{Math.min((page + 1) * size, total)} / {total}
              </div>
              <select
                value={size}
                onChange={(e) => {
                  setSize(Number(e.target.value));
                  setPage(0);
                }}
                className="h-8 px-2 border rounded text-sm"
              >
                <option value={10}>10</option>
                <option value={20}>20</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
              </select>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setPage((p: number) => Math.max(0, p - 1))}
                disabled={page === 0}
              >
                «
              </Button>
              {Array.from({ length: Math.ceil(total / size) })
                .map((_, i: number) => i)
                .filter((i: number) => {
                  const totalPages = Math.ceil(total / size);
                  if (totalPages <= 7) return true;
                  if (i === 0 || i === totalPages - 1) return true;
                  if (i >= page - 1 && i <= page + 1) return true;
                  return false;
                })
                .map((i, idx, arr) => {
                  const prevIndex = idx > 0 ? arr[idx - 1] : -1;
                  const showEllipsis = prevIndex !== -1 && i - prevIndex > 1;

                  return (
                    <div key={i} className="flex items-center">
                      {showEllipsis && (
                        <span className="px-2 text-gray-400">...</span>
                      )}
                      <Button
                        variant={page === i ? 'default' : 'outline'}
                        size="sm"
                        onClick={() => setPage(i)}
                        className={page === i ? 'bg-blue-600 text-white' : ''}
                      >
                        {i + 1}
                      </Button>
                    </div>
                  );
                })}
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  setPage((p: number) => ((p + 1) * size < total ? p + 1 : p))
                }
                disabled={(page + 1) * size >= total}
              >
                »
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
              {summaryItems.map(
                (item: WorkOrderResourceItemForRequest, index: number) => {
                  const qty = quantities[item.resourceTypeId] ?? 0;
                  const price = item.price || 0;
                  const totalPrice = qty * price;
                  return (
                    <div
                      key={`${item.resourceTypeId}-${index}`}
                      className="flex items-center justify-between text-sm bg-white px-3 py-2 rounded border group"
                    >
                      <div className="flex items-center gap-2 flex-1">
                        <span className="font-medium">
                          {getDisplayName(item.materialType, 30)}
                        </span>
                        <span className="text-gray-500">
                          {formatNumberWithDecimals(qty)} {item.unit || 'дона'}
                        </span>
                        <span className="text-gray-400">×</span>
                        <span className="text-gray-500">
                          {formatNumberWithDecimals(price)}
                        </span>
                      </div>
                      <div className="flex items-center gap-3">
                        <span className="font-semibold text-blue-600">
                          = {formatNumberWithDecimals(totalPrice)}
                        </span>
                        <button
                          onClick={() =>
                            toggleSelect(item.resourceTypeId, item)
                          }
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700"
                          title="Ўчириш"
                        >
                          <X size={16} />
                        </button>
                      </div>
                    </div>
                  );
                }
              )}
            </div>
            <div className="mt-3 pt-3 border-t flex items-center justify-between">
              <span className="text-sm font-medium text-gray-700">Жами:</span>
              <span className="text-lg font-bold text-blue-600">
                {formatNumberWithDecimals(totalAmount)} сўм
              </span>
            </div>
          </div>
        )}

        <AlertDialogFooter>
          <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
          <Button
            onClick={handleSave}
            disabled={summaryItems.length === 0}
            className="bg-[#635bff] hover:bg-[#7200e0] text-white"
          >
            Сақлаш ({summaryItems.length} та ресурс)
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

export default WorkOrderResourcePoolingForRequest;
