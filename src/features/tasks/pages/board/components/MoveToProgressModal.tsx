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
  Check,
  ChevronsUpDown,
  Save,
} from 'lucide-react';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';
import { useBrigadirs } from '../../work-plan/hooks/useWorkPlan';
import { useEstimateResources } from '../hooks/useEstimateResources';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useBuildingSection } from '@/hooks/common/useBuildingSection';
import { createWorkOrder, type CreateWorkOrderRequest } from '../api/boardApi';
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
  // Form states - barcha maydonlar bo'sh
  const [buildingId, setBuildingId] = useState<number | null>(null);
  const [buildingSectionId, setBuildingSectionId] = useState<number | null>(null);
  const [categoryName, setCategoryName] = useState<string>('');
  const [workTypeName, setWorkTypeName] = useState<string>('');
  const [workCode, setWorkCode] = useState<string>('');
  const [unit, setUnit] = useState<string>('');
  const [amount, setAmount] = useState<number>(0);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [moneyTypeId, setMoneyTypeId] = useState<number | null>(null);
  const [bossId, setBossId] = useState<number | null>(null);
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [comment, setComment] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [brigadirOpen, setBrigadirOpen] = useState(false);
  const [brigadirSearch, setBrigadirSearch] = useState('');
  const [workAmount, setWorkAmount] = useState<number>(0);
  const [hasAmountChanged, setHasAmountChanged] = useState(false);
  
  // Hooks for dropdowns
  const { buildings } = useBuildings();
  const { buildingSection } = useBuildingSection(buildingId);
  
  // Dropdown states
  const [resourcesOpen, setResourcesOpen] = useState(true);
  

  const { brigadirs } = useBrigadirs(work?.requiredWorkId);
  
  // Get selected brigadir for display
  const selectedBrigadir = brigadirs.find((chief: any) => chief.id === bossId);

  // Estimate Resources hook (yangi API endpoint)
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
    refetch: refetchResources,
  } = useEstimateResources({
    open: open && !!work,
    requiredWorkId: work?.requiredWorkId,
    workAmount: workAmount,
  });

  // Initialize form when work changes - API ma'lumotlari bilan to'ldirish
  useEffect(() => {
    if (work && open) {
      // API'dan kelgan ma'lumotlarni to'ldirish
      setCategoryName(work.categoryName || '');
      setWorkTypeName(work.workType || '');
      setWorkCode(work.workCode || '');
      setUnit(work.unit || '');
      // Иш миқдори = amount - completeAmount
      const remainingAmount = (work.amount || 0) - (work.completedAmount || 0);
      const initialAmount = remainingAmount > 0 ? remainingAmount : 0;
      setAmount(initialAmount);
      setWorkAmount(initialAmount);
      setHasAmountChanged(false);
      
      // Building ID ni topish
      if (work.buildingName && buildings.length > 0) {
        const building = buildings.find(b => b.name === work.buildingName);
        if (building) {
          setBuildingId(building.id);
        }
      } else {
        setBuildingId(null);
      }
      
      // Бирлик нархи va Пул тури
      setUnitPrice(work.unitPrice || 0);
      // Пул тури - agar null bo'lsa, avtomatik 1 qiymatni olsin
      setMoneyTypeId(work.moneyTypeId || 1);
      
      // Qolgan maydonlar bo'sh (foydalanuvchi to'ldiradi)
      setBuildingSectionId(null);
      setBossId(null);
      // Бошланиш сана - bugungi kun
      const today = new Date().toISOString().split('T')[0];
      setStartDate(today);
      setEndDate('');
      setComment('');
    }
  }, [work, open, buildings]);
  
  // Building section ID ni topish (buildingId o'zgarganda)
  useEffect(() => {
    if (work?.buildingSectionName && buildingId && buildingSection.length > 0) {
      const section = buildingSection.find(s => s.name === work.buildingSectionName);
      if (section) {
        setBuildingSectionId(section.id);
      }
    }
  }, [work?.buildingSectionName, buildingId, buildingSection]);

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
    if (!work || !buildingId || !buildingSectionId || !categoryName || !workTypeName || 
        !workCode || !unit || !amount || !unitPrice || !moneyTypeId || !bossId || 
        !startDate || !endDate) {
      return;
    }

    setLoading(true);
    try {
      // Get selected resources
      const selectedResources = getAllSelectedItems();
      const resources = selectedResources.map((item) => {
        // MATERIAL va INSTRUMENT uchun unitPrice null, TECHNIQUE uchun qiymat
        const isTechnique = item.tab === 'TECHNIQUE';
        const unitPriceValue = isTechnique 
          ? (unitPrices[item.resourceTypeId] || item.price || 0)
          : null;
        
        return {
          resourceTypeId: item.resourceTypeId,
          unitPrice: unitPriceValue,
          amount: quantities[item.resourceTypeId] || 0,
          moneyTypeId: moneyTypeId || 1, // Default money type
        };
      });

      // Create work order request
      const requestData: CreateWorkOrderRequest = {
        categoryName,
        workTypeName,
        workCode,
        unit,
        boosId: bossId,
        amount,
        unitPrice,
        moneyTypeId: moneyTypeId || 1,
        start: startDate,
        end: endDate,
        requiredWorkId: work.requiredWorkId || work.id,
        status: 'IN_PROGRESS',
        comment: comment || null,
        resources,
      };

      await createWorkOrder(requestData);
      await onConfirm({
        requiredWorkId: work.requiredWorkId || work.id,
        bossId,
        start: startDate,
        end: endDate,
        comment: comment || null,
      });
      onOpenChange(false);
    } catch (error) {
      console.error('Error creating work order:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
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

             

             
            </div>

            {/* Details Sidebar */}
            <div className="w-80 border-l pl-4 space-y-4">
              <h3 className="font-semibold text-gray-900">Детали</h3>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Объект номи <span className="text-red-500">*</span>
                </label>
                <Select
                  value={buildingId?.toString() || ''}
                  onValueChange={(value) => {
                    setBuildingId(Number(value));
                    setBuildingSectionId(null); // Reset section when building changes
                  }}
                  disabled
                >
                  <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                    <SelectValue placeholder="Танланг" />
                  </SelectTrigger>
                  <SelectContent>
                    {buildings.map((building) => (
                      <SelectItem key={building.id} value={String(building.id)}>
                        {building.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Объект бўлими <span className="text-red-500">*</span>
                </label>
                <Select
                  value={buildingSectionId?.toString() || ''}
                  onValueChange={(value) => setBuildingSectionId(Number(value))}
                  disabled
                >
                  <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                    <SelectValue placeholder="Танланг" />
                  </SelectTrigger>
                  <SelectContent>
                    {buildingSection.map((section) => (
                      <SelectItem key={section.id} value={String(section.id)}>
                        {section.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Иш категорияси <span className="text-red-500">*</span>
                </label>
                <Input
                  value={categoryName}
                  onChange={(e) => setCategoryName(e.target.value)}
                  placeholder="Иш категорияси"
                  className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                  readOnly
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Иш номи <span className="text-red-500">*</span>
                </label>
                <Input
                  value={workTypeName}
                  onChange={(e) => setWorkTypeName(e.target.value)}
                  placeholder="Иш номи"
                  className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                  readOnly
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Иш коди <span className="text-red-500">*</span>
                </label>
                <Input
                  value={workCode}
                  onChange={(e) => setWorkCode(e.target.value)}
                  placeholder="Иш коди"
                  className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                  readOnly
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Иш бирлиги <span className="text-red-500">*</span>
                </label>
                <Input
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="Иш бирлиги"
                  className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                  readOnly
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Иш миқдори <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <FormattedNumberInput
                    value={amount}
                    onChange={(value) => {
                      setAmount(value);
                      setHasAmountChanged(true);
                    }}
                    placeholder="0"
                    className="h-9 text-sm pr-10"
                    allowDecimals={true}
                  />
                  {hasAmountChanged && (
                    <button
                      type="button"
                      onClick={async () => {
                        // Refetch resources with new workAmount first
                        if (refetchResources) {
                          await refetchResources(amount);
                        }
                        // Then update workAmount state
                        setWorkAmount(amount);
                        setHasAmountChanged(false);
                      }}
                      className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded hover:bg-gray-100 transition-colors"
                      title="Saqlash va qayta yuklash"
                    >
                      <Save className="h-4 w-4 text-blue-600" />
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Бирлик нархи <span className="text-red-500">*</span>
                </label>
                <FormattedNumberInput
                  value={unitPrice}
                  onChange={(value) => setUnitPrice(value)}
                  placeholder="0"
                  className="h-9 text-sm"
                  allowDecimals={true}
                />
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Пул тури <span className="text-red-500">*</span>
                </label>
                <Select
                  value={moneyTypeId?.toString() || '1'}
                  onValueChange={(value) => setMoneyTypeId(Number(value))}
                  disabled
                >
                  <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                    <SelectValue placeholder="Танланг" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="1">UZS</SelectItem>
                    <SelectItem value="2">USD</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-xs text-gray-600 mb-1">
                  Биргадир <span className="text-red-500">*</span>
                </label>
                <Popover open={brigadirOpen} onOpenChange={setBrigadirOpen}>
                  <PopoverTrigger asChild>
                    <Button
                      variant="outline"
                      role="combobox"
                      aria-expanded={brigadirOpen}
                      className="w-full justify-between h-9 text-sm"
                    >
                      {selectedBrigadir ? (
                        <span className="truncate">
                          {(selectedBrigadir as any).fullName || (selectedBrigadir as any).name}
                        </span>
                      ) : (
                        <span className="text-gray-500">Танланг</span>
                      )}
                      <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-[400px] p-0 flex flex-col" style={{ maxHeight: '400px' }} align="start">
                    <div className="flex flex-col" style={{ height: '400px' }}>
                      <div className="px-3 py-2 border-b flex-shrink-0">
                        <h3 className="font-semibold text-gray-900 mb-2">
                          Биргадирни танланг
                        </h3>
                        <div className="relative">
                          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                          <Input
                            placeholder="Қидириш..."
                            value={brigadirSearch}
                            onChange={(e) => setBrigadirSearch(e.target.value)}
                            className="pl-9 h-9"
                          />
                        </div>
                      </div>
                      <div className="overflow-y-auto flex-1 min-h-0">
                        {brigadirs
                          .filter((chief: any) => {
                            if (!brigadirSearch.trim()) return true;
                            const searchLower = brigadirSearch.toLowerCase();
                            const name = (chief.fullName || chief.name || '').toLowerCase();
                            const jobTitle = (chief.jobTitle || '').toLowerCase();
                            const phone = (chief.phoneNumber || '').toLowerCase();
                            return (
                              name.includes(searchLower) ||
                              jobTitle.includes(searchLower) ||
                              phone.includes(searchLower)
                            );
                          })
                          .map((chief: any) => {
                            const name = chief.fullName || chief.name || '';
                            const jobTitle = chief.jobTitle || '';
                            const phone = chief.phoneNumber || '';
                            const firstLetter = name.charAt(0).toUpperCase();
                            const isSelected = bossId === chief.id;

                            return (
                              <button
                                key={chief.id}
                                type="button"
                                onClick={() => {
                                  setBossId(chief.id);
                                  setBrigadirOpen(false);
                                  setBrigadirSearch('');
                                }}
                                className={cn(
                                  'w-full flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-100 transition-colors text-left',
                                  isSelected && 'bg-blue-50'
                                )}
                              >
                                <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
                                  {firstLetter}
                                </div>
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-2">
                                    <span className="font-semibold text-gray-900 truncate">
                                      {name}
                                    </span>
                                    {jobTitle && (
                                      <span className="text-gray-500 text-sm whitespace-nowrap">
                                        ({jobTitle})
                                      </span>
                                    )}
                                  </div>
                                  {phone && (
                                    <div className="text-gray-500 text-sm mt-0.5">
                                      {phone}
                                    </div>
                                  )}
                                </div>
                                {isSelected && (
                                  <Check className="h-4 w-4 text-blue-600 flex-shrink-0" />
                                )}
                              </button>
                            );
                          })}
                        {brigadirs.filter((chief: any) => {
                          if (!brigadirSearch.trim()) return true;
                          const searchLower = brigadirSearch.toLowerCase();
                          const name = (chief.fullName || chief.name || '').toLowerCase();
                          const jobTitle = (chief.jobTitle || '').toLowerCase();
                          const phone = (chief.phoneNumber || '').toLowerCase();
                          return (
                            name.includes(searchLower) ||
                            jobTitle.includes(searchLower) ||
                            phone.includes(searchLower)
                          );
                        }).length === 0 && (
                          <div className="p-4 text-center text-sm text-gray-500">
                            Натижа топилмади
                          </div>
                        )}
                      </div>
                    </div>
                  </PopoverContent>
                </Popover>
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
              disabled={
                loading ||
                !buildingId ||
                !buildingSectionId ||
                !categoryName ||
                !workTypeName ||
                !workCode ||
                !unit ||
                !amount ||
                !unitPrice ||
                !moneyTypeId ||
                !bossId ||
                !startDate ||
                !endDate
              }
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

