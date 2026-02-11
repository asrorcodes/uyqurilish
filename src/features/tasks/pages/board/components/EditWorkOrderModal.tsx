import { useState, useEffect, useMemo, useCallback } from 'react';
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
  Upload,
  Check,
  ChevronsUpDown,
  Wallet,
  Trash2,
  Eye,
  Plus,
  Undo2,
} from 'lucide-react';
import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';
import { PhoneNumberInput } from '@/components/common/inputs/PhoneNumberInput';
import { useBrigadirs } from '../../work-plan/hooks/useWorkPlan';
import { chiefCreate } from '@/features/chiefs/api/chiefApi';
import { useRoles } from '@/features/chiefs/hooks/useChiefs';
import type { ChiefCreateRequest } from '@/features/chiefs/types';
import { useEstimateResources } from '../hooks/useEstimateResources';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useBuildingSection } from '@/hooks/common/useBuildingSection';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import { cn } from '@/lib/utils';
import {
  getWorkOrder,
  updateWorkOrder,
  getWorkOrderResources,
  getWorkOrderPrePayments,
  updateWorkStatus,
  payWorkOrder,
  returnResources,
  consumeResourcesToWorkOrder,
  getResourceSelections,
  type UpdateWorkOrderRequest,
  type WorkOrderDetail,
  type WorkOrderResourceHistoryItem,
  type PrePaymentItem,
  type Files,
  type PayWorkOrderRequest,
  type ReturnResourceRequest,
  type ResourceSelectionItem,
} from '../api/boardApi';
import type { BoardWorkItem } from '../types';
import { useAppToast } from '@/components/common/Toast';
import { MoneyRequestDialog } from '../../works/components/MoneyRequestDialog';
import { api } from '@/shared/lib/axios';
import { ImagePreviewDialog } from '@/features/resources/components/ImagePreviewDialog';
import { WorkReportDialog } from '../../works/components/WorkReportDialog';
import { useAuthStore } from '@/features/auth/store/useAuthStore';

interface EditWorkOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: BoardWorkItem | null;
  onSuccess?: () => void;
  permissions?: {
    isRequestMoney: boolean;
    isCreate: boolean;
    isUpdateStatus: boolean;
    isUpdateChildStatus: boolean;
    isUpdate: boolean;
    isDelete: boolean;
  } | null;
  /** FOREMAN: "Якунланди" (Кутилмоқда) uchun PATCH PENDING yuboriladi */
  isForeman?: boolean;
  /** WAREHOUSEMAN: "Олинган аванслар" bloki yashiriladi */
  isWarehouseman?: boolean;
}

