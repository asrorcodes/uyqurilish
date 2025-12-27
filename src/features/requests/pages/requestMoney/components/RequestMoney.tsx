import {
  Save,
  X,
  Search,
  Plus,
  Pencil,
  Settings2,
  Trash2,
  Eye,
} from 'lucide-react';
import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  memo,
  startTransition,
  useRef,
} from 'react';
import { Button } from '@/components/ui/button';
import { EditableCombobox } from '@/components/common/EditableCombobox';
import { Input } from '@/components/ui/input';
import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';
import { DataTable } from '@/components/common/DataTable';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { useRequestMoney } from '../hooks/useRequestMoney';
import { useRequestMoneyColumns } from '../hooks/useRequestMoneyColumns';
import { permissions } from '@/shared/common/permissionApi';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import type { MoneyRequestCreateRequest, MoneyRequestItem } from '../types';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { TablePagination } from '@/components/common/TablePagination';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
import { MoneyReqCreateModal } from './MoneyReqCreateModal';
import { RequestMoneyDetailModal } from './RequestMoneyDetailModal';
import { useAppToast } from '@/components/common/Toast';
import { payRequisition, type PayRequestPayload } from '../api/requestMoneyApi';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('uz-UZ').format(value);

const formatDate = (iso: string | null | undefined) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '-';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
};

const STATUS_OPTIONS = [
  { label: 'Kutilmoqda', value: 'PENDING' },
  { label: "Jo'natildi", value: 'SEND' },
  { label: 'Tasdiqlandi', value: 'ACCEPTED' },
  { label: 'Rad etildi', value: 'REJECTED' },
];

const STATUS_CONFIG: Record<string, { color: string; bg: string }> = {
  PENDING: {
    color: 'text-amber-700',
    bg: 'bg-amber-50',
  },
  SEND: {
    color: 'text-blue-700',
    bg: 'bg-blue-50',
  },
  ACCEPTED: {
    color: 'text-green-700',
    bg: 'bg-green-50',
  },
  REJECTED: {
    color: 'text-red-700',
    bg: 'bg-red-50',
  },
};

