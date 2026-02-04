import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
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
  Plus,
} from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';
import { PhoneNumberInput } from '@/components/common/inputs/PhoneNumberInput';
import { useBrigadirs } from '../../work-plan/hooks/useWorkPlan';
import {
  useEstimateResources,
  type ResourceItem,
} from '../hooks/useEstimateResources';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useBuildingSection } from '@/hooks/common/useBuildingSection';
import { createWorkOrder, type CreateWorkOrderRequest } from '../api/boardApi';
import { chiefCreate } from '@/features/chiefs/api/chiefApi';
import { useRoles } from '@/features/chiefs/hooks/useChiefs';
import type { ChiefCreateRequest } from '@/features/chiefs/types';
import { useAppToast } from '@/components/common/Toast';
import type { BoardWorkItem, MoveToProgressRequest } from '../types';

interface MoveToProgressModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: BoardWorkItem | null;
  onConfirm: (data: MoveToProgressRequest) => Promise<void>;
  permissions?: {
    isRequestMoney: boolean;
    isCreate: boolean;
    isUpdateStatus: boolean;
    isUpdateChildStatus: boolean;
    isUpdate: boolean;
    isDelete: boolean;
  } | null;
}

export const MoveToProgressModal = ({
  open,
  onOpenChange,
  work,
  onConfirm,
  permissions,
}: MoveToProgressModalProps) => {
  // Form states - barcha maydonlar bo'sh
  const [buildingId, setBuildingId] = useState<number | null>(null);
  const [buildingSectionId, setBuildingSectionId] = useState<number | null>(
    null
  );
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
  const [showCreateBrigadir, setShowCreateBrigadir] = useState(false);
  const [creatingBrigadir, setCreatingBrigadir] = useState(false);
  const [newBrigadirData, setNewBrigadirData] = useState<ChiefCreateRequest>({
    fullName: '',
    phoneNumber: '',
    password: 'default123@',
    buildingIds: buildingId ? [buildingId] : [],
    salary: null,
    moneyTypeId: 1,
    jobTitle: '',
    roles: [],
    comment: null,
  });
  const toast = useAppToast();

  // Track if estimateAmount items have been auto-selected
  const hasAutoSelectedRef = useRef<boolean>(false);
  // Track previous estimateAmount values to detect changes
  const previousEstimateAmountsRef = useRef<Record<number, number | null>>({});
  // AbortController for cancelling previous API requests
  const abortControllerRef = useRef<AbortController | null>(null);

  // Hooks for dropdowns
  const { buildings } = useBuildings();
  const { buildingSection } = useBuildingSection(buildingId);

  // Dropdown states
  const [resourcesOpen, setResourcesOpen] = useState(true);

  const { brigadirs, refetch: refetchBrigadirs } = useBrigadirs(
    work?.requiredWorkId
  );
  const { chiefRole } = useRoles();

  // Get selected brigadir for display
  const selectedBrigadir = brigadirs.find((chief: any) => chief.id === bossId);

  // Estimate Resources hook (yangi API endpoint)
  const {
    tab,
    search,
    loading: resourcesLoading,
    error: resourcesError,
    items,
    total,
    selectedIds,
    quantities,
    unitPrices,
    setTab,
    setSearch,
    toggleSelect,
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
      // Agar ayirma manfiy bo'lsa, 0 qaytariladi
      const remainingAmount = (work.amount || 0) - (work.completedAmount || 0);
      const initialAmount = Math.max(0, remainingAmount);
      setAmount(initialAmount);
      setWorkAmount(initialAmount);

      // Building ID ni topish
      if (work.buildingName && buildings.length > 0) {
        const building = buildings.find((b) => b.name === work.buildingName);
        if (building) {
          setBuildingId(building.id);
          // Building ID o'zgarganda newBrigadirData ni yangilash
          setNewBrigadirData((prev) => ({
            ...prev,
            buildingIds: [building.id],
          }));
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
      // Reset brigadir create form
      setShowCreateBrigadir(false);
      setBrigadirSearch('');
    }
  }, [work, open, buildings]);

  // Building section ID ni topish (buildingId o'zgarganda)
  useEffect(() => {
    if (work?.buildingSectionName && buildingId && buildingSection.length > 0) {
      const section = buildingSection.find(
        (s) => s.name === work.buildingSectionName
      );
      if (section) {
        setBuildingSectionId(section.id);
      }
    }
  }, [work?.buildingSectionName, buildingId, buildingSection]);

  // Update newBrigadirData when buildingId changes
  useEffect(() => {
    if (buildingId) {
      setNewBrigadirData((prev) => ({
        ...prev,
        buildingIds: [buildingId],
      }));
    }
  }, [buildingId]);

  // estimateAmount bilan avtomatik to'ldirilganda tanlashni qo'shish
  // Faqat birinchi marta items yuklanganda yoki refetch qilinganda
  useEffect(() => {
    if (
      open &&
      items.length > 0 &&
      !resourcesLoading &&
      !hasAutoSelectedRef.current
    ) {
      // Har bir item uchun estimateAmount mavjud bo'lsa, avtomatik tanlash
      items.forEach((item) => {
        if (item.estimateAmount && item.estimateAmount > 0) {
          // Agar allaqachon tanlangan bo'lsa va quantity mavjud bo'lsa, o'tkazib yuboramiz
          const currentQty = quantities[item.resourceTypeId];
          const isSelected = selectedIds.includes(item.resourceTypeId);

          // Agar tanlanmagan yoki quantity 0 bo'lsa, tanlash va to'ldirish
          if (!isSelected || !currentQty || currentQty === 0) {
            // Avval tanlash (agar tanlanmagan bo'lsa)
            if (!isSelected) {
              toggleSelect(item.resourceTypeId, item);
            }
            // Keyin quantity ni estimateAmount bilan to'ldirish
            updateQuantity(item.resourceTypeId, item.estimateAmount);
          }
        }
      });
      hasAutoSelectedRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, open, resourcesLoading]);

  // items o'zgarganda, estimateAmount yangilanganda quantities ni yangilash
  // Bu refetch qilinganda yangi estimateAmount qiymatlarini ko'rsatish uchun
  useEffect(() => {
    if (open && items.length > 0 && !resourcesLoading) {
      items.forEach((item) => {
        if (item.estimateAmount !== null && item.estimateAmount !== undefined) {
          const currentQty = quantities[item.resourceTypeId];
          const isSelected = selectedIds.includes(item.resourceTypeId);
          const previousEstimateAmount =
            previousEstimateAmountsRef.current[item.resourceTypeId];

          // Agar item tanlangan bo'lsa va quantity mavjud bo'lsa
          if (isSelected && currentQty !== undefined && currentQty !== null) {
            // Agar oldingi estimateAmount mavjud bo'lsa va currentQty oldingi estimateAmount bilan bir xil bo'lsa
            // (ya'ni foydalanuvchi o'zgartirmagan), yangi estimateAmount bilan yangilash
            if (
              previousEstimateAmount !== undefined &&
              previousEstimateAmount !== null
            ) {
              // Oldingi estimateAmount bilan solishtirish (0.01 tolerance bilan)
              const isQtyEqualToPreviousEstimate =
                Math.abs(currentQty - previousEstimateAmount) < 0.01;

              if (isQtyEqualToPreviousEstimate) {
                // Foydalanuvchi o'zgartirmagan, yangi estimateAmount bilan yangilash
                updateQuantity(item.resourceTypeId, item.estimateAmount);
              }
            } else {
              // Oldingi estimateAmount mavjud emas (birinchi marta yoki yangi item)
              // Agar currentQty 0 bo'lsa yoki hozirgi estimateAmount bilan bir xil bo'lsa, yangilash
              if (
                currentQty === 0 ||
                Math.abs(currentQty - item.estimateAmount) < 0.01
              ) {
                updateQuantity(item.resourceTypeId, item.estimateAmount);
              }
            }
          }

          // Oldingi estimateAmount ni yangilash
          previousEstimateAmountsRef.current[item.resourceTypeId] =
            item.estimateAmount;
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, open, resourcesLoading]);

  // Modal yopilganda ref ni reset qilish va eski request'larni bekor qilish
  useEffect(() => {
    if (!open) {
      hasAutoSelectedRef.current = false;
      previousEstimateAmountsRef.current = {};
      
      // Cancel any pending API requests
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    }
  }, [open]);

  // Debounce + API Request Cancellation: amount o'zgarganda 500ms dan keyin avtomatik refetch
  // Eski (hali tugamagan) request'lar avtomatik cancel qilinadi
  useEffect(() => {
    if (!open || !work) return;

    // Birinchi marta yuklanganda ishlamasligi kerak
    if (amount === workAmount) return;

    const timeoutId = setTimeout(async () => {
      // 1. Eski API request'ni bekor qilish (agar hali tugamagan bo'lsa)
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }

      // 2. Yangi AbortController yaratish
      const newAbortController = new AbortController();
      abortControllerRef.current = newAbortController;

      try {
        // 3. workAmount ni yangilash
        setWorkAmount(amount);
        
        // 4. Auto-select ref ni reset qilish (yangi ma'lumotlar kelganda qayta tanlash uchun)
        hasAutoSelectedRef.current = false;
        
        // 5. API so'rovini yangi workAmount va AbortSignal bilan yuborish
        if (refetchResources) {
          await refetchResources(amount, newAbortController.signal);
        }
      } catch (error: any) {
        // AbortError'ni ignore qilamiz - bu normal holat (request cancel qilindi)
        if (error.name !== 'CanceledError' && error.name !== 'AbortError') {
          console.error('Error refetching resources:', error);
        }
      } finally {
        // 6. Agar bu hali eng oxirgi request bo'lsa, AbortController'ni tozalash
        if (abortControllerRef.current === newAbortController) {
          abortControllerRef.current = null;
        }
      }
    }, 500); // 500ms - tez va samarali ⚡

    // Cleanup: timeout va eski request'ni bekor qilish
    return () => {
      clearTimeout(timeoutId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount, open, work]);

  // Format number: 3 xonali format va kasr qismi faqat 3 xona
  const formatNumber = useCallback(
    (value: number | null | undefined): string => {
      if (value === null || value === undefined || isNaN(value)) {
        return '0';
      }
      const num = Number(value);
      // Kasr qismini 3 xonaga yaxlitlash
      const rounded = Math.round(num * 1000) / 1000;
      // 3 xonali formatda ko'rsatish
      return rounded.toLocaleString('en-US', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 3,
      });
    },
    []
  );

  // Format number with all decimal places
  const formatNumberWithDecimals = (value: number) => {
    const num = Number(value || 0);
    const parts = num.toString().split('.');
    const integerPart = parts[0];
    const decimalPart = parts[1] || '';
    const formattedInteger = parseInt(integerPart, 10).toLocaleString('en-US', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
    });
    return decimalPart
      ? `${formattedInteger}.${decimalPart}`
      : formattedInteger;
  };

  const getDisplayName = (name: string, max = 28) => {
    if (!name) return '-';
    return name.length > max ? name.slice(0, max) + '…' : name;
  };

  // Get all selected items for summary - useMemo bilan optimizatsiya
  // Faqat item.amount > 0 bo'lganlarni ko'rsatish (Омборда: 0 bo'lganlarni olib tashlash)
  const summaryItems = useMemo(() => {
    return getAllSelectedItems().filter((item) => {
      // Technique uchun amount tekshirilmaydi, Material va Instrument uchun tekshiriladi
      if (item.tab === 'TECHNIQUE') {
        return true;
      }
      // Material va Instrument uchun item.amount > 0 bo'lishi kerak
      return item.amount > 0;
    });
  }, [getAllSelectedItems, selectedIds, quantities]);

  const handleSubmit = async () => {
    // Permission tekshiruvi: isCreate va isUpdateStatus true bo'lishi kerak
    if (!permissions || !permissions.isCreate || !permissions.isUpdateStatus) {
      return;
    }

    if (
      !work ||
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
    ) {
      return;
    }

    setLoading(true);
    try {
      // Get selected resources - faqat "Танланган ресурслар:" bo'limidagi resurslar
      // summaryItems allaqachon filter qilingan: tanlangan va amount > 0 bo'lganlar
      const selectedResources = summaryItems;
      const resources = selectedResources.map(
        (
          item: ResourceItem & { tab: 'MATERIAL' | 'INSTRUMENT' | 'TECHNIQUE' }
        ) => {
          // Material va Instrument uchun unitPrice null, Technique uchun qiymat
          const isTechnique = item.tab === 'TECHNIQUE';
          const unitPriceValue = isTechnique
            ? unitPrices[item.resourceTypeId] || item.price || 0
            : null;

          return {
            resourceTypeId: item.resourceTypeId,
            unitPrice: unitPriceValue,
            amount: quantities[item.resourceTypeId] || 0,
            moneyTypeId: moneyTypeId || 1, // Default money type
          };
        }
      );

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

      const res = await createWorkOrder(requestData);
      if (res.success) {
        toast.success('Муваффақиятли');

        await onConfirm({
          requiredWorkId: work.requiredWorkId || work.id,
          bossId,
          start: startDate,
          end: endDate,
          comment: comment || null,
        });
        onOpenChange(false);
      } else {
        toast.error('Хатолик', res.message);
      }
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

  // Handle create brigadir
  const handleCreateBrigadir = useCallback(async () => {
    if (!newBrigadirData.fullName?.trim()) {
      toast.error('Xatolik', 'F.I.SH majburiy');
      return;
    }

    if (!newBrigadirData.phoneNumber?.trim()) {
      toast.error('Xatolik', 'Telefon raqam majburiy');
      return;
    }

    if (!/^\+998\d{9}$/.test(newBrigadirData.phoneNumber)) {
      toast.error('Xatolik', 'Telefon raqam formati: +998XXXXXXXXX');
      return;
    }

    if (!newBrigadirData.jobTitle?.trim()) {
      toast.error('Xatolik', 'Kasbi majburiy');
      return;
    }

    if (!chiefRole) {
      toast.error('Xatolik', 'Chief roli topilmadi');
      return;
    }

    setCreatingBrigadir(true);
    try {
      const createdChief = await chiefCreate({
        ...newBrigadirData,
        roles: [chiefRole],
      });

      toast.success('Muvaffaqiyatli', "Birgador qo'shildi");

      // Yangi brigadirni tanlash
      setBossId(createdChief.id);
      setBrigadirOpen(false);
      setShowCreateBrigadir(false);
      setBrigadirSearch('');

      // Formani tozalash
      setNewBrigadirData({
        fullName: '',
        phoneNumber: '',
        password: 'default123@',
        buildingIds: buildingId ? [buildingId] : [],
        salary: null,
        moneyTypeId: 1,
        jobTitle: '',
        roles: [],
        comment: null,
      });

      // Brigadirlar ro'yxatini yangilash
      await refetchBrigadirs();
    } catch (error: any) {
      console.error('Error creating brigadir:', error);
      toast.error(
        'Xatolik',
        error?.response?.data?.message || "Birgador qo'shishda xatolik"
      );
    } finally {
      setCreatingBrigadir(false);
    }
  }, [newBrigadirData, chiefRole, buildingId, toast, refetchBrigadirs]);

  // Filter brigadirs based on search
  const filteredBrigadirs = useMemo(() => {
    if (!brigadirSearch.trim()) return brigadirs;

    const searchLower = brigadirSearch.toLowerCase();
    return brigadirs.filter((chief: any) => {
      const name = (chief.fullName || chief.name || '').toLowerCase();
      const jobTitle = (chief.jobTitle || '').toLowerCase();
      const phone = (chief.phoneNumber || '').toLowerCase();
      return (
        name.includes(searchLower) ||
        jobTitle.includes(searchLower) ||
        phone.includes(searchLower)
      );
    });
  }, [brigadirs, brigadirSearch]);

  if (!work) return null;

  // Estimation progress: "Режа бўйича миқдор" = 100%, "Иш миқдори" шундан неча фоиз
  //   const plannedAmount = work.amount || 0;
  //   const currentProgressPercent = Math.max(
  //     0,
  //     Math.min(100, work.progress || 0)
  //   );
  //   const estimationPercent = (() => {
  //     if (!plannedAmount || !amount) return 0;
  //     const raw = (amount / plannedAmount) * 100;
  //     return Math.max(0, raw); // Allow values over 100%
  //   })();

  // Estimation progress
  const plannedAmount = work.amount || 0;
  const completedAmount = work.completedAmount || 0;

  // Hozirgi bajarilgan foiz (completedAmount asosida)
  const currentProgressPercent = (() => {
    if (!plannedAmount || !completedAmount) return 0;
    const raw = (completedAmount / plannedAmount) * 100;
    return Math.max(0, Math.min(100, raw));
  })();

  // Yangi amount qo'shilganda jami bo'ladigan foiz
  const estimationPercent = (() => {
    if (!plannedAmount || !amount) return 0;
    const totalAmount = completedAmount + amount;
    const raw = (totalAmount / plannedAmount) * 100;
    return Math.max(0, raw); // Allow values over 100%
  })();

  // Жами эҳтимолий фоиз: ҳозирги бажарилган + ушбу "Иш миқдори" қўшилганда
  // const totalPotentialPercent = Math.max(
  //   0,
  //   Math.min(100, currentProgressPercent + estimationPercent)
  // );

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-xl truncate">
              {work.workType} ({work.unit})
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto flex gap-4 pr-5">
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
                      <div className="flex items-center justify-end px-4 py-2 bg-gray-50 border-b">
                        <div className="text-sm text-gray-600">
                          Жами: {total}
                        </div>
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
                            const qty = quantities[item.resourceTypeId];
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
                                          Омборда: {formatNumber(item?.amount)}
                                        </span>
                                      )}
                                      {tab === 'TECHNIQUE' && (
                                        <span className="text-blue-600 font-medium">
                                          Бирлик нарх:{' '}
                                          {formatNumber(item?.price)}
                                        </span>
                                      )}
                                      <span className="text-gray-500">
                                        • Режада:{' '}
                                        {formatNumber(item?.planAmount)}
                                      </span>
                                      <span className="text-gray-500">
                                        • Ишлатилган:{' '}
                                        {formatNumber(item?.usedAmount)}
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
                                          value={
                                            qty !== undefined && qty !== null
                                              ? qty
                                              : item.estimateAmount || 0
                                          }
                                          onChange={(value) => {
                                            if (!isDisabled) {
                                              // Format value to 2 decimal places before saving
                                              const formattedValue =
                                                typeof value === 'number'
                                                  ? Number(value.toFixed(2))
                                                  : value;

                                              // Avval miqdor kiritilganda avtomatik tanlash (checkbox o'rniga)
                                              if (
                                                formattedValue > 0 &&
                                                !selectedIds.includes(
                                                  item.resourceTypeId
                                                )
                                              ) {
                                                toggleSelect(
                                                  item.resourceTypeId,
                                                  item
                                                );
                                              }
                                              // Miqdor 0 bo'lsa, tanlashdan olib tashlash
                                              if (
                                                formattedValue === 0 &&
                                                selectedIds.includes(
                                                  item.resourceTypeId
                                                )
                                              ) {
                                                toggleSelect(
                                                  item.resourceTypeId,
                                                  item
                                                );
                                              }

                                              // Keyin quantity ni yangilash
                                              updateQuantity(
                                                item.resourceTypeId,
                                                formattedValue
                                              );
                                            }
                                          }}
                                          onKeyDown={(
                                            e: React.KeyboardEvent
                                          ) => {
                                            if (
                                              e.key === 'Enter' &&
                                              !isDisabled
                                            ) {
                                              e.preventDefault();
                                              const currentIndex =
                                                items.findIndex(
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
                                        value={
                                          qty !== undefined && qty !== null
                                            ? qty
                                            : item.estimateAmount || 0
                                        }
                                        onChange={(value) => {
                                          if (!isDisabled) {
                                            // Format value to 2 decimal places before saving
                                            const formattedValue =
                                              typeof value === 'number'
                                                ? Number(value.toFixed(2))
                                                : value;

                                            // Material va Instrument uchun: agar item.amount === 0 bo'lsa, tanlashni oldini olish
                                            // (tab === 'MATERIAL' || tab === 'INSTRUMENT')
                                            if (
                                              (tab === 'MATERIAL' ||
                                                tab === 'INSTRUMENT') &&
                                              item.amount === 0
                                            ) {
                                              // Омборда: 0 bo'lsa, tanlashni oldini olish va quantity ni 0 qilish
                                              if (
                                                selectedIds.includes(
                                                  item.resourceTypeId
                                                )
                                              ) {
                                                toggleSelect(
                                                  item.resourceTypeId,
                                                  item
                                                );
                                              }
                                              updateQuantity(
                                                item.resourceTypeId,
                                                0
                                              );
                                              return;
                                            }

                                            // Avval miqdor kiritilganda avtomatik tanlash (checkbox o'rniga)
                                            if (
                                              formattedValue > 0 &&
                                              !selectedIds.includes(
                                                item.resourceTypeId
                                              )
                                            ) {
                                              toggleSelect(
                                                item.resourceTypeId,
                                                item
                                              );
                                            }
                                            // Miqdor 0 bo'lsa, tanlashdan olib tashlash
                                            if (
                                              formattedValue === 0 &&
                                              selectedIds.includes(
                                                item.resourceTypeId
                                              )
                                            ) {
                                              toggleSelect(
                                                item.resourceTypeId,
                                                item
                                              );
                                            }

                                            // Keyin quantity ni yangilash
                                            updateQuantity(
                                              item.resourceTypeId,
                                              formattedValue
                                            );
                                          }
                                        }}
                                        onKeyDown={(e: React.KeyboardEvent) => {
                                          if (
                                            e.key === 'Enter' &&
                                            !isDisabled
                                          ) {
                                            e.preventDefault();
                                            const currentIndex =
                                              items.findIndex(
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
                                  )}
                                </div>
                              </div>
                            );
                          })}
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
                            // const price = item.price || 0;
                            // const totalPrice = qty * price;
                            return (
                              <div
                                key={item.resourceTypeId}
                                className="flex items-center justify-between text-sm bg-white px-3 py-2 rounded border group"
                              >
                                <div className="flex items-center justify-between gap-2 flex-1">
                                  <span className="font-medium">
                                    {getDisplayName(item.materialType, 30)}
                                  </span>
                                  <span className="text-gray-500">
                                    {qty.toLocaleString('en-US', {
                                      minimumFractionDigits: 0,
                                      maximumFractionDigits: 3,
                                    })}{' '}
                                    {item.unit || 'дона'}
                                  </span>
                                  {/* <span className="text-gray-400">×</span>
                                  <span className="text-gray-500">
                                    {formatNumberWithDecimals(price)}
                                  </span> */}
                                </div>
                                {/* <div className="flex items-center gap-3">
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
                                </div> */}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* Details Sidebar */}
            <div className="w-80 border-l pl-4">
              <h3 className="font-semibold text-gray-900 mb-4">Детали</h3>

              <div className="space-y-4">
                {/* Row 1: Объект номи, Объект бўлими */}
                <div className="grid grid-cols-2 gap-3">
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
                          <SelectItem
                            key={building.id}
                            value={String(building.id)}
                          >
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
                      onValueChange={(value) =>
                        setBuildingSectionId(Number(value))
                      }
                      disabled
                    >
                      <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                        <SelectValue placeholder="Танланг" />
                      </SelectTrigger>
                      <SelectContent>
                        {buildingSection.map((section) => (
                          <SelectItem
                            key={section.id}
                            value={String(section.id)}
                          >
                            {section.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Row 2: Иш категорияси, Иш бирлиги */}
                <div className="grid grid-cols-2 gap-3">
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
                </div>

                {/* Row 3: Иш номи, Иш коди */}
                <div className="grid grid-cols-2 gap-3">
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
                </div>
                {/* <h1>mdkwendkw</h1> */}
                {/* Row 4: Иш миқдори, Бирлик нархи */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Иш миқдори <span className="text-red-500">*</span>
                    </label>
                    <FormattedNumberInput
                      value={amount}
                      onChange={(value) => {
                        setAmount(value);
                      }}
                      placeholder="0"
                      className="h-9 text-sm"
                      allowDecimals={true}
                    />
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
                </div>

                {/* Row 5: Умумий сумма (full width) */}
                <div>
                  <label className="block text-xs text-gray-600 mb-1">
                    Умумий сумма
                  </label>
                  <Input
                    value={`${formatNumberWithDecimals(
                      (amount || 0) * (unitPrice || 0)
                    )} UZS`}
                    readOnly
                    className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed font-semibold"
                  />
                </div>

                {/* Row 6: Progress bar va ma'lumotлар */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-2">
                      Бажарилиш
                    </label>
                    {/* Progress bar */}
                    <div className="mb-3">
                      <div
                        className={`relative h-2 bg-gray-100 rounded-full overflow-hidden border-2 transition-all ${
                          estimationPercent > 100
                            ? 'border-red-500'
                            : currentProgressPercent >= 100
                              ? 'border-green-500'
                              : estimationPercent > 20 ||
                                  currentProgressPercent >= 20
                                ? 'border-yellow-500'
                                : 'border-red-500'
                        }`}
                      >
                        {/* Estimation layer: "Иш миқдори" бўйича бўлиши мумкин бўлган фоиз */}
                        {estimationPercent > 0 && (
                          <div
                            className={`absolute inset-y-0 left-0 transition-all ${
                              estimationPercent > 100
                                ? 'bg-red-500'
                                : 'bg-cyan-400/50'
                            }`}
                            style={{
                              width: `${Math.min(100, estimationPercent)}%`,
                            }}
                          />
                        )}
                        {/* Actual progress layer */}
                        <div
                          className={`relative h-full transition-all ${
                            currentProgressPercent >= 100
                              ? 'bg-green-500'
                              : currentProgressPercent >= 20
                                ? 'bg-yellow-500'
                                : 'bg-red-500'
                          }`}
                          style={{ width: `${currentProgressPercent}%` }}
                        />
                      </div>
                    </div>
                    {/* Ma'lumotlar */}
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Бажарилган фоиз:</span>
                        <span className="font-semibold text-gray-900">
                          {formatNumber(currentProgressPercent)}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Эҳтимолий фоиз:</span>
                        <span className="font-semibold text-indigo-600">
                          {estimationPercent.toLocaleString('uz-UZ', {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                          })}
                          %
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">
                          Бажарилган миқдор:
                        </span>
                        <span className="font-semibold text-gray-900">
                          {formatNumber(work.completedAmount || 0)}{' '}
                          {work.unit || ''}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">
                          Режа бўйича миқдор:
                        </span>
                        <span className="font-semibold text-gray-900">
                          {formatNumber(work.amount || 0)} {work.unit || ''}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Row 6: Биргадир (full width) */}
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
                            {(selectedBrigadir as any).fullName ||
                              (selectedBrigadir as any).name}
                          </span>
                        ) : (
                          <span className="text-gray-500">Танланг</span>
                        )}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-[400px] p-0 flex flex-col"
                      style={{ maxHeight: '400px' }}
                      align="start"
                    >
                      <div
                        className="flex flex-col"
                        style={{ height: '400px' }}
                      >
                        <div className="px-3 py-2 border-b flex-shrink-0">
                          <h3 className="font-semibold text-gray-900 mb-2">
                            Биргадирни танланг
                          </h3>
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                              placeholder="Қидириш..."
                              value={brigadirSearch}
                              onChange={(e) =>
                                setBrigadirSearch(e.target.value)
                              }
                              className="pl-9 h-9"
                            />
                          </div>
                        </div>
                        <div className="overflow-y-auto flex-1 min-h-0">
                          {!showCreateBrigadir ? (
                            <>
                              {filteredBrigadirs.length > 0 ? (
                                filteredBrigadirs.map((chief: any) => {
                                  const name =
                                    chief.fullName || chief.name || '';
                                  const jobTitle = chief.jobTitle || '';
                                  const phone = chief.phoneNumber || '';
                                  const firstLetter = name
                                    .charAt(0)
                                    .toUpperCase();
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
                                })
                              ) : (
                                <div className="p-4 text-center space-y-3">
                                  <div className="text-sm text-gray-500">
                                    Натижа топилмади
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setShowCreateBrigadir(true)}
                                    className="w-full"
                                  >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Янги биргадир қўшиш
                                  </Button>
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="p-4 space-y-3">
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="font-semibold text-sm text-gray-900">
                                  Янги биргадир қўшиш
                                </h4>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setShowCreateBrigadir(false);
                                    setNewBrigadirData({
                                      fullName: '',
                                      phoneNumber: '',
                                      password: 'default123@',
                                      buildingIds: buildingId
                                        ? [buildingId]
                                        : [],
                                      salary: null,
                                      moneyTypeId: 1,
                                      jobTitle: '',
                                      roles: [],
                                      comment: null,
                                    });
                                  }}
                                  className="h-6 w-6 p-0"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>

                              <div className="space-y-2">
                                <div>
                                  <label className="block text-xs text-gray-600 mb-1">
                                    Ф.И.Ш{' '}
                                    <span className="text-red-500">*</span>
                                  </label>
                                  <Input
                                    value={newBrigadirData.fullName}
                                    onChange={(e) =>
                                      setNewBrigadirData({
                                        ...newBrigadirData,
                                        fullName: e.target.value,
                                      })
                                    }
                                    placeholder="Тўлиқ исм"
                                    className="h-8 text-sm"
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs text-gray-600 mb-1">
                                    Телефон рақами{' '}
                                    <span className="text-red-500">*</span>
                                  </label>
                                  <PhoneNumberInput
                                    value={newBrigadirData.phoneNumber}
                                    onChange={(val) =>
                                      setNewBrigadirData({
                                        ...newBrigadirData,
                                        phoneNumber: val,
                                      })
                                    }
                                    placeholder="+998 (XX) XXX-XX-XX"
                                    className="h-8 text-sm"
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs text-gray-600 mb-1">
                                    Касби{' '}
                                    <span className="text-red-500">*</span>
                                  </label>
                                  <Input
                                    value={newBrigadirData.jobTitle}
                                    onChange={(e) =>
                                      setNewBrigadirData({
                                        ...newBrigadirData,
                                        jobTitle: e.target.value,
                                      })
                                    }
                                    placeholder="Касби"
                                    className="h-8 text-sm"
                                  />
                                </div>
                              </div>

                              <Button
                                size="sm"
                                onClick={handleCreateBrigadir}
                                disabled={creatingBrigadir}
                                className="w-full bg-[#635bff] hover:bg-[#5548e6] text-white"
                              >
                                {creatingBrigadir
                                  ? 'Сакланилмоқда...'
                                  : 'Қўшиш'}
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Row 6: Бошланиш сана, Тугаш сана */}
                <div className="grid grid-cols-2 gap-3">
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
                </div>

                {/* Row 7: Изоҳ (full width) */}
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
                !permissions ||
                !permissions.isCreate ||
                !permissions.isUpdateStatus ||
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
