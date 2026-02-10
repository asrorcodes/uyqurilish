import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { EditableCombobox } from '@/components/common/EditableCombobox';
import { Trash2, X, Check, Star, Eye, Upload, Loader2 } from 'lucide-react';
import { updateFavorite } from '@/features/resource-estimates/api/resourcesapi';
import { useCategories } from '@/hooks/common/useCategories';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useUnits } from '@/hooks/common/useUnits';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import type {
  DataTableAction,
  DataTableColumn,
  InstrumentCreateRequest,
  InstrumentItem,
} from '../types/instrumentTypes';
import {
  instrumentsGet,
  instrumentCreate,
  instrumentUpdate,
  instrumentDelete,
} from '../api/instrumentapi';
import { InstrumentDeleteDialog } from './Instrumentdeletedialog';
import { DataTable } from '@/components/common/DataTable';
import { api } from '@/shared/lib/axios';
import { useAppToast } from '@/components/common/Toast';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { useInstrumentColumns } from '../hooks/useInstrumentColumns';
import { permissions } from '@/shared/common/permissionApi';
import { ResourceFilterBar } from '@/features/resources/components/ResourceFilterBar';
import { ResourceRequestDialog } from '@/features/resources/components/ResourceRequestDialog';
import { ImageUploadDialog } from '@/features/resources/components/ImageUploadDialog';
import { ImagePreviewDialog } from '@/features/resources/components/ImagePreviewDialog';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
import { useAuthStore } from '@/features/auth/store/useAuthStore';