// Permissions cache key
const PERMISSIONS_CACHE_KEY = 'requests:permissions:moneyrequest';
const PERMISSIONS_CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const RequestMoney = memo(function RequestMoney() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [searchText, setSearchText] = useState('');
  const [debouncedSearchText, setDebouncedSearchText] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  // Modal States
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState<MoneyRequestItem>();
  const [modalData, setModalData] = useState<{
    moneyType: string;
    moneyTypeId: number | null;
    amount: number;
    madeAmount: number;
    comment: string;
  }>({
    moneyType: '',
    moneyTypeId: 0,
    amount: 0,
    madeAmount: 0,
    comment: '',
  });

  // Detail Modal States
  const [detailModalOpen, setDetailModalOpen] = useState(false);
  const [selectedRequestMoneyId, setSelectedRequestMoneyId] = useState<
    number | null
  >(null);

  const toast = useAppToast();

  // Permissions for moneyrequest
  const [canCreate, setCanCreate] = useState<boolean>(false);
  const [canDelete, setCanDelete] = useState<boolean>(false);
  const [canUpdateStatus, setCanUpdateStatus] = useState<boolean>(false);
  const [canMadeMoney, setCanMadeMoney] = useState<boolean>(false);
  const [canUpdate, setCanUpdate] = useState<boolean>(false);

  // Debounce search text
  useEffect(() => {
    const timer = setTimeout(() => {
      startTransition(() => {
        setDebouncedSearchText(searchText);
      });
    }, 300);
    return () => clearTimeout(timer);
  }, [searchText]);

  // Load permissions with cache
  useEffect(() => {
    const loadPermissions = async () => {
      // Check cache first
      try {
        const cached = sessionStorage.getItem(PERMISSIONS_CACHE_KEY);
        if (cached) {
          const { data, timestamp } = JSON.parse(cached);
          const now = Date.now();
          if (now - timestamp < PERMISSIONS_CACHE_TTL) {
            setCanCreate(Boolean(data?.isCreate));
            setCanDelete(Boolean(data?.isDelete));
            setCanUpdateStatus(Boolean(data?.isUpdateStatus));
            setCanMadeMoney(Boolean(data?.isMadeMoney));
            setCanUpdate(Boolean(data?.isUpdate));
            return;
          }
        }
      } catch (e) {
        // Ignore cache errors
      }

      // Fetch from API
      try {
        const res = await permissions();
        const list = res?.data || [];
        const item = list.find((p: any) => p?.name === 'moneyrequest');
        const permissionData = {
          isCreate: Boolean(item?.permission?.isCreate),
          isDelete: Boolean(item?.permission?.isDelete),
          isUpdateStatus: Boolean(item?.permission?.isUpdateStatus),
          isMadeMoney: Boolean(item?.permission?.isMadeMoney),
          isUpdate: Boolean(item?.permission?.isUpdate),
        };
        setCanCreate(permissionData.isCreate);
        setCanDelete(permissionData.isDelete);
        setCanUpdateStatus(permissionData.isUpdateStatus);
        setCanMadeMoney(permissionData.isMadeMoney);
        setCanUpdate(permissionData.isUpdate);

        // Cache the result
        try {
          sessionStorage.setItem(
            PERMISSIONS_CACHE_KEY,
            JSON.stringify({ data: permissionData, timestamp: Date.now() })
          );
        } catch (e) {
          // Ignore cache errors
        }
      } catch (e) {
        setCanCreate(false);
        setCanDelete(false);
        setCanUpdateStatus(false);
        setCanMadeMoney(false);
        setCanUpdate(false);
      }
    };
    loadPermissions();
  }, []);

  const {
    moneyRequests,
    loading,
    error,
    metadata,
    modifiedRows,
    editingData,
    statusEditingIds,
    moneyTypes,
    handleCreate,
    handleCellEdit,
    handleSaveRow,
    handleCancelEdit,
    handleDeleteClick,
    confirmDelete,
    deleteDialog,
    setDeleteDialog,
    handleRowEdit,
    handleUpdateStatusImmediate,
    startStatusEditing,
    refetch,
  } = useRequestMoney(
    page,
    size,
    debouncedSearchText,
    selectedStatus && selectedStatus !== 'all' ? selectedStatus : undefined
  );

  const moneyTypeOptions = useMemo(
    () =>
      moneyTypes.map((m) => ({
        label: m.code,
        value: String(m.id),
      })),
    [moneyTypes]
  );

  const moneysOptions = useMemo(
    () =>
      moneyTypes.map((m) => ({
        label: m.code,
        value: m.code,
        id: m.id,
      })),
    [moneyTypes]
  );

  // Handlers
  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearchText(e.target.value);
    },
    []
  );

  const handleAddNewReq = useCallback(() => {
    setModalData({
      moneyType: '',
      moneyTypeId: 0,
      amount: 0,
      madeAmount: 0,
      comment: '',
    });
    setIsModalOpen(true);
  }, []);

  const handleCloseModal = useCallback(() => {
    setIsModalOpen(false);
    setIsEditing(false);
    setModalData({
      moneyType: '',
      moneyTypeId: 0,
      amount: 0,
      madeAmount: 0,
      comment: '',
    });
    refetch();
  }, []);

  const handleCreateSubmit = useCallback(async () => {
    if (!modalData.moneyTypeId) {
      toast.error('Хатолик', 'Валюта мажбурий');
      return;
    }
    if (modalData.amount <= 0) {
      toast.error('Хатолик', 'Сўралган суммани киритинг');
      return;
    }

    if (isEditing) {
      const updateData: PayRequestPayload = {
        amount: modalData.madeAmount,
        sourceId: editData!.sourceId,
        requestMoneyId: editData!.id,
        tagsRequest: [],
      };

      try {
        await payRequisition(editData!.requisitionId, updateData);
        toast.success('Муваффақиятли', 'Пул берилди');
        handleCloseModal();
      } catch (e: any) {
        const msg = e?.response?.data?.message || e.message || '';

        toast.error('Хатолик', `Пул беришда муаммо ${msg}`);
      }
    } else {
      const createData: MoneyRequestCreateRequest = {
        type: 'REQUEST_MONEY',
        sub: {
          moneyTypeId: modalData.moneyTypeId!,
          amount: modalData.amount,
          comment: modalData.comment,
        },
      };

      const result = await handleCreate(createData);

      if (result.success) {
        toast.success('Муваффақиятли', 'Пул сўрови яратилди');
        handleCloseModal();
      } else {
        toast.error('Хатолик', 'Пул сўрашда муаммо');
      }
    }
  }, [modalData, handleCloseModal]);

  const handleEdit = useCallback((data: MoneyRequestItem) => {
    setEditData(data);
    setIsEditing(true);
    setModalData({
      moneyType: data.finance.moneyType,
      moneyTypeId: data.finance.moneyTypeId,
      amount: data.finance.request,
      madeAmount: data.finance.request,
      comment: data.comment || '',
    });
    setIsModalOpen(true);
  }, []);

  // Get display data with edited values
  const displayData = moneyRequests.map((request) => {
    const edited = editingData[request.id];
    return edited ? { ...request, ...edited } : request;
  });

  const newRows = Object.entries(editingData)
    .filter(([id]) => Number(id) < 0)
    .map(([id, data]) => ({ id: Number(id), ...data } as MoneyRequestItem));

  const allDisplayData = [...newRows, ...displayData];

  // ======================================
  // TABLE CONFIG
  // ======================================

  const tableConfig: DataTableConfig<MoneyRequestItem> = useMemo(
    () => ({
      columns: [
        {
          id: 'date',
          label: 'Сана',
          accessor: 'date',
          width: 10,
          render: (value, row) => {
            const isNew = Number(row.id) < 0;
            const isEditing = isNew && modifiedRows.includes(row.id);
            const editValue = editingData[row.id]?.date || value || '';

            if (isEditing) {
              return (
                <Input
                  type="date"
                  value={editValue}
                  onChange={(e) =>
                    handleCellEdit(row.id, 'date', e.target.value)
                  }
                  className="w-full h-8 text-xs"
                  onClick={(e) => e.stopPropagation()}
                />
              );
            }

            return (
              <span className="px-2 py-1 rounded block">
                {formatDate(value)}
              </span>
            );
          },
        },
        {
          id: 'status',
          label: 'Статус',
          accessor: 'status',
          width: 12,
          render: (value, row) => {
            // API endpoint'da oddiy id ishlatilishi kerak, requisitionId emas
            const rowId = row.id;
            const isStatusEditing = statusEditingIds.includes(rowId);
            // const isRowEditing = modifiedRows.includes(rowId);
            const statusValue = value || 'PENDING';

            // Status o'zgartirish: canUpdateStatus true bo'lsa, barcha status'larda o'zgartirish mumkin
            // const canEditStatus = canUpdateStatus;

            // Status editing holatida select ko'rsatish (lekin edit rejimi ochilmaydi)
            if (isStatusEditing) {
              // Barcha status option'lari ko'rsatiladi
              const availableOptions = STATUS_OPTIONS;

              // Select value: agar statusValue availableOptions'da bo'lsa, uni ishlat
              const selectValue = availableOptions.find(
                (opt) => opt.value === statusValue
              )
                ? statusValue
                : '';

              return (
                <select
                  value={selectValue}
                  onChange={(e) => {
                    const next = e.target.value;
                    if (next && next !== statusValue) {
                      // Faqat status update qilish, edit rejimini ochmaslik
                      // row.id yuborish kerak (API endpoint'da oddiy id ishlatiladi)
                      handleUpdateStatusImmediate(next, rowId);
                    }
                  }}
                  className="w-full border rounded px-2 py-1 text-xs"
                  onClick={(e) => e.stopPropagation()}
                >
                  <option value="" disabled>
                    Tanlang...
                  </option>
                  {availableOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              );
            }

            const config = STATUS_CONFIG[statusValue] ||
              STATUS_CONFIG['PENDING'] || {
                color: 'text-gray-700',
                bg: 'bg-gray-50',
              };
            const label =
              STATUS_OPTIONS.find((opt) => opt.value === statusValue)?.label ||
              statusValue;

            return (
              <div className="flex items-center gap-2">
                <span
                  className={`px-2 py-1 rounded text-xs font-medium ${config.color} ${config.bg}`}
                >
                  {label}
                </span>
                {/* {canEditStatus && !isRowEditing && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      // Faqat status editing holatini ochish (select ko'rsatish uchun)
                      // Backendga so'rov yuborilmaydi, faqat select ko'rsatiladi
                      // Status o'zgarganda handleUpdateStatusImmediate chaqiriladi
                      // row.id yuborish kerak
                      startStatusEditing(rowId);
                    }}
                    className="p-1 hover:bg-gray-100 rounded transition-colors"
                    title="Statusni tahrirlash"
                  >
                    <Pencil className="h-3.5 w-3.5 text-gray-500" />
                  </button>
                )} */}
              </div>
            );
          },
        },
        {
          id: 'userName',
          label: 'Фойдаланувчи',
          accessor: 'userName',
          width: 12,
          render: (value) => (
            <span className="text-gray-900 font-medium">{value || '-'}</span>
          ),
        },
        {
          id: 'finance',
          label: 'Сўралди',
          accessor: 'finance',
          width: 12,
          render: (value, row) => {
            const isNew = Number(row.id) < 0;
            const isEditing = isNew && modifiedRows.includes(row.id);
            const finance =
              (isEditing ? editingData[row.id]?.finance : value) || value;

            // Status REJECTED yoki ACCEPTED bo'lsa, hech qanday o'zgartirish mumkin emas
            const statusUpper = (row.status || '').toUpperCase();
            const isStatusBlocked =
              statusUpper === 'REJECTED' || statusUpper === 'ACCEPTED';

            // isUpdate=true bo'lsa "Сўралди" ustunini o'zgartirish imkoni bo'ladi
            // Lekin status REJECTED yoki ACCEPTED bo'lsa, hech qanday o'zgartirish mumkin emas
            const isDisabled = !canUpdate || isStatusBlocked;

            if (isEditing && !isDisabled) {
              // Yangi qator uchun faqat input, mavjud qator uchun input + pul birligi
              if (isNew) {
                return (
                  <FormattedNumberInput
                    value={finance?.total || 0}
                    onChange={(value) =>
                      handleCellEdit(row.id, 'finance', {
                        ...finance,
                        total: value,
                      })
                    }
                    className="w-[130px] max-w-[130px] h-8 text-xs flex-shrink-0"
                    allowDecimals={true}
                    emptyWhenZero={false}
                    maxDigits={14}
                    inputProps={{
                      onClick: (e) => e.stopPropagation(),
                    }}
                  />
                );
              }

              return (
                <div className="flex items-center gap-2 flex-shrink-0">
                  <FormattedNumberInput
                    value={finance?.total || 0}
                    onChange={(value) =>
                      handleCellEdit(row.id, 'finance', {
                        ...finance,
                        total: value,
                      })
                    }
                    className="w-[130px] max-w-[130px] h-8 text-xs flex-shrink-0"
                    allowDecimals={true}
                    emptyWhenZero={false}
                    maxDigits={14}
                    inputProps={{
                      onClick: (e) => e.stopPropagation(),
                    }}
                  />
                  <EditableCombobox
                    value={
                      moneyTypes
                        .find((m) => m.id === finance?.moneyTypeId)
                        ?.id.toString() || '1'
                    }
                    options={moneyTypeOptions}
                    onChange={(newValue: string) => {
                      const money = moneyTypes.find(
                        (m) => m.id === Number(newValue)
                      );
                      if (money) {
                        handleCellEdit(row.id, 'finance', {
                          ...finance,
                          moneyType: money.code,
                          moneyTypeId: money.id,
                        });
                      }
                    }}
                    placeholder="Валюта"
                    allowCustomValue={false}
                  />
                </div>
              );
            }

            return (
              <span className="font-medium px-2 py-1 rounded block">
                {formatCurrency(finance?.total || 0)} {finance?.moneyType}
              </span>
            );
          },
        },
        {
          id: 'made',
          label: 'Берилди',
          accessor: 'finance',
          width: 12,
          render: (value, row) => {
            const isNew = Number(row.id) < 0;
            const isEditing = modifiedRows.includes(row.id);
            const finance =
              (isEditing ? editingData[row.id]?.finance : value) || value;
            const displayMade = finance?.made || row.finance?.made || 0;

            // Status REJECTED yoki ACCEPTED bo'lsa, hech qanday o'zgartirish mumkin emas
            const statusUpper = (row.status || '').toUpperCase();
            const isStatusBlocked =
              statusUpper === 'REJECTED' || statusUpper === 'ACCEPTED';

            // isMadeMoney=true bo'lsa "Берилди" ustunini o'zgartirish imkoni bo'ladi
            // Lekin status REJECTED yoki ACCEPTED bo'lsa, hech qanday o'zgartirish mumkin emas
            const isDisabled = !canMadeMoney || isStatusBlocked;

            if (isEditing && !isDisabled) {
              // Yangi qator uchun faqat input, mavjud qator uchun input + pul birligi
              if (isNew) {
                return (
                  <FormattedNumberInput
                    value={displayMade}
                    onChange={(value) =>
                      handleCellEdit(row.id, 'finance', {
                        ...finance,
                        made: value,
                      })
                    }
                    className="w-[130px] h-8 text-xs"
                    allowDecimals={true}
                    emptyWhenZero={false}
                    maxDigits={14}
                    inputProps={{
                      onClick: (e) => e.stopPropagation(),
                    }}
                  />
                );
              }

              return (
                <div className="flex items-center gap-2">
                  <FormattedNumberInput
                    value={displayMade}
                    onChange={(value) =>
                      handleCellEdit(row.id, 'finance', {
                        ...finance,
                        made: value,
                      })
                    }
                    className="w-[130px] h-8 text-xs"
                    allowDecimals={true}
                    emptyWhenZero={false}
                    maxDigits={14}
                    inputProps={{
                      onClick: (e) => e.stopPropagation(),
                    }}
                  />
                  <span className="text-xs text-gray-500">
                    {finance?.moneyType || row.finance?.moneyType}
                  </span>
                </div>
              );
            }

            return (
              <div className="flex items-center gap-2">
                <span className="text-blue-600 font-medium">
                  {formatCurrency(displayMade)}
                </span>
              </div>
            );
          },
        },
        {
          id: 'rest',
          label: 'Қолди',
          accessor: 'finance',
          width: 12,
          render: (_value, row) => (
            <span className="text-green-600 font-medium">
              {formatCurrency(row.finance?.rest || 0)}
            </span>
          ),
        },
        {
          id: 'comment',
          label: 'Изоҳ',
          accessor: 'comment',
          width: 15,
          editable: true,
          maxLength: 500,
          render: (value, row) => {
            const isNew = Number(row.id) < 0;
            const isEditing = isNew && modifiedRows.includes(row.id);
            const editValue = editingData[row.id]?.comment || value || '';

            // Status REJECTED yoki ACCEPTED bo'lsa, hech qanday o'zgartirish mumkin emas
            const statusUpper = (row.status || '').toUpperCase();
            const isStatusBlocked =
              statusUpper === 'REJECTED' || statusUpper === 'ACCEPTED';

            if (isEditing && !isStatusBlocked) {
              return (
                <Input
                  type="text"
                  value={editValue}
                  onChange={(e) =>
                    handleCellEdit(row.id, 'comment', e.target.value)
                  }
                  className="w-full h-8 text-xs"
                  placeholder="Изоҳ"
                  maxLength={500}
                  onClick={(e) => e.stopPropagation()}
                />
              );
            }

            return (
              <span
                className="px-2 py-1 rounded block truncate"
                title={value || ''}
              >
                {value || '-'}
              </span>
            );
          },
        },
      ],
      actions: [
        {
          label: 'Saqlash',
          icon: <Save size={16} className="text-green-600" />,
          variant: 'default',
          onClick: (row) => handleSaveRow(row.id),
          show: (row) => {
            if (!modifiedRows.includes(row.id)) return false;
            // Status REJECTED yoki ACCEPTED bo'lsa, saqlash tugmasi ko'rinmaydi
            const statusUpper = (row.status || '').toUpperCase();
            return statusUpper !== 'REJECTED' && statusUpper !== 'ACCEPTED';
          },
        },
        {
          label: 'Bekor qilish',
          icon: <X size={16} className="text-red-600" />,
          variant: 'outline',
          onClick: (row) => handleCancelEdit(row.id),
          show: (row) => {
            if (!modifiedRows.includes(row.id)) return false;
            // Status REJECTED yoki ACCEPTED bo'lsa, bekor qilish tugmasi ko'rinmaydi
            const statusUpper = (row.status || '').toUpperCase();
            return statusUpper !== 'REJECTED' && statusUpper !== 'ACCEPTED';
          },
        },
        {
          label: 'Деталлар',
          icon: <Eye size={16} className="text-blue-600" />,
          variant: 'outline',
          onClick: (row) => {
            // Detail ma'lumotlarni ko'rsatish uchun row.id ishlatiladi
            // Faqat mavjud qatorlar uchun (id >= 0) va hasDetail true bo'lsa ko'rsatiladi
            if (row.id >= 0 && row.hasDetail) {
              setSelectedRequestMoneyId(row.id);
              setDetailModalOpen(true);
            }
          },
          show: (row) => {
            // Faqat mavjud qatorlar uchun (id >= 0) va hasDetail true bo'lsa ko'rsatish
            return row.id >= 0 && row.hasDetail === true;
          },
        },
        {
          label: 'O‘zgartirish',
          icon: <Pencil size={16} className="text-gray-600" />,
          variant: 'outline',
          onClick: (row) => handleEdit(row),
          show: (_row) => canMadeMoney,
        },
        {
          label: "O'chirish",
          icon: <Trash2 size={16} className="text-red-600" />,
          variant: 'outline',
          onClick: (row) => handleDeleteClick(row),
          show: () => {
            // isDelete=true bo'lsa ko'rsatish
            return canDelete;
          },
        },
      ],
      enableSelection: false,
      enablePagination: true,
      itemsPerPage: size,
      // Row click editing o'chirildi: faqat status maydoni orqali edit
      onRowClick: undefined,
    }),
    [
      modifiedRows,
      editingData,
      statusEditingIds,
      moneyTypeOptions,
      moneyTypes,
      canCreate,
      canDelete,
      canUpdateStatus,
      canMadeMoney,
      canUpdate,
      handleCellEdit,
      handleSaveRow,
      handleCancelEdit,
      handleDeleteClick,
      handleRowEdit,
      handleUpdateStatusImmediate,
      startStatusEditing,
      size,
    ]
  );

  // Column visibility and ordering
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useRequestMoneyColumns(tableConfig.columns);

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 40,
    }
  );

  // ======================================
  // RENDER
  // ======================================

  if (loading && moneyRequests.length === 0) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold mb-2">Xatolik yuz berdi</p>
          <p>{error}</p>
          <Button onClick={refetch} className="mt-4">
            Qayta yuklash
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Navbar */}
      <div
        ref={filtersRef}
        className="bg-white border-b shadow-sm py-3 px-4 sticky top-0 z-10"
      >
        <div className="flex justify-between items-center gap-3">
          {/* Left side - Search + Status Filter */}
          <div className="flex gap-2 items-center">
            <div className="relative w-[400px]">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={16}
              />
              <Input
                placeholder="Қидириш..."
                value={searchText}
                onChange={handleSearchChange}
                className="pl-9 h-9"
              />
            </div>
            <Select
              value={selectedStatus}
              onValueChange={(value) => {
                startTransition(() => {
                  setSelectedStatus(value);
                  setPage(0); // Reset to first page when filter changes
                });
              }}
            >
              <SelectTrigger className="w-[180px] h-9">
                <SelectValue placeholder="Статус" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Барча статус</SelectItem>
                <SelectItem value="PENDING">Kutilmoqda</SelectItem>
                <SelectItem value="SEND">Jo'natildi</SelectItem>
                <SelectItem value="ACCEPTED">Tasdiqlandi</SelectItem>
                <SelectItem value="REJECTED">Rad etildi</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Right side - Settings + Add Button */}
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setColumnVisibilityDialogOpen(true)}
              className="h-9 flex items-center gap-2"
            >
              <Settings2 size={16} />
              Устунлар
            </Button>

            {/* Pagination */}
            {metadata.total > 0 && (
              <TablePagination
                className="col-span-2"
                page={page}
                size={size}
                total={metadata.total}
                onPageChange={setPage}
                onSizeChange={setSize}
              />
            )}

            {canCreate && (
              <Button
                onClick={handleAddNewReq}
                className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-9"
              >
                <Plus size={16} />
                Пул сўраш
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 overflow-auto" style={{ height: tableHeight }}>
        <DataTable
          data={allDisplayData}
          config={tableConfig}
          onCellEdit={handleCellEdit}
          modifiedRows={modifiedRows}
          storageKey="request-money-table-widths"
          visibleColumns={
            visibleColumns.length > 0 ? visibleColumns : undefined
          }
          columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
        />
      </div>

      {/* Column Visibility Dialog */}
      {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={columnVisibilityDialogOpen}
          onOpenChange={setColumnVisibilityDialogOpen}
          columns={tableConfig.columns}
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey="request-money-table-columns"
        />
      )}

      <MoneyReqCreateModal
        open={isModalOpen}
        isEditing={isEditing}
        onOpenChange={setIsModalOpen}
        modalData={modalData}
        permissions={{
          isMadeMoney: canMadeMoney,
          isUpdate: canUpdate,
          isUpdateStatus: canUpdateStatus,
        }}
        onModalDataChange={setModalData}
        moneysOptions={moneysOptions}
        onCreate={handleCreateSubmit}
        onClose={handleCloseModal}
      />

      {/* Detail Modal */}
      <RequestMoneyDetailModal
        open={detailModalOpen}
        onOpenChange={setDetailModalOpen}
        requestMoneyId={selectedRequestMoneyId}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open: boolean) =>
          setDeleteDialog({ ...deleteDialog, open })
        }
        onConfirm={confirmDelete}
        title="Ишончингиз комилми?"
        description="Пул сўрови ўчирилади. Бу амални қайтариб бўлмайди."
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    </div>
  );
});

export default RequestMoney;
