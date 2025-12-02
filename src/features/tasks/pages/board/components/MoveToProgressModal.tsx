import { useState, useEffect } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Search,
  Package,
  Wrench,
  Truck,
  X,
  ChevronDown,
  ChevronUp,
  Calendar,
  Paperclip,
  FileText,
  Upload,
  Trash2,
} from 'lucide-react';
import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';
import { useBrigadirs } from '../../work-plan/hooks/useWorkPlan';
import { useResourcePooling } from '@/components/common/ResourcePooling/hooks/useResourcePooling';
import type { BoardWorkItem, MoveToProgressRequest } from '../types';

interface MoveToProgressModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: BoardWorkItem | null;
  onConfirm: (data: MoveToProgressRequest) => Promise<void>;
}

export const MoveToProgressModal = ({
  open,
  onOpenChange,
  work,
  onConfirm,
}: MoveToProgressModalProps) => {
  const [bossId, setBossId] = useState<number | null>(null);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [loading, setLoading] = useState(false);
  
  // Dropdown states
  const [resourcesOpen, setResourcesOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  
  // Files state
  const [files, setFiles] = useState<Array<{ id: number; name: string; size: number; file: File }>>([]);
  const [isDragging, setIsDragging] = useState(false);
  
  // Resource history filter tab
  const [historyTab, setHistoryTab] = useState<'all' | 'advance' | 'material' | 'instrument' | 'technique'>('all');
  
  // Test data for resource usage history
  const historyData = [
    {
      id: 1,
      type: 'material' as const,
      date: '2025-11-25',
      info: 'Клей 25 кг (М-Сух-клей)',
      quantity: '50 коп',
      price: 45000,
      total: 2250000,
    },
    {
      id: 2,
      type: 'advance' as const,
      date: '2025-11-24',
      info: 'Материаллар учун аванс тўлов',
      quantity: '-',
      price: 5000000,
      total: 5000000,
    },
    {
      id: 3,
      type: 'instrument' as const,
      date: '2025-11-23',
      info: 'Дрель электрический (И-дрель-01)',
      quantity: '2 дона',
      price: 850000,
      total: 1700000,
    },
    {
      id: 4,
      type: 'material' as const,
      date: '2025-11-22',
      info: 'Газаблок 250 мм (М-газабл-10)',
      quantity: '15 м3',
      price: 320000,
      total: 4800000,
    },
    {
      id: 5,
      type: 'technique' as const,
      date: '2025-11-21',
      info: 'Экскаватор JCB (Т-эск-JCB)',
      quantity: '1 дона',
      price: 2500000,
      total: 2500000,
    },
  ];
  
  const filteredHistory = historyTab === 'all' 
    ? historyData 
    : historyData.filter(item => item.type === historyTab);
  
  const historyTotals = {
    all: 16250000,
    advance: 5000000,
    material: 7050000,
    instrument: 1700000,
    technique: 2500000,
  };

  const { brigadirs } = useBrigadirs(work?.requiredWorkId);

  // ResourcePooling hook
  const {
    tab,
    search,
    page,
    size,
    loading: resourcesLoading,
    error: resourcesError,
    items,
    total,
    selectedIds,
    quantities,
    unitPrices,
    allSelected,
    setTab,
    setSearch,
    setPage,
    setSize,
    toggleSelect,
    toggleSelectAll,
    updateQuantity,
    updateUnitPrice,
    getAllSelectedItems,
  } = useResourcePooling({
    open: open && !!work,
    requiredWorkId: work?.requiredWorkId,
  });

  // Initialize form when work changes
  useEffect(() => {
    if (work && open) {
      setStartDate(work.start || '');
      setEndDate(work.end || '');
      setComment(work.comment || '');
      setBossId(null);
    }
  }, [work, open]);

  // Format number with all decimal places
  const formatNumberWithDecimals = (value: number) => {
    const num = Number(value || 0);
    const parts = num.toString().split('.');
    const integerPart = parts[0];
    const decimalPart = parts[1] || '';
    const formattedInteger = parseInt(integerPart, 10).toLocaleString('uz-UZ');
    return decimalPart ? `${formattedInteger}.${decimalPart}` : formattedInteger;
  };

  const getDisplayName = (name: string, max = 28) => {
    if (!name) return '-';
    return name.length > max ? name.slice(0, max) + '…' : name;
  };

  // Get all selected items for summary
  const summaryItems = getAllSelectedItems();
  const totalAmount = summaryItems.reduce((sum, item) => {
    const qty = quantities[item.resourceTypeId] ?? 0;
    const price = item.price || 0;
    return sum + qty * price;
  }, 0);

  const handleSubmit = async () => {
    if (!work || !bossId || !startDate || !endDate) {
      return;
    }

    setLoading(true);
    try {
      await onConfirm({
        requiredWorkId: work.requiredWorkId || work.id,
        bossId,
        start: startDate,
        end: endDate,
        comment: comment || null,
      });
      onOpenChange(false);
    } catch (error) {
      console.error('Error moving to progress:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  };

  // File upload handlers
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    const newFiles = selectedFiles.map((file, index) => ({
      id: Date.now() + index,
      name: file.name,
      size: file.size,
      file,
    }));
    setFiles((prev) => [...prev, ...newFiles]);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    
    const droppedFiles = Array.from(e.dataTransfer.files);
    const newFiles = droppedFiles.map((file, index) => ({
      id: Date.now() + index,
      name: file.name,
      size: file.size,
      file,
    }));
    setFiles((prev) => [...prev, ...newFiles]);
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleRemoveFile = (id: number) => {
    setFiles((prev) => prev.filter((f) => f.id !== id));
  };

  if (!work) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-xl">
              {work.workType} ({work.unit})
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto flex gap-4">
            {/* Main Content */}
            <div className="flex-1 space-y-4">
              {/* Resources Section - ResourcePooling UI - Dropdown */}
              <div className="border rounded-lg overflow-hidden">
                <button
                  onClick={() => setResourcesOpen(!resourcesOpen)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Package size={18} className="text-gray-600" />
                    <span className="font-medium text-gray-900">Ресурслар</span>
                  </div>
                  {resourcesOpen ? (
                    <ChevronUp size={20} className="text-gray-500" />
                  ) : (
                    <ChevronDown size={20} className="text-gray-500" />
                  )}
                </button>

                {resourcesOpen && (
                  <div className="p-4">
                    {/* Tabs + Search */}
                <div className="flex items-center gap-3 mb-3">
                  <div className="flex gap-2 bg-gray-100 rounded-full p-1">
                    <button
                      className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                        tab === 'MATERIAL'
                          ? 'bg-white shadow border'
                          : 'text-gray-600'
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
                        tab === 'TECHNIQUE'
                          ? 'bg-white shadow border'
                          : 'text-gray-600'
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
                    {resourcesLoading && (
                      <div className="p-10 text-center text-gray-500">
                        Юкланмоқда...
                      </div>
                    )}
                    {resourcesError && !resourcesLoading && (
                      <div className="p-10 text-center text-red-600">
                        {resourcesError}
                      </div>
                    )}
                    {!resourcesLoading &&
                      !resourcesError &&
                      items.length === 0 && (
                        <div className="p-10 text-center text-gray-500">
                          Маълумот топилмади
                        </div>
                      )}

                    {!resourcesLoading &&
                      !resourcesError &&
                      items.map((item) => {
                        const checked = selectedIds.includes(
                          item.resourceTypeId
                        );
                        const qty = quantities[item.resourceTypeId] ?? 0;
                        const isDisabled =
                          tab === 'TECHNIQUE' ? false : item.amount === 0;

                        return (
                          <div
                            key={`${item.resourceTypeId}-${item.code}`}
                            className={`px-4 py-3 rounded-md transition ${
                              checked
                                ? 'bg-blue-50/40'
                                : isDisabled
                                  ? 'bg-gray-100 cursor-not-allowed opacity-60'
                                  : 'hover:bg-gray-50'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <input
                                className="mt-1"
                                type="checkbox"
                                checked={checked}
                                disabled={isDisabled}
                                onChange={() =>
                                  !isDisabled &&
                                  toggleSelect(item.resourceTypeId, item)
                                }
                              />

                              {item.url ? (
                                <img
                                  src={item.url}
                                  alt={item.materialType}
                                  className="w-12 h-12 rounded-md object-cover border"
                                  onError={(e) => {
                                    // @ts-ignore
                                    e.currentTarget.style.display = 'none';
                                  }}
                                />
                              ) : (
                                <div className="w-12 h-12 rounded-md bg-gray-100 border flex items-center justify-center text-xs text-gray-400">
                                  {item.materialType?.[0] || '—'}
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
                                    {item.unit || '-'}
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {item.code}
                                  </span>
                                </div>

                                <div className="flex flex-wrap items-center gap-3 text-sm mt-1">
                                  {tab !== 'TECHNIQUE' && (
                                    <span className="text-blue-600 font-medium">
                                      Омборда: {item?.amount || 0}
                                    </span>
                                  )}
                                  {tab === 'TECHNIQUE' && (
                                    <span className="text-blue-600 font-medium">
                                      Бирлик нарх:{' '}
                                      {item?.price?.toLocaleString() || 0}
                                    </span>
                                  )}
                                  <span className="text-gray-500">
                                    • Режада:{' '}
                                    {Number(item?.planAmount || 0).toFixed(2)}
                                  </span>
                                  <span className="text-gray-500">
                                    • Ишлатилган: {item?.usedAmount || 0}
                                  </span>
                                </div>
                              </div>

                              {tab === 'TECHNIQUE' ? (
                                <div className="flex items-end gap-3">
                                  <div className="w-[120px]">
                                    <div className="text-xs text-gray-500 mb-1">
                                      Миқдор
                                    </div>
                                    <FormattedNumberInput
                                      value={qty}
                                      onChange={(value) => {
                                        if (!isDisabled) {
                                          updateQuantity(
                                            item.resourceTypeId,
                                            value
                                          );
                                        }
                                      }}
                                      onKeyDown={(e: React.KeyboardEvent) => {
                                        if (e.key === 'Enter' && !isDisabled) {
                                          e.preventDefault();
                                          const currentIndex = items.findIndex(
                                            (i) =>
                                              i.resourceTypeId ===
                                              item.resourceTypeId
                                          );
                                          const nextItem =
                                            items[currentIndex + 1];
                                          if (nextItem) {
                                            const nextInput =
                                              document.querySelector(
                                                `input[data-resource-id="${nextItem.resourceTypeId}"]`
                                              ) as HTMLInputElement;
                                            nextInput?.focus();
                                          }
                                        }
                                      }}
                                      disabled={isDisabled}
                                      className="h-9 text-right"
                                      allowDecimals={true}
                                      emptyWhenZero={true}
                                      data-resource-id={item.resourceTypeId}
                                    />
                                  </div>
                                  <div className="w-[160px]">
                                    <div className="text-xs text-gray-500 mb-1">
                                      Бирлик нарх
                                    </div>
                                    <FormattedNumberInput
                                      // @ts-ignore unitPrices from hook
                                      value={
                                        unitPrices?.[item.resourceTypeId] ??
                                        item.price ??
                                        0
                                      }
                                      onChange={(value) => {
                                        if (!isDisabled) {
                                          // @ts-ignore updateUnitPrice from hook
                                          updateUnitPrice(
                                            item.resourceTypeId,
                                            value
                                          );
                                        }
                                      }}
                                      disabled={isDisabled}
                                      className="h-9 text-right"
                                      allowDecimals={true}
                                      emptyWhenZero={true}
                                      placeholder="0"
                                    />
                                  </div>
                                </div>
                              ) : (
                                <div className="w-[160px]">
                                  <div className="text-xs text-gray-500 mb-1">
                                    Миқдор
                                  </div>
                                  <FormattedNumberInput
                                    value={qty}
                                    onChange={(value) => {
                                      if (!isDisabled) {
                                        updateQuantity(
                                          item.resourceTypeId,
                                          value
                                        );
                                      }
                                    }}
                                    onKeyDown={(e: React.KeyboardEvent) => {
                                      if (e.key === 'Enter' && !isDisabled) {
                                        e.preventDefault();
                                        const currentIndex = items.findIndex(
                                          (i) =>
                                            i.resourceTypeId ===
                                            item.resourceTypeId
                                        );
                                        const nextItem = items[currentIndex + 1];
                                        if (nextItem) {
                                          const nextInput =
                                            document.querySelector(
                                              `input[data-resource-id="${nextItem.resourceTypeId}"]`
                                            ) as HTMLInputElement;
                                          nextInput?.focus();
                                        }
                                      }
                                    }}
                                    disabled={isDisabled}
                                    className="h-9 text-right"
                                    allowDecimals={true}
                                    emptyWhenZero={true}
                                    data-resource-id={item.resourceTypeId}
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
                    <div className="flex items-center gap-3">
                      <div className="text-sm text-gray-600">
                        {page * size + 1}-{Math.min((page + 1) * size, total)} /{' '}
                        {total}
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
                        onClick={() => setPage((p) => Math.max(0, p - 1))}
                        disabled={page === 0}
                      >
                        «
                      </Button>
                      {Array.from({ length: Math.ceil(total / size) })
                        .map((_, i) => i)
                        .filter((i) => {
                          const totalPages = Math.ceil(total / size);
                          if (totalPages <= 7) return true;
                          if (i === 0 || i === totalPages - 1) return true;
                          if (i >= page - 1 && i <= page + 1) return true;
                          return false;
                        })
                        .map((i, idx, arr) => {
                          const prevIndex = idx > 0 ? arr[idx - 1] : -1;
                          const showEllipsis =
                            prevIndex !== -1 && i - prevIndex > 1;

                          return (
                            <div key={i} className="flex items-center">
                              {showEllipsis && (
                                <span className="px-2 text-gray-400">...</span>
                              )}
                              <Button
                                variant={page === i ? 'default' : 'outline'}
                                size="sm"
                                onClick={() => setPage(i)}
                                className={
                                  page === i ? 'bg-blue-600 text-white' : ''
                                }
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
                          setPage((p) =>
                            (p + 1) * size < total ? p + 1 : p
                          )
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
                                {formatNumberWithDecimals(qty)}{' '}
                                {item.unit || 'дона'}
                              </span>
                              <span className="text-gray-400">×</span>
                              <span className="text-gray-500">
                                {formatNumberWithDecimals(price)}
                              </span>
                            </div>
                            <div className="flex items-center gap-3">
                              <span className="font-semibold text-blue-600">
                                = {formatNumberWithDecimals(totalPrice)}{' '}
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
                      })}
                    </div>
                    <div className="mt-3 pt-3 border-t flex items-center justify-between">
                      <span className="text-sm font-medium text-gray-700">
                        Жами:
                      </span>
                      <span className="text-lg font-bold text-blue-600">
                        {formatNumberWithDecimals(totalAmount)} сўм
                      </span>
                    </div>
                  </div>
                )}
                  </div>
                )}
              </div>

              {/* Resource Usage History Dropdown */}
              <div className="border rounded-lg overflow-hidden">
                <button
                  onClick={() => setHistoryOpen(!historyOpen)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Calendar size={18} className="text-gray-600" />
                    <span className="font-medium text-gray-900">
                      Ресурслар ишлатиш тарихи
                    </span>
                  </div>
                  {historyOpen ? (
                    <ChevronUp size={20} className="text-gray-500" />
                  ) : (
                    <ChevronDown size={20} className="text-gray-500" />
                  )}
                </button>

                {historyOpen && (
                  <div className="p-4">
                    {/* Filter Tabs */}
                    <div className="flex gap-2 mb-4 border-b pb-2">
                      <button
                        onClick={() => setHistoryTab('all')}
                        className={`px-4 py-2 text-sm font-medium transition-colors ${
                          historyTab === 'all'
                            ? 'text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Ҳаммаси ({historyTotals.all.toLocaleString()})
                      </button>
                      <button
                        onClick={() => setHistoryTab('advance')}
                        className={`px-4 py-2 text-sm font-medium transition-colors ${
                          historyTab === 'advance'
                            ? 'text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Аванс ({historyTotals.advance.toLocaleString()})
                      </button>
                      <button
                        onClick={() => setHistoryTab('material')}
                        className={`px-4 py-2 text-sm font-medium transition-colors ${
                          historyTab === 'material'
                            ? 'text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Материал ({historyTotals.material.toLocaleString()})
                      </button>
                      <button
                        onClick={() => setHistoryTab('instrument')}
                        className={`px-4 py-2 text-sm font-medium transition-colors ${
                          historyTab === 'instrument'
                            ? 'text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Инструмент ({historyTotals.instrument.toLocaleString()})
                      </button>
                      <button
                        onClick={() => setHistoryTab('technique')}
                        className={`px-4 py-2 text-sm font-medium transition-colors ${
                          historyTab === 'technique'
                            ? 'text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]'
                            : 'text-gray-600 hover:text-gray-900'
                        }`}
                      >
                        Техника ({historyTotals.technique.toLocaleString()})
                      </button>
                    </div>

                    {/* Table */}
                    <div className="border rounded-lg overflow-hidden">
                      <table className="w-full">
                        <thead className="bg-gray-50">
                          <tr>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">
                              Тур
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">
                              Сана
                            </th>
                            <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">
                              Маълумот
                            </th>
                            <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">
                              Миқдор
                            </th>
                            <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">
                              Нарх
                            </th>
                            <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">
                              Жами сумма
                            </th>
                          </tr>
                        </thead>
                        <tbody className="divide-y">
                          {filteredHistory.map((item) => {
                            const getTypeBadge = () => {
                              const configs = {
                                material: {
                                  bg: 'bg-blue-100',
                                  text: 'text-blue-700',
                                  border: 'border-blue-200',
                                  icon: Package,
                                  label: 'Material',
                                },
                                advance: {
                                  bg: 'bg-purple-100',
                                  text: 'text-purple-700',
                                  border: 'border-purple-200',
                                  icon: X,
                                  label: 'Avans',
                                },
                                instrument: {
                                  bg: 'bg-green-100',
                                  text: 'text-green-700',
                                  border: 'border-green-200',
                                  icon: Wrench,
                                  label: 'Instrument',
                                },
                                technique: {
                                  bg: 'bg-orange-100',
                                  text: 'text-orange-700',
                                  border: 'border-orange-200',
                                  icon: Truck,
                                  label: 'Texnika',
                                },
                              };
                              const config = configs[item.type];
                              const Icon = config.icon;
                              return (
                                <span
                                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${config.bg} ${config.text} ${config.border}`}
                                >
                                  <Icon size={12} />
                                  {config.label}
                                </span>
                              );
                            };

                            return (
                              <tr
                                key={item.id}
                                className="hover:bg-gray-50 transition-colors"
                              >
                                <td className="px-4 py-3">{getTypeBadge()}</td>
                                <td className="px-4 py-3 text-sm text-gray-700">
                                  {item.date}
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-700">
                                  {item.info}
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-700 text-right">
                                  {item.quantity}
                                </td>
                                <td className="px-4 py-3 text-sm text-gray-700 text-right">
                                  {item.price.toLocaleString()}
                                </td>
                                <td className="px-4 py-3 text-sm font-medium text-gray-900 text-right">
                                  {item.total.toLocaleString()}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>

              {/* Files Dropdown */}
              <div className="border rounded-lg overflow-hidden">
                <button
                  onClick={() => setFilesOpen(!filesOpen)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Paperclip size={18} className="text-gray-600" />
                    <span className="font-medium text-gray-900">
                      Файллар ({files.length})
                    </span>
                  </div>
                  {filesOpen ? (
                    <ChevronUp size={20} className="text-gray-500" />
                  ) : (
                    <ChevronDown size={20} className="text-gray-500" />
                  )}
                </button>

                {filesOpen && (
                  <div className="p-4 space-y-4">
                    {/* File Upload Area */}
                    <div
                      onDrop={handleDrop}
                      onDragOver={handleDragOver}
                      onDragLeave={handleDragLeave}
                      className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                        isDragging
                          ? 'border-[#635bff] bg-blue-50'
                          : 'border-gray-300 bg-gray-50'
                      }`}
                    >
                      <input
                        type="file"
                        id="file-upload"
                        className="hidden"
                        multiple
                        onChange={handleFileSelect}
                      />
                      <label
                        htmlFor="file-upload"
                        className="cursor-pointer flex flex-col items-center gap-2"
                      >
                        <Upload
                          size={32}
                          className={`${
                            isDragging ? 'text-[#635bff]' : 'text-gray-400'
                          }`}
                        />
                        <p className="text-sm text-gray-600">Расм юклаш</p>
                        <p className="text-xs text-gray-500">
                          Файлни бу ерга ташлаш ёки босиб танлаш
                        </p>
                      </label>
                    </div>

                    {/* Uploaded Files List */}
                    {files.length > 0 && (
                      <div className="space-y-2">
                        {files.map((file) => (
                          <div
                            key={file.id}
                            className="flex items-center gap-3 p-3 bg-white border rounded-lg hover:bg-gray-50 transition-colors"
                          >
                            <FileText
                              size={20}
                              className="text-gray-400 flex-shrink-0"
                            />
                            <div className="flex-1 min-w-0">
                              <p className="text-sm font-medium text-gray-900 truncate">
                                {file.name}
                              </p>
                              <p className="text-xs text-gray-500">
                                {formatFileSize(file.size)}
                              </p>
                            </div>
                            <button
                              onClick={() => handleRemoveFile(file.id)}
                              className="p-1.5 text-gray-400 hover:text-red-600 transition-colors flex-shrink-0"
                              title="Ўчириш"
                            >
                              <Trash2 size={16} />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Details Sidebar */}
            <div className="w-80 border-l pl-4 space-y-4">
              <h3 className="font-semibold text-gray-900">Детали</h3>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Объект номи
                </label>
                <Select
                  value={work.buildingId?.toString() || ''}
                  disabled
                >
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                </Select>
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Объект бўлими
                </label>
                <Select
                  value={work.buildingSectionId?.toString() || ''}
                  disabled
                >
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue />
                  </SelectTrigger>
                </Select>
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Иш категорияси
                </label>
                <Input
                  value={work.categoryName || ''}
                  disabled
                  className="h-9 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Иш номи
                </label>
                <Input
                  value={work.workType || ''}
                  disabled
                  className="h-9 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Иш коди
                </label>
                <Input
                  value={work.workCode || work.unit || ''}
                  disabled
                  className="h-9 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Иш бирлиги
                </label>
                <Input value={work.unit || ''} disabled className="h-9 text-sm" />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Иш миқдори
                </label>
                <Input
                  value={work.amount || ''}
                  disabled
                  className="h-9 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Биргадир <span className="text-red-500">*</span>
                </label>
                <Select
                  value={bossId?.toString() || ''}
                  onValueChange={(value) => setBossId(Number(value))}
                >
                  <SelectTrigger className="h-9 text-sm">
                    <SelectValue placeholder="Танланг" />
                  </SelectTrigger>
                  <SelectContent>
                    {brigadirs.map((chief: any) => (
                      <SelectItem
                        key={chief.id}
                        value={String(chief.id)}
                      >
                        {chief.name || chief.fullName}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Бошланиш сана <span className="text-red-500">*</span>
                </label>
                <Input
                  type="date"
                  value={startDate ? formatDate(startDate) : ''}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Тугаш сана <span className="text-red-500">*</span>
                </label>
                <Input
                  type="date"
                  value={endDate ? formatDate(endDate) : ''}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-9 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Изоҳ
                </label>
                <Textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="1-2 қаторли маълумот..."
                  className="min-h-[80px] text-sm"
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Ёпиш
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={loading || !bossId || !startDate || !endDate}
              className="bg-[#635bff] text-white"
            >
              {loading ? 'Сакланилмоқда...' : 'Саклаш'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