const Instruments = () => {
  // ======================================
  // STATE MANAGEMENT
  // ======================================
  // Permission state
  const [canCreate, setCanCreate] = useState<boolean>(false);

  // Filter States (localStorage'da saqlanmaydi)
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [selectedBuilding, setSelectedBuilding] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedUnit, setSelectedUnit] = useState<string>('all');
  // Lazy loading (default 20 ta yuklash)
  const [allData, setAllData] = useState<InstrumentItem[]>([]);
  const [page, setPage] = useState(0);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const observerTarget = useRef<HTMLDivElement | null>(null);
  const [size] = useState(20);
  const { user } = useAuthStore();

  // Debounce search query - API so'rovlarni kamaytirish uchun
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      setPage(0); // Reset to first page when search changes
    }, 500); // 500ms debounce delay

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Sort States
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: 'asc' | 'desc' }>
  >([]);

  // Column visibility dialog
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  // Inline editing states
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newInstrument, setNewInstrument] = useState<InstrumentCreateRequest>({
    name: '',
    code: '',
    category: '',
    unit: '',
    type: 'INSTRUMENT',
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] =
    useState<InstrumentCreateRequest | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedInstrument, setSelectedInstrument] =
    useState<InstrumentItem | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestSource, setRequestSource] = useState<string>('');
  const [requestNote, setRequestNote] = useState<string>('');
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const [requestDate, setRequestDate] = useState<string>(getTodayDate());
  const [requestQty, setRequestQty] = useState<Record<number, number>>({});
  const [requestLoading, setRequestLoading] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestItems, setRequestItems] = useState<any[]>([]);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Image states
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const [imageUploadDialogOpen, setImageUploadDialogOpen] = useState(false);
  const [selectedImageRow, setSelectedImageRow] =
    useState<InstrumentItem | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  // ======================================
  // HOOKS
  // ======================================
  const { categoriesAll } = useCategories();
  const { buildings } = useBuildings();
  const { unit } = useUnits();
  const toast = useAppToast();

  // Memoize filter options to prevent unnecessary re-renders
  const buildingOptions = useMemo(
    () =>
      buildings?.map((item: any) => ({
        id: item.id,
        name:
          typeof item.name === 'string'
            ? item.name
            : String(item.name || item.id || ''),
        value: item.id.toString(),
      })) || [],
    [buildings]
  );

  // Filter uchun (ResourceFilterBar)
  const categoryOptionsForFilter = useMemo(
    () =>
      categoriesAll?.map((cat: any) => ({
        id: cat.id,
        name: cat.name,
        value: cat.id.toString(),
      })) || [],
    [categoriesAll]
  );

  const unitOptionsForFilter = useMemo(
    () =>
      unit?.map((u: any) => ({
        id: u.id,
        name: u.code,
        code: u.code,
        value: u.id.toString(),
      })) || [],
    [unit]
  );

  // Table uchun (EditableCombobox)
  const categoryOptions = useMemo(
    () =>
      categoriesAll?.map((cat: any) => ({
        label: cat.name,
        value: cat.name,
      })) || [],
    [categoriesAll]
  );

  const unitOptions = useMemo(
    () =>
      unit?.map((u: any) => ({
        label: u.code,
        value: u.code,
      })) || [],
    [unit]
  );

  // Load permissions for resourcerequest
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const res = await permissions();
        const list = res?.data || [];
        const item = list.find((p: any) => p?.name === 'resourcerequest');
        setCanCreate(Boolean(item?.permission?.isCreate));
      } catch (e) {
        setCanCreate(false);
      }
    };
    loadPermissions();
  }, []);

  // Instruments uchun lazy loading bilan ma'lumot yuklash
  const fetchInstrumentsPage = useCallback(
    async (pageNum: number) => {
      const params: any = {
        page: pageNum,
        size,
        search: debouncedSearchQuery,
        type: 'INSTRUMENT',
        buildingId:
          selectedBuilding !== 'all' ? Number(selectedBuilding) : undefined,
        categoryId:
          selectedCategory !== 'all' ? Number(selectedCategory) : undefined,
        unitId: selectedUnit !== 'all' ? Number(selectedUnit) : undefined,
        sorts: sorts.length > 0 ? sorts : undefined,
      };

      const res = await instrumentsGet(params);
      const dataWithId = (res.data || []).map((item) => ({
        ...item,
        id: item.resourceTypeId,
      }));

      return {
        items: dataWithId,
        total: res.metadata?.total || 0,
      };
    },
    [
      size,
      debouncedSearchQuery,
      selectedBuilding,
      selectedCategory,
      selectedUnit,
      sorts,
    ]
  );

  // Page/state ga qarab allData ni yangilash
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      // Birinchi sahifa yoki filter/search o'zgarganda
      if (page === 0) {
        setLoading(true);
        setLoadingMore(false);
      } else {
        setLoadingMore(true);
      }

      try {
        const { items, total } = await fetchInstrumentsPage(page);
        if (cancelled) return;

        setTotalCount(total);

        if (page === 0) {
          setAllData(items);
          setHasMore(items.length < total);
          setTimeout(() => setLoading(false), 0);
        } else {
          setAllData((prev) => {
            const merged = [...prev, ...items];
            setHasMore(merged.length < total);
            return merged;
          });
          setLoadingMore(false);
        }
      } catch (error: any) {
        if (error?.name === 'CanceledError' || error?.name === 'AbortError') {
          return;
        }
        console.error('[Instruments] Error fetching instruments:', error);
        if (page === 0) {
          setAllData([]);
          setHasMore(false);
          setLoading(false);
        } else {
          setLoadingMore(false);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [page, fetchInstrumentsPage]);

  // DataTable uchun vizual ma'lumotlar (yangi qatorni boshiga qo'shamiz)
  const tableData = useMemo(
    () =>
      isAddingNew
        ? ([
            {
              id: 'new' as any,
              favorite: false,
              code: newInstrument.code,
              materialType: newInstrument.name,
              categoryName: '',
              unit: '',
              amount: 0,
              price: 0,
              moneyType: '',
              sourceName: '',
              createdAt: '',
              resourceTypeId: 0,
            } as unknown as InstrumentItem,
            ...allData,
          ] as InstrumentItem[])
        : allData,
    [isAddingNew, newInstrument.code, newInstrument.name, allData]
  );

  // Aggregated instruments ro'yxati alias (eski kod bilan moslashuv uchun)
  const instruments = allData;

  // CRUD wrapperlar – API chaqiruvlari va keyin birinchi sahifani qayta yuklash
  const createInstrument = useCallback(
    async (data: InstrumentCreateRequest) => {
      try {
        await instrumentCreate(data);
        setPage(0);
        return { success: true };
      } catch (err: any) {
        console.error('Create Error:', err);
        return { success: false, error: err.message };
      }
    },
    []
  );

  const updateInstrument = useCallback(
    async (id: number, data: InstrumentCreateRequest) => {
      try {
        await instrumentUpdate(id, data);
        setPage(0);
        return { success: true };
      } catch (err: any) {
        console.error('Update Error:', err);
        return { success: false, error: err.message };
      }
    },
    []
  );

  const deleteInstrument = useCallback(async (id: number) => {
    try {
      await instrumentDelete(id);
      setPage(0);
      return { success: true };
    } catch (err: any) {
      console.error('Delete Error:', err);
      return { success: false, error: err.message };
    }
  }, []);

  // ======================================
  // CRUD HANDLERS (config dan oldin yaratilishi kerak)
  // ======================================
  // Favorite toggle handler
  const handleFavoriteToggle = useCallback(
    async (instrument: InstrumentItem) => {
      try {
        await updateFavorite(
          'ResourceTypeEntity',
          instrument.resourceTypeId,
          !Boolean(instrument.favorite)
        );
        // Favorite o'zgarganda birinchi sahifadan qayta yuklaymiz
        setPage(0);
      } catch (e) {
        // swallow
      }
    },
    []
  );

  // ======================================
  // IMAGE HANDLERS
  // ======================================
  const handleImageClick = useCallback((url: string) => {
    if (!url || url.trim() === '') {
      return;
    }
    setImagePreviewUrl(url);
    setImageModalOpen(true);
  }, []);

  const handleImageUploadClick = useCallback((row: InstrumentItem) => {
    setSelectedImageRow(row);
    setImageUploadDialogOpen(true);
  }, []);

  // Validatsiya
  const validate = useCallback((data: InstrumentCreateRequest): boolean => {
    const newErrors: Record<string, string> = {};

    if (!data.name.trim()) {
      newErrors.name = 'Инструмент номи киритилиши шарт';
    }
    if (!data.code.trim()) {
      newErrors.code = 'Код киритилиши шарт';
    }
    if (!data.category || !data.category.trim()) {
      newErrors.category = 'Категория танланиши шарт';
    }
    if (!data.unit || !data.unit.trim()) {
      newErrors.unit = 'Бирлик танланиши шарт';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, []);

  // Yangi qator qo'shishni boshlash
  const handleStartAddNew = useCallback(() => {
    setIsAddingNew(true);
    setEditingId(null);
    setNewInstrument({
      name: '',
      code: '',
      category: '',
      unit: '',
      type: 'INSTRUMENT',
    });
    setErrors({});
  }, []);

  // Yangi instrumentni saqlash
  const handleSaveNew = useCallback(async () => {
    if (!validate(newInstrument)) return;

    const result = await createInstrument(newInstrument);
    if (result.success) {
      setIsAddingNew(false);
      setNewInstrument({
        name: '',
        code: '',
        category: '',
        unit: '',
        type: 'INSTRUMENT',
      });
      setErrors({});
    } else {
      setErrors({ submit: result.error || 'Хатолик юз берди' });
    }
  }, [newInstrument, validate, createInstrument]);

  // Yangi instrumentni bekor qilish
  const handleCancelNew = useCallback(() => {
    setIsAddingNew(false);
    setNewInstrument({
      name: '',
      code: '',
      category: '',
      unit: '',
      type: 'INSTRUMENT',
    });
    setErrors({});
  }, []);

  // Tahrirlashni boshlash
  const handleStartEdit = useCallback((instrument: InstrumentItem) => {
    setEditingId(instrument.resourceTypeId);
    setEditingData({
      name: instrument.materialType,
      code: instrument.code,
      category: '',
      unit: instrument.unit || '',
      type: 'INSTRUMENT',
    });
    setIsAddingNew(false);
    setErrors({});
  }, []);

  // Tahrirlashni saqlash
  const handleSaveEdit = useCallback(
    async (id: number) => {
      if (!editingData || !validate(editingData)) return;

      const result = await updateInstrument(id, editingData);
      if (result.success) {
        setEditingId(null);
        setEditingData(null);
        setErrors({});
      } else {
        setErrors({ submit: result.error || 'Хатолик юз берди' });
      }
    },
    [editingData, validate, updateInstrument]
  );

  // Tahrirlashni bekor qilish
  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setEditingData(null);
    setErrors({});
  }, []);

  // O'chirish
  const handleDeleteClick = useCallback((instrument: InstrumentItem) => {
    setSelectedInstrument(instrument);
    setIsDeleteDialogOpen(true);
  }, []);

  // Handle sort change
  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: 'asc' | 'desc' }>) => {
      setSorts(newSorts);
      setPage(0); // Reset to first page when sorting changes
    },
    []
  );

  // Memoize row click handler
  const handleRowClick = useCallback(
    (row: InstrumentItem) => {
      if ((row as any).id === ('new' as any)) return;
      const isEditing = editingId === (row as any).resourceTypeId;
      if (!isEditing && editingId === null) {
        handleStartEdit(row as any);
      }
    },
    [editingId, handleStartEdit]
  );

  // Memoize select handlers
  const handleSelectRow = useCallback(
    (id: number | string) => {
      if (id === ('new' as any)) return;
      setSelectedIds((prev) => {
        const exists = prev.includes(Number(id));
        const next = exists
          ? prev.filter((x) => x !== Number(id))
          : [...prev, Number(id)];
        setSelectAll(next.length > 0 && next.length === allData.length);
        return next;
      });
    },
    [allData.length]
  );

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      if (checked) {
        const allIds = allData.map((m) => Number(m.id));
        setSelectedIds(allIds);
        setSelectAll(true);
      } else {
        setSelectedIds([]);
        setSelectAll(false);
      }
    },
    [allData]
  );

  // 1. COLUMNS - alohida useMemo
  const columns: DataTableColumn<InstrumentItem>[] = useMemo(
    () => [
      {
        id: 'favorite',
        label: '',
        accessor: 'favorite' as any,
        width: 5,
        sortable: true,
        render: (_value, row) => {
          const isNew = (row as any).id === ('new' as any);
          return (
            <div
              onClick={(e) => {
                e.stopPropagation();
                handleFavoriteToggle(row as any);
              }}
              className="flex items-center justify-center py-1"
            >
              {isNew ? null : (
                <Star
                  className={`size-4 cursor-pointer ${
                    row.favorite
                      ? 'text-yellow-500 fill-yellow-500'
                      : 'text-gray-400'
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFavoriteToggle(row as any);
                  }}
                />
              )}
            </div>
          );
        },
      },
      {
        id: 'image',
        label: 'Расм',
        accessor: 'url' as any,
        width: 6,
        visible: (user && !user.roles.some(role => ['FOREMAN', 'SUPPLIER'].includes(role))) ?? false,
        render: (url: string, row: InstrumentItem) => {
          const hasImage = url && url.trim() !== '';
          return (
            <div className="flex items-center justify-center py-0.5">
              <div
                className="w-[40px] h-[40px] border border-gray-300 rounded-md overflow-hidden cursor-pointer group relative bg-gray-50 flex items-center justify-center"
                onClick={(e) => {
                  e.stopPropagation();
                  if (hasImage) {
                    handleImageClick(url);
                  } else {
                    handleImageUploadClick(row);
                  }
                }}
              >
                {hasImage ? (
                  <>
                    <img
                      src={url}
                      alt="Rasm"
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                      <Eye className="text-white" size={20} />
                    </div>
                  </>
                ) : (
                  <>
                    <Upload className="text-gray-400" size={20} />
                    <div className="absolute inset-0 bg-gray-200 bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                      <Upload className="text-gray-600" size={20} />
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        },
      },
      {
        id: 'materialType',
        label: 'Инструмент номи',
        accessor: 'materialType',
        width: 15,
        sortable: true,
        render: (v, row) => {
          const isNew = (row as any).id === ('new' as any);
          const isEditing = editingId === (row as any).resourceTypeId;
          if (isNew) {
            return (
              <Input
                value={newInstrument.name}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) =>
                  setNewInstrument({ ...newInstrument, name: e.target.value })
                }
                className={`h-8 ${errors.name ? 'border-red-500' : ''}`}
                placeholder="Инструмент номи"
              />
            );
          }
          if (isEditing) {
            return (
              <Input
                value={editingData?.name || ''}
                onClick={(e) => e.stopPropagation()}
                onChange={(e) =>
                  setEditingData({ ...editingData!, name: e.target.value })
                }
                className={`h-8 ${errors.name ? 'border-red-500' : ''}`}
              />
            );
          }
          return (
            <div className="px-2 py-0.5" title={v}>
              {String(v).slice(0, 30)}
              {String(v).length > 30 ? '...' : ''}
            </div>
          );
        },
      },
      {
        id: 'unit',
        label: 'Birlik',
        accessor: 'unit',
        width: 10,
        sortable: false,
        render: (_v, row) => {
          const isNew = (row as any).id === ('new' as any);
          const isEditing = editingId === (row as any).resourceTypeId;
          if (isNew) {
            return (
              <EditableCombobox
                value={newInstrument.unit || ''}
                options={unitOptions}
                onChange={(value) =>
                  setNewInstrument({ ...newInstrument, unit: value })
                }
                placeholder="Танланг"
                allowCustomValue={true}
              />
            );
          }
          if (isEditing) {
            return (
              <EditableCombobox
                value={editingData?.unit || ''}
                options={unitOptions}
                onChange={(value) =>
                  setEditingData({ ...editingData!, unit: value })
                }
                placeholder="Танланг"
                allowCustomValue={true}
              />
            );
          }
          return <div className="px-2 py-0.5">{(row as any).unit}</div>;
        },
      },
      {
        id: 'planAmount',
        label: 'Смета',
        accessor: 'planAmount',
        width: 10,
        sortable: true,
        render: (v) => (
          <div className="px-2 py-0.5">
            {v != null
              ? Number(v).toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })
              : 0}
          </div>
        ),
      },
      {
        id: 'usedAmount',
        label: 'Ишлатилган',
        accessor: 'usedAmount',
        width: 10,
        sortable: true,
        render: (v) => (
          <div className="px-2 py-0.5">
            {v != null
              ? Number(v).toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })
              : 0}
          </div>
        ),
      },
      {
        id: 'amount',
        label: 'Омборда',
        accessor: 'amount',
        width: 10,
        sortable: true,
        render: (v) => (
          <div className="px-2 py-0.5">
            {v != null
              ? Number(v).toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })
              : 0}
          </div>
        ),
      },
      {
        id: 'progressAmount',
        label: 'Жараёнда',
        accessor: 'progressAmount',
        width: 10,
        sortable: true,
        render: (v) => (
          <div className="px-2 py-0.5">
            {v != null
              ? Number(v).toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })
              : 0}
          </div>
        ),
      },
      {
        id: 'pendingAmount',
        label: 'Кутилмоқда',
        accessor: 'pendingAmount',
        width: 10,
        sortable: true,
        render: (v) => (
          <div className="px-2 py-0.5">
            {v != null
              ? Number(v).toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })
              : 0}
          </div>
        ),
      },
      {
        id: 'planRestAmount',
        label: 'Смета қолдиғи',
        accessor: 'planRestAmount',
        width: 10,
        sortable: true,
        render: (v) => (
          <div className="px-2 py-0.5">
            {v != null
              ? Number(v).toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                })
              : 0}
          </div>
        ),
      },
    ],
    [
      editingId,
      editingData,
      newInstrument,
      errors,
      categoryOptions,
      unitOptions,
      handleFavoriteToggle,
      handleImageClick,
      handleImageUploadClick,
      setNewInstrument,
      setEditingData,
    ]
  );

  // 2. ACTIONS - alohida useMemo
  const actions: DataTableAction<InstrumentItem>[] = useMemo(
    () => [
      {
        label: 'Сақлаш',
        icon: <Check className="w-4 h-4 text-green-600" />,
        onClick: () => handleSaveNew(),
        show: (row) => (row as any).id === ('new' as any),
        variant: 'ghost',
      },
      {
        label: 'Бекор қилиш',
        icon: <X className="w-4 h-4 text-red-600" />,
        onClick: () => handleCancelNew(),
        show: (row) => (row as any).id === ('new' as any),
        variant: 'ghost',
      },
      {
        label: 'Сақлаш',
        icon: <Check className="w-4 h-4 text-green-600" />,
        onClick: (row) => handleSaveEdit((row as any).resourceTypeId),
        show: (row) => editingId === (row as any).resourceTypeId,
        variant: 'ghost',
      },
      {
        label: 'Бекор қилиш',
        icon: <X className="w-4 h-4 text-red-600" />,
        onClick: () => handleCancelEdit(),
        show: (row) => editingId === (row as any).resourceTypeId,
        variant: 'ghost',
      },
      {
        label: 'Ўчириш',
        icon: <Trash2 className="w-4 h-4 text-red-600" />,
        onClick: (row) => handleDeleteClick(row as any),
        show: (row) =>
          editingId !== (row as any).resourceTypeId &&
          (row as any).id !== ('new' as any) &&
          ((row as any).amount || 0) === 0,
        variant: 'destructive',
      },
    ],
    [
      editingId,
      handleSaveNew,
      handleCancelNew,
      handleSaveEdit,
      handleCancelEdit,
      handleDeleteClick,
    ]
  );

  // 3. CONFIG - columns va actions'ni birlashtiradi
  const config: DataTableConfig<InstrumentItem> = useMemo(
    () => ({
      columns,
      actions: user && !user.roles.includes('FOREMAN') ? actions : [],
      enableSelection: true,
      enablePagination: false,
      emptyMessage: 'Ҳеч қандай инструмент топилмади',
      onSortChange: handleSortChange,
      onRowClick: () => {},
    }),
    [columns, actions, handleSortChange, handleRowClick]
  );

  // Column visibility and ordering
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useInstrumentColumns(config.columns);

  // Refs for measuring filter height
  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    }
  );

  const handleDeleteConfirm = async () => {
    if (!selectedInstrument) return { success: false };
    return await deleteInstrument(selectedInstrument.resourceTypeId);
  };

  const handleCloseDeleteDialog = () => {
    setIsDeleteDialogOpen(false);
    setSelectedInstrument(null);
  };

  // ======================================
  // FILTER HANDLERS
  // ======================================

  const handleBuildingChange = useCallback((value: string) => {
    setSelectedBuilding(value);
    setPage(0);
  }, []);

  const handleCategoryChange = useCallback((value: string) => {
    setSelectedCategory(value);
    setPage(0);
  }, []);

  const handleUnitChange = useCallback((value: string) => {
    setSelectedUnit(value);
    setPage(0);
  }, []);

  // Handle request button click
  const handleRequestButtonClick = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    setRequestSource(selectedBuilding !== 'all' ? selectedBuilding : '');
    // Build resourceTypeIds from selected rows
    const ids = instruments
      .filter((item: any) => selectedIds.includes(Number(item.id)))
      .map((item: any) => Number(item.resourceTypeId))
      .filter((v: any) => !!v);

    if (!ids.length) {
      setRequestItems([]);
      setRequestQty({});
      setRequestError(null);
      setRequestLoading(false);
      setRequestDate(getTodayDate());
      setRequestOpen(true);
      return;
    }

    (async () => {
      try {
        setRequestLoading(true);
        setRequestError(null);
        setRequestItems([]);
        setRequestQty({});
        const qs = ids.map((id: number) => `resourceTypeIds=${id}`).join('&');
        const res = await api.get(`/resources/all/selections?${qs}`);
        const list = res?.data?.data ?? res?.data ?? [];
        setRequestItems(Array.isArray(list) ? list : []);
      } catch (e: any) {
        setRequestError(
          e?.response?.data?.message || e.message || 'Юклашда хатолик'
        );
      } finally {
        setRequestLoading(false);
        setRequestDate(getTodayDate());
        setRequestOpen(true);
      }
    })();
  }, [selectedBuilding, selectedIds, instruments]);

  // Handle request submit
  const handleRequestSubmit = useCallback(async () => {
    try {
      setSubmitLoading(true);
      const sourceItems =
        requestItems.length > 0
          ? requestItems
          : instruments.filter((item: any) =>
              selectedIds.includes(Number(item.id))
            );

      const items = sourceItems
        .map((item: any) => {
          const key = Number(
            item.id ?? item.resourceTypeId ?? item.resourceId ?? 0
          );
          const amount = Number(requestQty[key] ?? 0);
          const resourceTypeId = Number(item.resourceTypeId ?? item.id ?? 0);
          return amount > 0 && resourceTypeId
            ? { resourceTypeId, amount }
            : null;
        })
        .filter(Boolean) as Array<{
        resourceTypeId: number;
        amount: number;
      }>;

      const payload = {
        type: 'REQUEST_MATERIAL' as const,
        sub: {
          sourceId: Number(requestSource) || 0,
          date: requestDate || undefined,
          comment: requestNote ?? '',
          items,
        },
      };

      await api.post('/requisitions', payload);
      toast.success('Муваффақиятли', 'Заявка юборилди');
      setRequestOpen(false);
      setRequestItems([]);
      setRequestQty({});
      setRequestNote('');
      setRequestDate(getTodayDate());
      setRequestSource('');
      setSelectedIds([]);
      setSelectAll(false);
    } catch (e: any) {
      setRequestError(
        e?.response?.data?.message || e.message || 'Юборишда хатолик'
      );
    } finally {
      setSubmitLoading(false);
    }
  }, [
    requestItems,
    requestQty,
    requestSource,
    requestDate,
    requestNote,
    instruments,
    selectedIds,
  ]);

  // Handle request dialog close
  const handleRequestDialogClose = useCallback((open: boolean) => {
    setRequestOpen(open);
    if (!open) {
      setRequestItems([]);
      setRequestQty({});
      setRequestError(null);
      setRequestNote('');
      setRequestLoading(false);
      setSubmitLoading(false);
    }
  }, []);

  // Handle image upload
  const handleImageUpload = useCallback(async () => {
    if (!selectedImageRow || !imageFile) {
      toast.error('Xatolik', 'Rasm tanlang');
      return;
    }

    const formData = new FormData();
    formData.append('image', imageFile);

    try {
      await api.put(
        `/images?type=ResourceTypeEntity&id=${selectedImageRow.resourceTypeId}`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      toast.success('Muvaffaqiyatli', 'Rasm yuklandi');
      setImageUploadDialogOpen(false);
      setImageFile(null);
      setSelectedImageRow(null);
      // Rasm yuklangandan so'ng birinchi sahifani qayta yuklaymiz
      setPage(0);
    } catch (error: any) {
      console.error('Upload error:', error);
      const errorMessage =
        error?.response?.data?.message || 'Rasm yuklashda xatolik';
      toast.error('Xatolik', errorMessage);
    }
  }, [selectedImageRow, imageFile, toast]);

  // Handle image file select with validation
  const handleImageFileSelect = useCallback(
    (file: File | null) => {
      if (file) {
        if (file.size > 1024 * 1024) {
          toast.error('Xatolik', "Rasm hajmi 1MB dan katta bo'lmasligi kerak");
          return;
        }
        setImageFile(file);
      } else {
        setImageFile(null);
      }
    },
    [toast]
  );

  // ======================================
  // RENDER
  // ======================================
  const isForeman = user?.roles?.includes('FOREMAN') ?? false;
  return (
    <div className="w-full flex flex-col">
      {/* Filters */}
      <div ref={filtersRef} className="sticky top-0 z-10 bg-white">
        <ResourceFilterBar
          isForeman={isForeman}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Инструментларни қидириш..."
          selectedBuilding={selectedBuilding}
          selectedCategory={selectedCategory}
          selectedUnit={selectedUnit}
          onBuildingChange={handleBuildingChange}
          onCategoryChange={handleCategoryChange}
          onUnitChange={handleUnitChange}
          buildingOptions={buildingOptions}
          categoryOptions={categoryOptionsForFilter}
          unitOptions={unitOptionsForFilter}
          onAddClick={handleStartAddNew}
          isAddingNew={isAddingNew}
          addButtonLabel="Инструмент қўшиш"
          canCreate={canCreate}
          selectedCount={selectedIds.length}
          onRequestClick={handleRequestButtonClick}
          onSettingsClick={() => setColumnVisibilityDialogOpen(true)}
          page={undefined}
          size={undefined}
          total={undefined}
          onPageChange={undefined}
          onSizeChange={undefined}
        />
      </div>

      {/* Error message */}
      {errors.submit && (
        <div className="flex-shrink-0 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {errors.submit}
        </div>
      )}

      {/* Loading */}
      {loading && allData.length === 0 ? (
        <div className="flex-shrink-0 w-full h-96 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Юкланмоқда...</p>
          </div>
        </div>
      ) : (
        <>
          {/* DataTable */}
          <div
            className="overflow-y-auto overflow-x-auto flex-shrink-0"
            style={{ height: tableHeight }}
          >
            <DataTable
              data={tableData}
              config={config}
              selectedRows={selectedIds}
              onSelectRow={handleSelectRow}
              onSelectAll={handleSelectAll}
              selectAll={selectAll}
              modifiedRows={editingId !== null ? [editingId] : []}
              storageKey="instruments-table-widths"
              visibleColumns={
                visibleColumns.length > 0 ? visibleColumns : undefined
              }
              columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              currentSorts={sorts}
              rowClassName={(row: InstrumentItem) => {
                return (row as any).red
                  ? 'bg-red-50 hover:bg-red-100 text-red-900'
                  : '';
              }}
            />
            {hasMore && !loading && allData.length > 0 && (
              <div
                ref={(el) => {
                  observerTarget.current = el;
                }}
                className="flex items-center justify-center py-4 min-h-[60px]"
              >
                {loadingMore && (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#635bff]" />
                    <span className="text-sm text-gray-600">
                      Юкланмоқда...
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {totalCount > 0 && (
            <div className="border-t border-gray-200 bg-white/80 backdrop-blur-sm px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Кўрсатилмоқда:{' '}
                  <span className="font-semibold text-gray-900">
                    {allData.length}
                  </span>{' '}
                  /{' '}
                  <span className="font-semibold text-gray-900">
                    {totalCount}
                  </span>
                </div>
                {!hasMore && allData.length > 0 && (
                  <div className="text-xs text-gray-500">
                    Барча маълумотлар кўрсатилди
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Column Visibility Dialog */}
          {visibleColumns.length > 0 && columnOrder.length > 0 && (
            <ColumnVisibilityDialog
              open={columnVisibilityDialogOpen}
              onOpenChange={setColumnVisibilityDialogOpen}
              columns={config.columns}
              visibleColumns={visibleColumns}
              columnOrder={columnOrder}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              storageKey="instruments-table-columns"
            />
          )}
        </>
      )}

      {/* Request Dialog */}
      <ResourceRequestDialog
        open={requestOpen}
        onOpenChange={handleRequestDialogClose}
        title="Инструмент сўраш"
        description="Танланган инструментлар учун сўралган миқдорларни киритинг."
        itemLabel="Инструмент"
        requestSource={requestSource}
        onSourceChange={setRequestSource}
        buildingOptions={buildingOptions}
        requestItems={requestItems}
        requestQty={requestQty}
        onQtyChange={(key, value) => {
          setRequestQty((prev) => ({ ...prev, [key]: value }));
        }}
        requestLoading={requestLoading}
        requestError={requestError}
        requestNote={requestNote}
        onNoteChange={setRequestNote}
        requestDate={requestDate}
        onDateChange={setRequestDate}
        onSubmit={handleRequestSubmit}
        submitLoading={submitLoading}
        selectedCount={selectedIds.length}
      />

      {/* Delete Confirmation Dialog */}
      <InstrumentDeleteDialog
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        instrument={selectedInstrument}
      />

      {/* Image Preview Dialog */}
      <ImagePreviewDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        imageUrl={imagePreviewUrl}
        alt="Instrument"
      />

      {/* Image Upload Dialog */}
      <ImageUploadDialog
        open={imageUploadDialogOpen}
        onOpenChange={(open) => {
          setImageUploadDialogOpen(open);
          if (!open) {
            setImageFile(null);
            setSelectedImageRow(null);
          }
        }}
        imageFile={imageFile}
        onFileSelect={handleImageFileSelect}
        onUpload={handleImageUpload}
        resourceType="instrument"
      />
    </div>
  );
};

export default Instruments;