export const EditWorkOrderModal = ({
  open,
  onOpenChange,
  work,
  onSuccess,
  permissions,
  isForeman = false,
  isWarehouseman = false,
}: EditWorkOrderModalProps) => {
  const { user } = useAuthStore();
  const isAdmin = (user?.roles ?? []).some((r) => String(r).toUpperCase() === 'ADMIN');
  const canShowAddResource = isWarehouseman || isAdmin;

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
  const [fetching, setFetching] = useState(false);
  const [workOrderDetail, setWorkOrderDetail] =
    useState<WorkOrderDetail | null>(null);
  const [requiredWorkId, setRequiredWorkId] = useState<number | null>(null);
  const [currentStatus, setCurrentStatus] = useState<
    'IN_PROGRESS' | 'FINISHED' | 'ARCHIVED' | null
  >(null);
  const [statusChanging, setStatusChanging] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const toast = useAppToast();

  // Hooks for dropdowns
  const { buildings } = useBuildings();
  const { buildingSection } = useBuildingSection(buildingId);

  // Dropdown states - all closed by default
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [prePaymentsOpen, setPrePaymentsOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [brigadirOpen, setBrigadirOpen] = useState(false);
  const [brigadirSearch, setBrigadirSearch] = useState('');
  const [addResourcePopoverOpen, setAddResourcePopoverOpen] = useState(false);
  const [addResourceSearch, setAddResourceSearch] = useState('');
  const [addResourceList, setAddResourceList] = useState<ResourceSelectionItem[]>([]);
  const [addResourceListLoading, setAddResourceListLoading] = useState(false);
  const [addResourceListError, setAddResourceListError] = useState<string | null>(null);
  /** Popover ichida har bir resurs uchun kiritilgan miqdor (Qo'shish dan oldin) */
  const [addResourceQuantities, setAddResourceQuantities] = useState<Record<number, number>>({});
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

  // Files state
  const [files, setFiles] = useState<Files[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  const [reportOpen, setReportOpen] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<any | null>(null);
  const [reportWorkOrderId, setReportWorkOrderId] = useState<number | null>(
    null
  );
  const [bossName, setReportBossName] = useState<string>('');

  // Resource history filter tab
  const [historyTab, setHistoryTab] = useState<
    'all' | 'material' | 'instrument' | 'technique'
  >('all');
  const [historyItems, setHistoryItems] = useState<
    WorkOrderResourceHistoryItem[]
  >([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Pre-payments state
  const [prePayments, setPrePayments] = useState<PrePaymentItem[]>([]);
  const [prePaymentsLoading, setPrePaymentsLoading] = useState(false);
  const [prePaymentsError, setPrePaymentsError] = useState<string | null>(null);
  const [prePaymentsSum, setPrePaymentsSum] = useState<number>(0);
  const [prePaymentsRest, setPrePaymentsRest] = useState<number>(0);

  const [moneyRequestOpen, setMoneyRequestOpen] = useState(false);

  // Return resource modal state
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [selectedReturnItem, setSelectedReturnItem] =
    useState<WorkOrderResourceHistoryItem | null>(null);
  const [returnAmount, setReturnAmount] = useState<number>(0);
  const [returning, setReturning] = useState(false);

  // Details bo'limида ўзгариш бор-йўқлигини кузатиш
  const [isDetailsDirty, setIsDetailsDirty] = useState(false);

  const { brigadirs, refetch: refetchBrigadirs } = useBrigadirs(
    requiredWorkId || undefined
  );
  const { chiefRole } = useRoles();

  // Get selected brigadir for display
  const selectedBrigadir = brigadirs.find((chief: any) => chief.id === bossId);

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

  // Estimate Resources hook (yangi API endpoint)
  // open prop: dropdown ochilganda API so'rov yuborish uchun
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
    open: open && !!work && resourcesOpen, // Dropdown ochilganda API so'rov yuborish
    // Resursлар endpoint'i uchun requiredWorkId:
    // avval local requiredWorkId (API response'dan kelgan), bo'lmasa work.requiredWorkId, bo'lmasa work.id ishlatiladi
    requiredWorkId: requiredWorkId ?? work?.requiredWorkId ?? work?.id,
    // workAmount sifatida "Иш миқдори" ni yuboramiz
    workAmount: amount || 0,
  });

  // Fetch work order details when modal opens
  useEffect(() => {
    if (work && open && work.id) {
      const fetchWorkOrder = async () => {
        setFiles([]);
        setFetching(true);
        try {
          const detail = await getWorkOrder(work.id);
          setWorkOrderDetail(detail);
          setFiles(detail.files);

          handleViewReport(detail.id, detail.bossId, detail.bossName);

          // Find building ID from name (buildings may not be loaded yet, so we check)
          if (buildings.length > 0) {
            const building = buildings.find(
              (b) => b.name === detail.buildingName
            );
            if (building) {
              setBuildingId(building.id);
            }
          }

          // Set form values from API response
          setCategoryName(detail.workCategory || '');
          setWorkTypeName(detail.workType || '');
          // workCode ni avval detail.workCode dan, keyin work.workCode dan olamiz
          setWorkCode(detail.workCode || work.workCode || '');
          setUnit(detail.unit || '');
          setAmount(detail.amount || 0);
          setUnitPrice(detail.unitPrice || 0);
          // Пул тури - agar null bo'lsa, avtomatik 1 qiymatni olsin
          setMoneyTypeId(1); // Default UZS, API response'da yo'q
          setBossId(detail.bossId || null);
          setStartDate(detail.start || '');
          setEndDate(detail.end || '');
          setComment(detail.comment || '');
          // requiredWorkId ni API response'dan olish (avval detail.requiredWorkId, keyin work.requiredWorkId, keyin work.id)
          setRequiredWorkId(
            detail.requiredWorkId || work.requiredWorkId || work.id || null
          );
          setFiles(detail.files);
          // Set current status
          if (
            work.status === 'IN_PROGRESS' ||
            work.status === 'FINISHED' ||
            (work.status as any) === 'ARCHIVED'
          ) {
            setCurrentStatus(
              work.status as 'IN_PROGRESS' | 'FINISHED' | 'ARCHIVED'
            );
          }
        } catch (error: any) {
          console.error('Error fetching work order:', error);
          toast.error(
            'Xatolik',
            error?.response?.data?.message || "Ma'lumot yuklashda xatolik"
          );
        } finally {
          setFetching(false);
        }
      };

      fetchWorkOrder();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work?.id, open]);

  // Find building ID from name when buildings are loaded
  useEffect(() => {
    if (workOrderDetail && buildings.length > 0 && !buildingId) {
      const building = buildings.find(
        (b) => b.name === workOrderDetail.buildingName
      );
      if (building) {
        setBuildingId(building.id);
      }
    }
  }, [workOrderDetail, buildings, buildingId]);

  // Find building section ID when building is set and sections are loaded
  useEffect(() => {
    if (
      workOrderDetail &&
      buildingId &&
      buildingSection.length > 0 &&
      !buildingSectionId
    ) {
      const section = buildingSection.find(
        (s) => s.name === workOrderDetail.buildingSection
      );
      if (section) {
        setBuildingSectionId(section.id);
      }
    }
  }, [workOrderDetail, buildingId, buildingSection, buildingSectionId]);

  // Reset form when modal closes
  useEffect(() => {
    if (!open) {
      setWorkOrderDetail(null);
      setBuildingId(null);
      setBuildingSectionId(null);
      setCategoryName('');
      setWorkTypeName('');
      setWorkCode('');
      setUnit('');
      setAmount(0);
      setUnitPrice(0);
      setMoneyTypeId(null);
      setBossId(null);
      setStartDate('');
      setEndDate('');
      setComment('');
      setFiles([]);
      setRequiredWorkId(null);
      setCurrentStatus(null);
      setIsDetailsDirty(false);
      setShowCreateBrigadir(false);
      setBrigadirSearch('');
      setNewBrigadirData({
        fullName: '',
        phoneNumber: '',
        password: 'default123@',
        buildingIds: [],
        salary: null,
        moneyTypeId: 1,
        jobTitle: '',
        roles: [],
        comment: null,
      });
      // Barcha dropdown'larni yopish
      setResourcesOpen(false);
      setHistoryOpen(false);
      setPrePaymentsOpen(false);
      setFilesOpen(false);
    }
  }, [open]);

  // Update newBrigadirData when buildingId changes
  useEffect(() => {
    if (buildingId) {
      setNewBrigadirData((prev) => ({
        ...prev,
        buildingIds: [buildingId],
      }));
    }
  }, [buildingId]);

  const handleViewReport = useCallback(
    async (id: number, boosId: number, bossName: string) => {
      try {
        setReportLoading(true);
        setReportWorkOrderId(id);
        setReportBossName(bossName);
        const res = await api.get(`/reports/works/chiefs/${boosId}`, {
          params: { workOrderId: id },
        });
        if (res.status < 400 && res.data?.data) {
          setReportData(res.data.data);
        } else {
          toast.error('Xatolik', 'Hisobot yuklashda xatolik');
        }
      } catch (e) {
        setReportData(null);
        toast.error('Xatolik', 'Hisobot yuklashda xatolik');
      } finally {
        setReportLoading(false);
      }
    },
    [toast]
  );

  // Format number with all decimal places
  const formatNumberWithDecimals = (value: number) => {
    const num = Number(value || 0);
    const parts = num.toString().split('.');
    const integerPart = parts[0];
    const decimalPart = parts[1] || '';
    const formattedInteger = parseInt(integerPart, 10).toLocaleString('uz-UZ');
    return decimalPart
      ? `${formattedInteger}.${decimalPart}`
      : formattedInteger;
  };

  const getDisplayName = (name: string, max = 28) => {
    if (!name) return '-';
    return name.length > max ? name.slice(0, max) + '…' : name;
  };

  // Get all selected items for summary
  const summaryItems = getAllSelectedItems();

  // Add resource popover: fetch from GET foreman/works/orders/resources/selections
  useEffect(() => {
    if (!addResourcePopoverOpen || buildingId == null) {
      if (!addResourcePopoverOpen) {
        setAddResourceList([]);
        setAddResourceListError(null);
      }
      return;
    }
    let cancelled = false;
    setAddResourceListLoading(true);
    setAddResourceListError(null);
    getResourceSelections(buildingId, {
      type: tab,
      page: 0,
      size: 100,
      search: addResourceSearch.trim() || undefined,
    })
      .then((res) => {
        if (!cancelled) {
          setAddResourceList(res.data || []);
        }
      })
      .catch((err: any) => {
        if (!cancelled) {
          setAddResourceListError(err?.response?.data?.message || 'Юкланмади');
          setAddResourceList([]);
        }
      })
      .finally(() => {
        if (!cancelled) setAddResourceListLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [addResourcePopoverOpen, buildingId, tab, addResourceSearch]);

  // Add resource popover: filter by search (client-side)
  const filteredAddResources = useMemo(() => {
    if (!addResourceSearch.trim()) return addResourceList;
    const q = addResourceSearch.trim().toLowerCase();
    return addResourceList.filter(
      (i) =>
        (i.materialType && i.materialType.toLowerCase().includes(q)) ||
        (i.code && i.code.toLowerCase().includes(q))
    );
  }, [addResourceList, addResourceSearch]);

  // Map API ResourceSelectionItem to hook ResourceItem shape for toggleSelect
  const selectionToResourceItem = useCallback(
    (api: ResourceSelectionItem) => ({
      materialType: api.materialType,
      code: api.code,
      amount: api.amount,
      price: 0,
      moneyType: '',
      moneyTypeId: 0,
      resourceTypeId: api.resourceTypeId,
      unit: api.unit,
      unitId: 0,
      sourceName: '',
      categoryName: '',
      categoryId: 0,
      sourceId: 0,
      comment: null,
      url: api.url,
      createdAt: '',
      favorite: api.isFavorite,
      planAmount: api.planAmount ?? undefined,
      usedAmount: api.usedAmount,
      estimateAmount: null,
    }),
    []
  );

  // Popover "Qo'shish": tanlangan miqdorda resurslarni Танланган ресурслар ga qo'shish (amount > 0 bo'lganlariga)
  const handleAddResourcesFromPopover = useCallback(() => {
    const toAdd = Object.entries(addResourceQuantities).filter(
      ([_, qty]) => typeof qty === 'number' && qty > 0
    );
    toAdd.forEach(([idStr, qty]) => {
      const id = Number(idStr);
      const item = addResourceList.find((i) => i.resourceTypeId === id);
      if (item && item.amount > 0) {
        if (!selectedIds.includes(id)) {
          toggleSelect(id, selectionToResourceItem(item) as Parameters<typeof toggleSelect>[1]);
        }
        updateQuantity(id, qty);
      }
    });
    setAddResourceQuantities({});
    setAddResourcePopoverOpen(false);
    setAddResourceSearch('');
  }, [addResourceQuantities, addResourceList, selectedIds, toggleSelect, updateQuantity, selectionToResourceItem]);

  //   const resourcesTotalAmount = summaryItems.reduce((sum, item) => {
  //     const qty = quantities[item.resourceTypeId] ?? 0;
  //     const price = item.price || 0;
  //     return sum + qty * price;
  //   }, 0);

  const handleSubmit = async () => {
    // Permission tekshiruvi: isUpdate true bo'lishi kerak
    if (!permissions || !permissions.isUpdate) {
      return;
    }

    if (
      !work ||
      !work.id ||
      !buildingId ||
      !buildingSectionId ||
      !categoryName ||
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
      // Get selected resources
      const selectedResources = getAllSelectedItems();
      const resources = selectedResources.map((item) => {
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
      });

      // Determine status based on work status
      const status =
        work.status === 'FINISHED'
          ? 'COMPLETED'
          : work.status === 'IN_PROGRESS'
            ? 'IN_PROGRESS'
            : 'CREATED';

      // Update work order request
      const requestData: UpdateWorkOrderRequest = {
        categoryName,
        workTypeName,
        // Agar workCode bo'sh bo'lsa, workOrderDetail'dan yoki work object'dan olamiz
        workCode: workCode || workOrderDetail?.workCode || work?.workCode || '',
        unit,
        boosId: bossId,
        amount,
        unitPrice,
        moneyTypeId: moneyTypeId || 1,
        start: startDate,
        end: endDate,
        requiredWorkId: requiredWorkId || work.requiredWorkId || work.id,
        status: status as 'CREATED' | 'IN_PROGRESS' | 'COMPLETED',
        comment: comment || null,
        resources,
      };

      await updateWorkOrder(work.id, requestData);
      toast.success('Muvaffaqiyatli', 'Иш янгиланди');
      onSuccess?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error('Error updating work order:', error);
      toast.error(
        'Xatolik',
        error?.response?.data?.message || 'Янгилашда хатолик'
      );
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  };

  const formatDateDisplay = (dateString: string) => {
    if (!dateString) return '—';
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  };

  const handleOpenReturnModal = (item: WorkOrderResourceHistoryItem) => {
    setSelectedReturnItem(item);
    setReturnAmount(0);
    setReturnModalOpen(true);
  };

  const handleReturnResource = async () => {
    if (!selectedReturnItem || returnAmount <= 0) {
      toast.error('Xatolik', 'Миқдор киритилмади');
      return;
    }

    if (returnAmount > selectedReturnItem.amount) {
      toast.error('Xatolik', 'Қайтариш миқдори жами миқдордан ошмаслиги керак');
      return;
    }

    setReturning(true);
    try {
      const requestData: ReturnResourceRequest[] = [
        {
          id: selectedReturnItem.id,
          amount: returnAmount,
        },
      ];
      await returnResources(requestData);
      toast.success('Muvaffaqiyatli', 'Ресурс қайтарилди');
      setReturnModalOpen(false);
      setSelectedReturnItem(null);
      setReturnAmount(0);
      // Refresh history
      if (work?.id) {
        const data = await getWorkOrderResources(work.id);
        setHistoryItems(data || []);
      }
    } catch (error: any) {
      console.error('Error returning resource:', error);
      toast.error(
        'Xatolik',
        error?.response?.data?.message || 'Қайтаришда хатолик'
      );
    } finally {
      setReturning(false);
    }
  };

  // Fetch resource usage history for "Ресурслар ишлатиш тарихи"
  // Dropdown ochilganda (historyOpen === true) so'rov yuboriladi
  useEffect(() => {
    if (!historyOpen || !work?.id) return;

    const fetchHistory = async () => {
      try {
        setHistoryLoading(true);
        setHistoryError(null);
        const data = await getWorkOrderResources(work.id);
        setHistoryItems(data || []);
      } catch (error: any) {
        console.error('Error fetching work order resources history:', error);
        setHistoryItems([]);
        setHistoryError(
          error?.response?.data?.message ||
            error?.message ||
            'Ресурслар тарихи юклашда хатолик'
        );
      } finally {
        setHistoryLoading(false);
      }
    };

    fetchHistory();
  }, [historyOpen, work?.id]);

  // Fetch pre-payments for "Olingan avanslar"
  // Dropdown ochilganda (prePaymentsOpen === true) so'rov yuboriladi
  useEffect(() => {
    if (prePaymentsOpen && work?.id) {
      const fetchPrePayments = async () => {
        try {
          setPrePaymentsLoading(true);
          setPrePaymentsError(null);
          const response = await getWorkOrderPrePayments(work.id);
          const payments = response.data || [];
          setPrePayments(payments);
          const sum = payments.reduce((acc: number, item: PrePaymentItem) => acc + (item.amount || 0), 0);
          setPrePaymentsSum(sum);
          // Rest = totalPrice - paidAmount (yoki workOrderDetail'dan)
          const totalPrice = (workOrderDetail?.amount || 0) * (workOrderDetail?.unitPrice || 0);
          const paidAmount = workOrderDetail?.prePaymentAmount || 0;
          setPrePaymentsRest(totalPrice - paidAmount);
        } catch (error: any) {
          console.error('Error fetching pre-payments:', error);
          setPrePayments([]);
          setPrePaymentsError(
            error?.response?.data?.message ||
              error?.message ||
              'Аванслар юклашда хатолик'
          );
        } finally {
          setPrePaymentsLoading(false);
        }
      };

      fetchPrePayments();
    } else {
      // Dropdown yopilganda state'ni tozalash
      setPrePayments([]);
      setPrePaymentsError(null);
      setPrePaymentsSum(0);
      setPrePaymentsRest(0);
    }
  }, [prePaymentsOpen, work?.id, workOrderDetail]);

  // File upload handlers
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    const res = await handleImageUpload(selectedFiles[0]);
    if (res) {
      //   setFiles((prev) => [...prev, ...newFiles]);
    }
  };

  // Handle image upload
  const handleImageUpload = async (imageFile: File): Promise<Files | null> => {
    if (!imageFile) {
      toast.error('Xatolik', 'Rasm tanlang');
      return null;
    }

    if (imageFile.size > 1024 * 1024) {
      toast.error('Xatolik', "Rasm hajmi 1MB dan katta bo'lmasligi kerak");
      return null;
    }

    const formData = new FormData();
    formData.append('image', imageFile);

    try {
      const res = await api.post<{
        data: Files;
        message: string | null;
        statusCode: number;
        metadata: any;
      }>(`/files/${work?.id}/images?type=WORK_ORDER`, formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      if (res.status < 400) {
        toast.success('Muvaffaqiyatli', 'Rasm yuklandi');

        // yangi faylni olish
        const newFile = res.data.data;

        // files state ga qo‘shish
        setFiles((prev) => [...prev, newFile]);
      } else {
        toast.error('Xatolik', 'Rasm yuklashda xatolik');
      }

      return res.data.data;
    } catch (error: any) {
      console.error('Upload error:', error);
      const errorMessage =
        error?.response?.data?.message || 'Rasm yuklashda xatolik';
      toast.error('Xatolik', errorMessage);
      return null;
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);

    const droppedFiles = Array.from(e.dataTransfer.files);
    const res = await handleImageUpload(droppedFiles[0]);
    if (res) {
      //   setFiles((prev) => [...prev, ...newFiles]);
    }
  };

  const handleDragOver = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleRemoveFile = async (path: string) => {
    try {
      const result = await api.delete(`/files`, {
        params: { path },
      });
      if (result.status < 400) {
        toast.success('Муваффақиятли', 'Расм ўчирилди');
        setFiles((prev) => prev.filter((f) => f.filePath !== path));
      } else {
        toast.error('Хатолик', 'Расм ўчиришда хатолик');
      }
      return true;
    } catch (error: any) {
      console.error('Хатолик:', error);
      const errorMessage =
        error?.response?.data?.message || 'Расм ўчиришда хатолик';
      toast.error('Хатолик', errorMessage);
      return false;
    }
  };

  // Money request handlers
  // Transform BoardWorkItem to WorkItem format for MoneyRequestDialog
  const workItemForMoneyRequest = useMemo(() => {
    if (!work || !workOrderDetail) return null;

    return {
      id: work.id,
      workType: workOrderDetail.workType,
      workTypeId: 0,
      workCode: workCode || workOrderDetail.workCode || '',
      categoryName: workOrderDetail.workCategory,
      bossName: workOrderDetail.bossName,
      boosId: workOrderDetail.bossId,
      unit: workOrderDetail.unit,
      unitId: 0,
      amount: workOrderDetail.amount,
      moneyType: moneyTypeId === 1 ? 'UZS' : 'USD',
      moneyTypeId: moneyTypeId || 1,
      unitPrice: workOrderDetail.unitPrice,
      requisitionStatus: 'IN_PROGRESS' as const,
      status: 'IN_PROGRESS' as const,
      buildingName: workOrderDetail.buildingName,
      buildingId: 0,
      buildingSectionName: workOrderDetail.buildingSection,
      buildingSectionId: 0,
      requisitionId: 0,
      requiredWorkId: workOrderDetail.requiredWorkId || work.id,
      start: workOrderDetail.start,
      end: workOrderDetail.end,
      comment: null,
      finance: {
        moneyType: moneyTypeId === 1 ? 'UZS' : 'USD',
        moneyTypeId: moneyTypeId || 1,
        total: (workOrderDetail.amount || 0) * (workOrderDetail.unitPrice || 0),
        made: workOrderDetail.prePaymentAmount || 0,
        rest: workOrderDetail.remainAmount || 0,
      },
    };
  }, [work, workOrderDetail, workCode, moneyTypeId]);

  //   const handleMoneyRequestSubmit = async (amount: number, comment: string) => {
  //     // Permission tekshiruvi: isRequestMoney true bo'lishi kerak
  //     if (!permissions || !permissions.isRequestMoney) {
  //       toast.error('Xatolik', 'Пул бериш учун рухсат йўқ');
  //       return;
  //     }

  //     if (!work?.id) {
  //       toast.error('Xatolik', 'Иш ID топилмади');
  //       return;
  //     }

  //     try {
  //       // Use new payWorkOrder API
  //       const payRequest: PayWorkOrderRequest = {
  //         id: work.id,
  //         amount,
  //         comment: comment || '',
  //       };

  //       await payWorkOrder(payRequest);

  //       // Refresh work order detail to get updated remainAmount
  //       if (work?.id) {
  //         const updatedDetail = await getWorkOrder(work.id);
  //         setWorkOrderDetail(updatedDetail);
  //       }
  //       if (onSuccess) {
  //         onSuccess();
  //       }
  //     } catch (error: any) {
  //       console.error('Error paying work order:', error);
  //       throw error; // Re-throw so MoneyRequestDialog can handle it
  //     }
  //   };

  // Handle spend resources - same as handleSubmit but with selected resources
  const handleMoneyRequestSubmit = async (amount: number, comment: string) => {
    // Permission tekshiruvi: isRequestMoney true bo'lishi kerak
    if (!permissions || !permissions.isRequestMoney) {
      toast.error('Xatolik', 'Пул бериш учун рухсат йўқ');
      return;
    }

    if (!work?.id) {
      toast.error('Xatolik', 'Иш ID топилмади');
      return;
    }

    try {
      // Use new payWorkOrder API
      const payRequest: PayWorkOrderRequest = {
        id: work.id,
        amount,
        comment: comment || '',
      };

      await payWorkOrder(payRequest);
      // Refresh work order detail to get updated remainAmount
      if (work?.id) {
        const updatedDetail = await getWorkOrder(work.id);
        setWorkOrderDetail(updatedDetail);

        // Pre-payments ro'yxatini ham yangilash
        try {
          const response = await getWorkOrderPrePayments(work.id);
          const payments = response.data || [];
          setPrePayments(payments);
          const sum = payments.reduce((acc: number, item: PrePaymentItem) => acc + (item.amount || 0), 0);
          setPrePaymentsSum(sum);
          // Rest = totalPrice - paidAmount
          const totalPrice = (updatedDetail.amount || 0) * (updatedDetail.unitPrice || 0);
          const paidAmount = updatedDetail.prePaymentAmount || 0;
          setPrePaymentsRest(totalPrice - paidAmount);
        } catch (error) {
          console.error('Error refreshing pre-payments:', error);
        }
      }

      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      console.error('Error paying work order:', error);
      throw error; // Re-throw so MoneyRequestDialog can handle it
    }
  };

  const handleSpendResources = async () => {
    if (
      !work ||
      !work.id ||
      !buildingId ||
      !buildingSectionId ||
      !categoryName ||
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

    const selectedResources = getAllSelectedItems();
    if (selectedResources.length === 0) {
      toast.error('Xatolik', 'Ресурслар танланмаган');
      return;
    }

    setLoading(true);
    try {
      // Get selected resources
      const resources = selectedResources.map((item) => {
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
      });

      if (isWarehouseman) {
        // WAREHOUSEMAN: POST /foreman/works/orders/resources/all
        const payload = resources.map((r) => ({
          resourceTypeId: r.resourceTypeId,
          unitPrice: typeof r.unitPrice === 'number' ? r.unitPrice : 0,
          amount: r.amount,
          moneyTypeId: r.moneyTypeId,
          workOrderId: work.id,
        }));
        await consumeResourcesToWorkOrder(payload);
        toast.success('Muvaffaqiyatli', 'Ресурслар сарфланди');
      } else {
        // Determine status based on work status
        const status =
          work.status === 'FINISHED'
            ? 'COMPLETED'
            : work.status === 'IN_PROGRESS'
              ? 'IN_PROGRESS'
              : 'CREATED';

        // Update work order request with resources
        const requestData: UpdateWorkOrderRequest = {
          categoryName,
          workTypeName,
          workCode: workCode || workOrderDetail?.workCode || work?.workCode || '',
          unit,
          boosId: bossId,
          amount,
          unitPrice,
          moneyTypeId: moneyTypeId || 1,
          start: startDate,
          end: endDate,
          requiredWorkId: requiredWorkId || work.requiredWorkId || work.id,
          status: status as 'CREATED' | 'IN_PROGRESS' | 'COMPLETED',
          comment: comment || null,
          resources,
        };

        await updateWorkOrder(work.id, requestData);
        toast.success('Muvaffaqiyatli', 'Ресурслар сарфланди ва иш янгиланди');
      }

      // Tanlangan resurslarni tozalash
      selectedResources.forEach((item) => {
        updateQuantity(item.resourceTypeId, 0);
        toggleSelect(item.resourceTypeId, item);
      });

      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      console.error('Error spending resources:', error);
      toast.error(
        'Xatolik',
        error?.response?.data?.message || 'Ресурсларни сарфлашда хатолик'
      );
    } finally {
      setLoading(false);
    }
  };

  // Handle status change (FOREMAN: "Якунланди" → PATCH PENDING)
  const handleStatusChange = async (
    newStatus: 'IN_PROGRESS' | 'COMPLETED' | 'ARCHIVED'
  ) => {
    if (!work?.id || statusChanging) return;

    setStatusChanging(true);
    try {
      const apiStatus =
        newStatus === 'COMPLETED' && isForeman ? 'PENDING' : newStatus;
      await updateWorkStatus(work.id, apiStatus);
      // Map API status to local status
      const mappedStatus =
        newStatus === 'COMPLETED'
          ? 'FINISHED'
          : newStatus === 'ARCHIVED'
            ? 'ARCHIVED'
            : 'IN_PROGRESS';
      setCurrentStatus(mappedStatus);
      toast.success('Muvaffaqiyatli', 'Статус ўзгартирилди');
      if (onSuccess) {
        onSuccess();
      }
    } catch (error: any) {
      console.error('Error updating status:', error);
      toast.error(
        'Xatolik',
        error?.response?.data?.message || 'Статусни ўзгартиришда хатолик'
      );
    } finally {
      setStatusChanging(false);
    }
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
      setIsDetailsDirty(true);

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

  if (!work) return null;
  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-xl">
              <div className="flex items-center gap-4 ">
                {/* Left side: Unit and Work name */}
                <div className="flex items-center gap-2  ">
                  {workCode && (
                    <span className="text-gray-500 font-medium">
                      {workCode}
                    </span>
                  )}
                  {workTypeName && (
                    <span className="text-gray-900 font-semibold truncate">
                      {workTypeName}
                    </span>
                  )}
                  {unit && <span className="text-gray-500">({unit})</span>}
                </div>

                {/* Right side: Status, Money Request button, and Details */}
                <div className="flex items-center gap-2 flex-shrink-0 ">
                  {permissions?.isUpdateChildStatus &&
                    (currentStatus || work.status) && (
                      <Select
                        value={
                          (currentStatus || work.status) === 'FINISHED'
                            ? 'COMPLETED'
                            : (currentStatus || work.status) === 'ARCHIVED'
                              ? 'ARCHIVED'
                              : currentStatus || work.status || ''
                        }
                        onValueChange={(value) => {
                          if (
                            value === 'IN_PROGRESS' ||
                            value === 'COMPLETED' ||
                            value === 'ARCHIVED'
                          ) {
                            handleStatusChange(value);
                          }
                        }}
                        disabled={statusChanging}
                      >
                        <SelectTrigger
                          className={cn(
                            'h-8 px-3 text-sm font-medium rounded-md border',
                            (currentStatus || work.status) === 'IN_PROGRESS' &&
                              'bg-blue-100 text-blue-700 hover:bg-blue-200 border-blue-200',
                            (currentStatus || work.status) === 'FINISHED' &&
                              'bg-green-100 text-green-700 hover:bg-green-200 border-green-200',
                            (currentStatus || work.status) === 'ARCHIVED' &&
                              'bg-gray-100 text-gray-700 hover:bg-gray-200 border-gray-200'
                          )}
                        >
                          <SelectValue>
                            {(currentStatus || work.status) === 'IN_PROGRESS' &&
                              'Жараёнда'}
                            {(currentStatus || work.status) === 'FINISHED' &&
                              'Якунланди'}
                            {(currentStatus || work.status) === 'ARCHIVED' &&
                              'Архив'}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="IN_PROGRESS">Жараёнда</SelectItem>
                          <SelectItem value="COMPLETED">Якунланди</SelectItem>
                          <SelectItem value="ARCHIVED">Архив</SelectItem>
                        </SelectContent>
                      </Select>
                    )}
                  {permissions?.isRequestMoney &&
                    workOrderDetail &&
                    workOrderDetail.remainAmount > 0 && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setMoneyRequestOpen(true)}
                        className="bg-[#635bff] text-white hover:bg-[#5548e6] hover:text-white border-[#635bff] h-8 px-3 text-sm font-medium rounded-md flex items-center gap-2"
                      >
                        <Wallet className="w-4 h-4" />
                        Пул бериш
                      </Button>
                    )}
                  {/* <div className="h-6 w-px bg-gray-300 mx-1"></div> */}
                </div>
              </div>
            </DialogTitle>
          </DialogHeader>

          {work && (
            <>
              <div className="flex-1 overflow-y-auto flex gap-4 pr-5">
                {/* Main Content */}
                <div className="flex-1 space-y-4">
                  {/* Resources Secti  on - ResourcePooling UI - Dropdown */}
                  <div className="border rounded-lg overflow-hidden">
                    <button
                      onClick={() => {
                        const newState = !resourcesOpen;
                        setResourcesOpen(newState);
                        // Dropdown ochilganda API so'rov yuborish
                        if (newState && refetchResources) {
                          refetchResources();
                        }
                      }}
                      className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Package size={18} className="text-gray-600" />
                        <span className="font-medium text-gray-900">
                          Ресурслар
                        </span>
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
                          {!isWarehouseman && (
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
                          )}
                          {canShowAddResource && (
                            <Popover
                              open={addResourcePopoverOpen}
                              onOpenChange={(open) => {
                                setAddResourcePopoverOpen(open);
                                if (!open) {
                                  setAddResourceSearch('');
                                  setAddResourceQuantities({});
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
                                className="w-[400px] h-[420px] p-0 flex flex-col overflow-hidden z-[100]"
                                align="end"
                              >
                                <div className="flex flex-col h-full min-h-0 flex-1">
                                  <div className="px-3 py-2 border-b flex-shrink-0">
                                    <h3 className="font-semibold text-gray-900 mb-2">
                                      Ресурсни танланг
                                    </h3>
                                    <div className="relative">
                                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                                      <Input
                                        placeholder="Қидириш..."
                                        value={addResourceSearch}
                                        onChange={(e) =>
                                          setAddResourceSearch(e.target.value)
                                        }
                                        className="pl-9 h-9"
                                      />
                                    </div>
                                  </div>
                                  <div
                                    className="overflow-y-auto overscroll-contain flex-shrink min-h-0"
                                    style={{ maxHeight: '264px' }}
                                    onWheel={(e) => e.stopPropagation()}
                                  >
                                    {addResourceListLoading ? (
                                      <div className="p-6 text-center text-sm text-gray-500">
                                        Юкланмоқда...
                                      </div>
                                    ) : addResourceListError ? (
                                      <div className="p-4 text-center text-sm text-red-600">
                                        {addResourceListError}
                                      </div>
                                    ) : !buildingId ? (
                                      <div className="p-4 text-center text-sm text-gray-500">
                                        Бинони танланг
                                      </div>
                                    ) : filteredAddResources.length > 0 ? (
                                      filteredAddResources.map((item) => {
                                        const qty = addResourceQuantities[item.resourceTypeId] ?? 0;
                                        const isDisabled = item.amount <= 0;
                                        return (
                                          <div
                                            key={item.resourceTypeId}
                                            className={`flex items-center gap-3 px-3 py-2 border-b border-gray-100 last:border-b-0 ${
                                              isDisabled
                                                ? 'opacity-60 pointer-events-none bg-gray-50'
                                                : 'hover:bg-gray-50'
                                            }`}
                                          >
                                            {/* <div className="flex-shrink-0 w-10 h-10 rounded-full bg-[#635bff]/20 flex items-center justify-center text-[#635bff] font-semibold">
                                              {firstLetter}
                                            </div> */}
                                            <div className="flex-1 min-w-0">
                                              <div className="font-semibold text-gray-900 truncate flex items-center gap-2 flex-wrap">
                                                <span>{item.materialType || '—'}</span>
                                                <span className="text-gray-500 font-normal text-sm shrink-0">
                                                  Omborda: {item.amount}
                                                </span>
                                              </div>
                                              <div className="text-gray-500 text-sm flex items-center gap-2 mt-0.5">
                                                {item.code && (
                                                  <span>{item.code}</span>
                                                )}
                                                <span>{item.unit || 'дона'}</span>
                                              </div>
                                            </div>
                                            <div className="w-24 flex-shrink-0">
                                              <Input
                                                type="number"
                                                min={0}
                                                step={0.01}
                                                value={qty > 0 ? String(qty) : ''}
                                                onChange={(e) => {
                                                  const raw = e.target.value;
                                                  const num = raw === '' ? 0 : parseFloat(raw) || 0;
                                                  setAddResourceQuantities((prev) => ({
                                                    ...prev,
                                                    [item.resourceTypeId]: num >= 0 ? num : 0,
                                                  }));
                                                }}
                                                className="h-9 text-right"
                                                placeholder="0"
                                                disabled={isDisabled}
                                              />
                                            </div>
                                          </div>
                                        );
                                      })
                                    ) : (
                                      <div className="p-4 text-center text-sm text-gray-500">
                                        Натижа топилмади
                                      </div>
                                    )}
                                  </div>
                                  <div className="border-t px-3 py-3 flex-shrink-0 bg-gray-50 flex gap-2">
                                    <Button
                                      type="button"
                                      variant="outline"
                                      className="flex-1 h-10"
                                      onClick={() => {
                                        setAddResourcePopoverOpen(false);
                                        setAddResourceQuantities({});
                                        setAddResourceSearch('');
                                      }}
                                    >
                                      Bekor qilish
                                    </Button>
                                    <Button
                                      type="button"
                                      onClick={handleAddResourcesFromPopover}
                                      disabled={
                                        !Object.values(addResourceQuantities).some(
                                          (q) => Number(q) > 0
                                        )
                                      }
                                      className="flex-1 h-10 bg-[#635bff] hover:bg-[#5548d9] text-white font-medium"
                                    >
                                      Qo&apos;shish
                                    </Button>
                                  </div>
                                </div>
                              </PopoverContent>
                            </Popover>
                          )}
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
                              <div className="p-10 text-center space-y-3">
                                <div className="text-red-600 font-medium">
                                  {resourcesError}
                                </div>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => {
                                    if (refetchResources) {
                                      refetchResources();
                                    }
                                  }}
                                  className="mt-2"
                                >
                                  Қайта уриниш
                                </Button>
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
                                const qtyRaw =
                                  quantities[item.resourceTypeId] ?? 0;
                                // Format qty to 2 decimal places
                                const qty =
                                  typeof qtyRaw === 'number'
                                    ? Number(qtyRaw.toFixed(2))
                                    : qtyRaw;
                                const isDisabled =
                                  tab === 'TECHNIQUE'
                                    ? false
                                    : item.amount === 0;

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
                                            e.currentTarget.style.display =
                                              'none';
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

                                        <div className="flex flex-wrap items-center gap-1 text-sm mt-1">
                                          {tab !== 'TECHNIQUE' && (
                                            <span className="text-blue-600 font-medium">
                                              Омборда:{' '}
                                              {formatNumber(item?.amount)}
                                            </span>
                                          )}
                                          {tab === 'TECHNIQUE' && (
                                            <span className="text-blue-600 font-medium">
                                              Бирлик нарх:{' '}
                                              {formatNumber(item?.price)}
                                            </span>
                                          )}
                                          {/* Режада / Ишлатилган / Қолган — FOREMAN, WAREHOUSEMAN va barcha rollar uchun ko'rinadi */}
                                          <span className="text-gray-500">
                                            • Режада:{' '}
                                            {formatNumber(item?.planAmount)}
                                          </span>
                                          <span className="text-gray-500">
                                            • Ишлатилган:{' '}
                                            {formatNumber(item?.usedAmount)}
                                          </span>
                                          <span className="text-gray-500">
                                            • Қолган:{' '}
                                            {formatNumber(
                                              (Number(item?.planAmount) ?? 0) -
                                                (Number(item?.usedAmount) ?? 0)
                                            )}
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
                                                typeof qty === 'number'
                                                  ? Number(qty.toFixed(2))
                                                  : qty
                                              }
                                              onChange={(value) => {
                                                if (!isDisabled) {
                                                  // Format value to 2 decimal places before saving
                                                  const formattedValue =
                                                    typeof value === 'number'
                                                      ? Number(value.toFixed(2))
                                                      : value;
                                                  updateQuantity(
                                                    item.resourceTypeId,
                                                    formattedValue
                                                  );
                                                  // Miqdor kiritilganda avtomatik tanlash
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
                                              data-resource-id={
                                                item.resourceTypeId
                                              }
                                            />
                                          </div>
                                          <div className="w-[160px]">
                                            <div className="text-xs text-gray-500 mb-1">
                                              Бирлик нарх
                                            </div>
                                            <FormattedNumberInput
                                              // @ts-ignore unitPrices from hook
                                              value={
                                                unitPrices?.[
                                                  item.resourceTypeId
                                                ] ??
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
                                              typeof qty === 'number'
                                                ? Number(qty.toFixed(2))
                                                : qty
                                            }
                                            onChange={(value) => {
                                              if (!isDisabled) {
                                                // Format value to 2 decimal places before saving
                                                const formattedValue =
                                                  typeof value === 'number'
                                                    ? Number(value.toFixed(2))
                                                    : value;
                                                updateQuantity(
                                                  item.resourceTypeId,
                                                  formattedValue
                                                );
                                                // Miqdor kiritilganda avtomatik tanlash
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
                                            data-resource-id={
                                              item.resourceTypeId
                                            }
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
                                const qty =
                                  quantities[item.resourceTypeId] ?? 0;
                                // const price = item.price || 0;
                                // const totalPrice = qty * price;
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
                                        {item.unit || 'дона'}
                                      </span>
                                      {/* <span className="text-gray-400">×</span>
                                      <span className="text-gray-500">
                                        {formatNumberWithDecimals(price)}
                                      </span>
                                      <span className="text-gray-400">=</span>
                                      <span className="font-semibold text-blue-600">
                                        {formatNumberWithDecimals(totalPrice)}
                                      </span> */}
                                    </div>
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
                                );
                              })}
                            </div>
                            {/* <div className="mt-3 pt-3 border-t flex items-center justify-between">
                              <span className="text-sm font-medium text-gray-700">
                                Жами:
                              </span>
                              <span className="text-lg font-bold text-blue-600">
                                {formatNumberWithDecimals(resourcesTotalAmount)}{' '}
                                сўм
                              </span>
                            </div> */}
                            <div className="mt-4 flex items-center justify-end gap-2">
                              <Button
                                variant="outline"
                                onClick={() => {
                                  // Barcha tanlangan resurslarni olib tashlash
                                  summaryItems.forEach((item) => {
                                    toggleSelect(item.resourceTypeId, item);
                                  });
                                }}
                                className="h-9 px-4"
                              >
                                Бекор қилиш
                              </Button>
                              <Button
                                onClick={handleSpendResources}
                                className="bg-[#635bff] text-white hover:bg-[#5548e6] h-9 px-4"
                                disabled={loading}
                              >
                                Ресурсни сарфлаш
                              </Button>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Pre-payments (Olingan avanslar) Dropdown — WAREHOUSEMAN uchun yashiriladi */}
                  {!isWarehouseman && (
                    <div className="border rounded-lg overflow-hidden">
                      <button
                        onClick={() => setPrePaymentsOpen(!prePaymentsOpen)}
                        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors shadow-sm"
                      >
                        <div className="flex items-center gap-2 flex-1">
                          <Wallet size={18} className="text-gray-600" />
                          {!prePaymentsLoading && (
                            <>
                              <span className="text-green-600 font-medium">
                                Олинган аванслар:{' '}
                                {formatNumberWithDecimals(prePaymentsSum)} сўм
                              </span>
                              <span className="text-blue-600 font-medium ml-4">
                                Қолган сумма:{' '}
                                {formatNumberWithDecimals(prePaymentsRest)} сўм
                              </span>
                            </>
                          )}
                        </div>
                        {prePaymentsOpen ? (
                          <ChevronUp size={20} className="text-gray-500" />
                        ) : (
                          <ChevronDown size={20} className="text-gray-500" />
                        )}
                      </button>

                      {prePaymentsOpen && (
                        <div className="p-4">
                          {prePaymentsLoading && (
                            <div className="p-10 text-center text-gray-500">
                              Маълумот юкланмоқда...
                            </div>
                          )}
                          {prePaymentsError && !prePaymentsLoading && (
                            <div className="p-10 text-center space-y-3">
                              <div className="text-red-600 font-medium">
                                {prePaymentsError}
                              </div>
                              <Button
                                variant="outline"
                                size="sm"
                                onClick={async () => {
                                  if (work?.id) {
                                    setPrePaymentsLoading(true);
                                    setPrePaymentsError(null);
                                    try {
                                      const response = await getWorkOrderPrePayments(work.id);
                                      const payments = response.data || [];
                                      setPrePayments(payments);
                                      const sum = payments.reduce(
                                        (acc: number, item: PrePaymentItem) => acc + (item.amount || 0),
                                        0
                                      );
                                      setPrePaymentsSum(sum);
                                      // Rest = totalPrice - paidAmount
                                      const totalPrice = (workOrderDetail?.amount || 0) * (workOrderDetail?.unitPrice || 0);
                                      const paidAmount = workOrderDetail?.prePaymentAmount || 0;
                                      setPrePaymentsRest(totalPrice - paidAmount);
                                    } catch (error: any) {
                                      setPrePaymentsError(
                                        error?.response?.data?.message ||
                                          error?.message ||
                                          'Аванслар юклашда хатолик'
                                      );
                                    } finally {
                                      setPrePaymentsLoading(false);
                                    }
                                  }
                                }}
                              >
                                Қайта уриниш
                              </Button>
                            </div>
                          )}
                          {!prePaymentsLoading &&
                            !prePaymentsError &&
                            prePayments.length === 0 && (
                              <div className="p-10 text-center text-gray-500">
                                Аванслар топилмади
                              </div>
                            )}
                          {!prePaymentsLoading &&
                            !prePaymentsError &&
                            prePayments.length > 0 && (
                              <div className="border rounded-lg overflow-hidden">
                                <table className="w-full table-fixed">
                                  <thead className="bg-gray-50">
                                    <tr>
                                      <th className="w-1/3 px-4 py-2 text-left text-xs font-medium text-gray-600">
                                        Берилган сана
                                      </th>
                                      <th className="w-1/3 px-4 py-2 text-right text-xs font-medium text-gray-600">
                                        Пул миқдори (UZS)
                                      </th>
                                      <th className="w-1/3 px-4 py-2 text-left text-xs font-medium text-gray-600">
                                        Изоҳ
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y">
                                    {prePayments.map((payment) => {
                                      const givenDate = payment.createdAt
                                        ? new Date(payment.createdAt)
                                            .toISOString()
                                            .split('T')[0]
                                        : '—';

                                      return (
                                        <tr
                                          key={payment.id}
                                          className="hover:bg-gray-50 transition-colors"
                                        >
                                          <td className="w-1/3 px-4 py-3 text-sm text-gray-700">
                                            {givenDate}
                                          </td>
                                          <td className="w-1/3 px-4 py-3 text-sm text-gray-700 text-right">
                                            {formatNumberWithDecimals(
                                              payment.amount
                                            )}
                                          </td>
                                          <td className="w-1/3 px-4 py-3 text-sm text-gray-700">
                                            {payment.comment || '—'}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            )}
                        </div>
                      )}
                    </div>
                  )}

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
                            Ҳаммаси (
                            {historyItems
                              .reduce(
                                (sum, item) =>
                                  sum + (item.price || 0) * (item.amount || 0),
                                0
                              )
                              .toLocaleString()}
                            )
                          </button>
                          <button
                            onClick={() => setHistoryTab('material')}
                            className={`px-4 py-2 text-sm font-medium transition-colors ${
                              historyTab === 'material'
                                ? 'text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]'
                                : 'text-gray-600 hover:text-gray-900'
                            }`}
                          >
                            Материал (
                            {historyItems
                              .filter((i) => i.type === 'MATERIAL')
                              .reduce(
                                (sum, item) =>
                                  sum + (item.price || 0) * (item.amount || 0),
                                0
                              )
                              .toLocaleString()}
                            )
                          </button>
                          <button
                            onClick={() => setHistoryTab('instrument')}
                            className={`px-4 py-2 text-sm font-medium transition-colors ${
                              historyTab === 'instrument'
                                ? 'text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]'
                                : 'text-gray-600 hover:text-gray-900'
                            }`}
                          >
                            Инструмент (
                            {historyItems
                              .filter((i) => i.type === 'INSTRUMENT')
                              .reduce(
                                (sum, item) =>
                                  sum + (item.price || 0) * (item.amount || 0),
                                0
                              )
                              .toLocaleString()}
                            )
                          </button>
                          <button
                            onClick={() => setHistoryTab('technique')}
                            className={`px-4 py-2 text-sm font-medium transition-colors ${
                              historyTab === 'technique'
                                ? 'text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]'
                                : 'text-gray-600 hover:text-gray-900'
                            }`}
                          >
                            Техника (
                            {historyItems
                              .filter((i) => i.type === 'TECHNIQUE')
                              .reduce(
                                (sum, item) =>
                                  sum + (item.price || 0) * (item.amount || 0),
                                0
                              )
                              .toLocaleString()}
                            )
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
                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">
                                  Қайтариш
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y">
                              {historyLoading && (
                                <tr>
                                  <td
                                    colSpan={7}
                                    className="px-4 py-4 text-center text-sm text-gray-500"
                                  >
                                    Маълумот юкланмоқда...
                                  </td>
                                </tr>
                              )}
                              {historyError && !historyLoading && (
                                <tr>
                                  <td
                                    colSpan={7}
                                    className="px-4 py-4 text-center"
                                  >
                                    <div className="flex flex-col items-center gap-3">
                                      <div className="text-sm text-red-600 font-medium">
                                        {historyError}
                                      </div>
                                      <Button
                                        variant="outline"
                                        size="sm"
                                        onClick={async () => {
                                          if (work?.id) {
                                            setHistoryLoading(true);
                                            setHistoryError(null);
                                            try {
                                              const data = await getWorkOrderResources(work.id);
                                              setHistoryItems(data || []);
                                            } catch (error: any) {
                                              setHistoryError(
                                                error?.response?.data?.message ||
                                                  error?.message ||
                                                  'Ресурслар тарихи юклашда хатолик'
                                              );
                                            } finally {
                                              setHistoryLoading(false);
                                            }
                                          }
                                        }}
                                      >
                                        Қайта уриниш
                                      </Button>
                                    </div>
                                  </td>
                                </tr>
                              )}
                              {!historyLoading &&
                                !historyError &&
                                historyItems.length === 0 && (
                                  <tr>
                                    <td
                                      colSpan={7}
                                      className="px-4 py-4 text-center text-sm text-gray-500"
                                    >
                                      Ресурслар тарихи топилмади
                                    </td>
                                  </tr>
                                )}
                              {!historyLoading &&
                                !historyError &&
                                historyItems.length > 0 &&
                                historyItems
                                  .filter((item) => {
                                    if (historyTab === 'all') return true;
                                    if (historyTab === 'material')
                                      return item.type === 'MATERIAL';
                                    if (historyTab === 'instrument')
                                      return item.type === 'INSTRUMENT';
                                    if (historyTab === 'technique')
                                      return item.type === 'TECHNIQUE';
                                    return true;
                                  })
                                  .map((item) => {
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

                                      const typeKey =
                                        item.type === 'MATERIAL'
                                          ? 'material'
                                          : item.type === 'INSTRUMENT'
                                            ? 'instrument'
                                            : item.type === 'TECHNIQUE'
                                              ? 'technique'
                                              : 'material';

                                      const config = configs[typeKey];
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

                                    const total =
                                      (item.price || 0) * (item.amount || 0);

                                    return (
                                      <tr
                                        key={item.id}
                                        className="hover:bg-gray-50 transition-colors"
                                      >
                                        <td className="px-4 py-3">
                                          {getTypeBadge()}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                          {item.usedDate
                                            ? formatDateDisplay(item.usedDate)
                                            : '—'}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                          {item.resourceTypeName}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700 text-right">
                                          {formatNumber(item.amount)}{' '}
                                          {item.unit}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700 text-right">
                                          {formatNumber(item.price || 0)}
                                        </td>
                                        <td className="px-4 py-3 text-sm font-medium text-gray-900 text-right">
                                          {formatNumber(total)}
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                          <button
                                            onClick={() =>
                                              handleOpenReturnModal(item)
                                            }
                                            className="flex items-center gap-1.5 text-blue-600 hover:text-blue-700 hover:underline text-sm"
                                          >
                                            <Undo2 size={16} />
                                            Қайтариб олиш
                                          </button>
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
                            accept="image/*"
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
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {files.map((item) => {
                              //   const previewUrl = URL.createObjectURL(item.url);

                              return (
                                <div
                                  key={item.filePath || item.name}
                                  className="relative bg-white rounded-xl overflow-hidden border shadow-sm"
                                >
                                  {/* DELETE BUTTON — ALWAYS ON TOP */}
                                  <button
                                    onClick={() =>
                                      handleRemoveFile(item.filePath)
                                    }
                                    className="absolute top-2 right-2 z-20 bg-red-500 text-white rounded-full p-1 
                   hover:bg-red-600 transition"
                                    title="Ўчириш"
                                  >
                                    <Trash2 size={16} />
                                  </button>

                                  {/* IMAGE AREA */}
                                  <div
                                    className="w-full h-60 border border-gray-300 rounded-md overflow-hidden 
                   cursor-pointer group relative bg-gray-50 flex items-center justify-center"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setImagePreviewUrl(item.url);
                                      setImageModalOpen(true);
                                    }}
                                  >
                                    {/* Real image */}
                                    <img
                                      src={item.url}
                                      alt={item.name}
                                      className="w-full h-60 object-cover rounded-xl"
                                    />

                                    {/* Hover overlay */}
                                    <div
                                      className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 
                     flex items-center justify-center transition-all opacity-0 
                     group-hover:opacity-100 z-10"
                                    >
                                      <Eye className="text-white" size={26} />
                                    </div>
                                  </div>

                                  {/* NAME + SIZE */}
                                  <div className="p-2 text-center">
                                    <p className="text-sm font-medium text-gray-900 truncate">
                                      {item.name}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      {formatFileSize(item.size)}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {reportData && (
                          <div
                            className="flex items-center gap-2 border rounded-lg p-2 cursor-pointer text-sm"
                            onClick={(e) => {
                              e.stopPropagation();
                              setReportOpen(true);
                            }}
                          >
                            {' '}
                            <Eye className="text-gray-500" size={20} /> Иш
                            бўйича ҳисобот.pdf
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Details Sidebar */}
                <div className="w-80 border-l pl-4">
                  <h3 className="font-semibold text-gray-900 mb-4">
                    Детали
                    {fetching && (
                      <span className="ml-2 text-xs text-gray-500">
                        (юкланмоқда...)
                      </span>
                    )}
                  </h3>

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
                          <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed border-gray-200 opacity-100">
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
                          <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed border-gray-200 opacity-100">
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
                          className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed border-gray-200 opacity-100"
                          readOnly
                          disabled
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
                          className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed border-gray-200 opacity-100"
                          readOnly
                          disabled
                        />
                      </div>
                    </div>

                    {/* Row 3: Иш миқдори, Бирлик нархи */}
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">
                          Иш миқдори <span className="text-red-500">*</span>
                        </label>
                        <FormattedNumberInput
                          value={amount}
                          onChange={(value) => setAmount(value)}
                          placeholder="0"
                          className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                          allowDecimals={true}
                          disabled={true}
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
                          className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                          allowDecimals={true}
                          disabled={true}
                        />
                      </div>
                    </div>

                    {/* Row 4: Умумий сумма (full width) */}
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

                    {/* Row 5: Бажарилиш статистикаси */}
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-2">
                          Бажарилиш
                        </label>
                        {/* Progress bar */}
                        <div className="mb-3">
                          <div
                            className={`h-2 bg-gray-100 rounded-full overflow-hidden border-2 transition-all ${
                              (workOrderDetail?.completedPercent ??
                                work.progress ??
                                0) >= 100
                                ? 'border-green-500'
                                : (workOrderDetail?.completedPercent ??
                                      work.progress ??
                                      0) >= 20
                                  ? 'border-yellow-500'
                                  : 'border-red-500'
                            }`}
                          >
                            <div
                              className={`h-full transition-all ${
                                (workOrderDetail?.completedPercent ??
                                  work.progress ??
                                  0) >= 100
                                  ? 'bg-green-500'
                                  : (workOrderDetail?.completedPercent ??
                                        work.progress ??
                                        0) >= 20
                                    ? 'bg-yellow-500'
                                    : 'bg-red-500'
                              }`}
                              style={{
                                width: `${Math.min(
                                  100,
                                  Math.max(
                                    0,
                                    workOrderDetail?.completedPercent ??
                                      work.progress ??
                                      0
                                  )
                                )}%`,
                              }}
                            />
                          </div>
                        </div>
                        {/* Ma'lumotlar */}
                        <div className="space-y-2 text-xs">
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">
                              Бажарилган фоиз:
                            </span>
                            <span className="font-semibold text-gray-900">
                              {formatNumber(
                                workOrderDetail?.completedPercent ??
                                  work.progress ??
                                  0
                              )}
                              %
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">
                              Бажарилган миқдор:
                            </span>
                            <span className="font-semibold text-gray-900">
                              {formatNumber(
                                workOrderDetail?.completedAmount ??
                                  work.completedAmount ??
                                  0
                              )}{' '}
                              {unit || work.unit || ''}
                            </span>
                          </div>
                          <div className="flex items-center justify-between">
                            <span className="text-gray-500">
                              Режа бўйича миқдор:
                            </span>
                            <span className="font-semibold text-gray-900">
                              {formatNumber(
                                workOrderDetail?.planAmount ??
                                  work.totalAmount ??
                                  amount ??
                                  work.amount ??
                                  0
                              )}{' '}
                              {unit || work.unit || ''}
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
                      <Popover
                        open={brigadirOpen}
                        onOpenChange={setBrigadirOpen}
                      >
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
                                            setIsDetailsDirty(true);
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
                                        onClick={() =>
                                          setShowCreateBrigadir(true)
                                        }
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
                          onChange={(e) => {
                            setStartDate(e.target.value);
                            setIsDetailsDirty(true);
                          }}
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
                          onChange={(e) => {
                            setEndDate(e.target.value);
                            setIsDetailsDirty(true);
                          }}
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
                        onChange={(e) => {
                          setComment(e.target.value);
                          setIsDetailsDirty(true);
                        }}
                        placeholder="1-2 қаторли маълумот..."
                        className="min-h-[80px] text-sm"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end items-center pt-4 border-t">
                <div className="flex gap-2">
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
                      !permissions.isUpdate ||
                      !isDetailsDirty ||
                      !buildingId ||
                      !buildingSectionId ||
                      !categoryName ||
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
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Money Request Dialog */}
      <MoneyRequestDialog
        open={moneyRequestOpen}
        onOpenChange={setMoneyRequestOpen}
        work={workItemForMoneyRequest}
        onSubmit={handleMoneyRequestSubmit}
      />

      {/* Image Preview Dialog */}
      <ImagePreviewDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        imageUrl={imagePreviewUrl}
        alt="Material"
      />

      <WorkReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        workOrderId={reportWorkOrderId}
        reportData={reportData}
        reportLoading={reportLoading}
        bossName={bossName}
      />

      {/* Return Resource Modal */}
      <Dialog open={returnModalOpen} onOpenChange={setReturnModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Қайтариш</DialogTitle>
          </DialogHeader>
          {selectedReturnItem && (
            <div className="space-y-4 py-4">
              <div>
                <p className="text-sm text-gray-600 mb-1">Ресурс:</p>
                <p className="font-medium text-gray-900">
                  {selectedReturnItem.resourceTypeName}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-600 mb-1">Жами миқдор:</p>
                <p className="font-medium text-gray-900">
                  {formatNumber(selectedReturnItem.amount)}{' '}
                  {selectedReturnItem.unit}
                </p>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-2">
                  Қайтариш миқдори <span className="text-red-500">*</span>
                </label>
                <FormattedNumberInput
                  value={returnAmount}
                  onChange={(value) => {
                    const numValue = value || 0;
                    // Максимум миқдорни cheklash
                    if (numValue > selectedReturnItem.amount) {
                      setReturnAmount(selectedReturnItem.amount);
                    } else {
                      setReturnAmount(numValue);
                    }
                  }}
                  placeholder="0"
                  className="w-full h-10"
                  allowDecimals={true}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Максимум: {formatNumber(selectedReturnItem.amount)}{' '}
                  {selectedReturnItem.unit}
                </p>
              </div>
            </div>
          )}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => {
                setReturnModalOpen(false);
                setSelectedReturnItem(null);
                setReturnAmount(0);
              }}
              disabled={returning}
            >
              <X size={16} className="mr-2" />
              Бекор қилиш
            </Button>
            <Button
              onClick={handleReturnResource}
              disabled={returning || returnAmount <= 0}
              className="bg-[#635bff] text-white"
            >
              {returning ? 'Қайтарилмоқда...' : 'Тасдиқлаш'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
