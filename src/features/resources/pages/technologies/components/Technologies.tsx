import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Star, Eye, Upload, Check, X, Trash2, Loader2 } from 'lucide-react';
import { updateFavorite } from '@/features/resource-estimates/api/resourcesapi';
import { useCategories } from '@/hooks/common/useCategories';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useUnits } from '@/hooks/common/useUnits';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import type {
  TechniqueCreateRequest,
  TechniqueItem,
} from '../types/techniqueTypes';
import {
  techniquesGet,
  techniqueCreate,
  techniqueUpdate,
  techniqueDelete,
} from '../api/techniqueapi';
import { DataTable } from '@/components/common/DataTable';
import { useAppToast } from '@/components/common/Toast';
import { api } from '@/shared/lib/axios';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { useTechniqueColumns } from '../hooks/useTechniqueColumns';
import { ResourceFilterBar } from '@/features/resources/components/ResourceFilterBar';
import { ImageUploadDialog } from '@/features/resources/components/ImageUploadDialog';
import { ImagePreviewDialog } from '@/features/resources/components/ImagePreviewDialog';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
import { MaterialDeleteDialog } from '../../materials/components/MaterialDeleteDialog';
import { useAuthStore } from '@/features/auth/store/useAuthStore';

const Technologies = () => {
  // Filter States (localStorage'da saqlanmaydi)
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [selectedBuilding, setSelectedBuilding] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedUnit, setSelectedUnit] = useState<string>('all');
  // Lazy loading (default 20 ta yuklash)
  const [allData, setAllData] = useState<TechniqueItem[]>([]);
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

  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newTechnique, setNewTechnique] = useState<TechniqueCreateRequest>({
    name: '',
    code: '',
    category: '',
    unit: '',
    type: 'TECHNIQUE',
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<TechniqueCreateRequest | null>(
    null
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);

  // Image states
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const [imageUploadDialogOpen, setImageUploadDialogOpen] = useState(false);
  const [selectedImageRow, setSelectedImageRow] =
    useState<TechniqueItem | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedMaterial, setSelectedMaterial] =
    useState<TechniqueItem | null>(null);

  const toast = useAppToast();
  const { categoriesAll } = useCategories();
  const { buildings } = useBuildings();
  const { unit } = useUnits();

  // Memoize filter options to prevent unnecessary re-renders
  const buildingOptions = useMemo(
    () =>
      buildings?.map((item: any) => ({
        id: item.id,
        name: item.name,
        value: item.id.toString(),
      })) || [],
    [buildings]
  );

  const categoryOptionsForSelect = useMemo(
    () =>
      categoriesAll?.map((cat: any) => ({
        id: cat.id,
        name: cat.name,
        value: cat.id.toString(),
      })) || [],
    [categoriesAll]
  );

  const unitOptionsForSelect = useMemo(
    () =>
      unit?.map((u: any) => ({
        id: u.id,
        name: u.code,
        code: u.code,
        value: u.id.toString(),
      })) || [],
    [unit]
  );

  // TECHNIQUE larni sahifalar bo'yicha olish helperi
  const fetchTechniquesPage = useCallback(
    async (pageNum: number) => {
      const params: any = {
        page: pageNum,
        size,
        search: debouncedSearchQuery,
        type: 'TECHNIQUE',
        buildingId:
          selectedBuilding !== 'all' ? Number(selectedBuilding) : undefined,
        categoryId:
          selectedCategory !== 'all' ? Number(selectedCategory) : undefined,
        unitId: selectedUnit !== 'all' ? Number(selectedUnit) : undefined,
        sorts: sorts.length > 0 ? sorts : undefined,
      };

      const res = await techniquesGet(params);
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

  // Unit options for EditableCombobox
  const unitOptions = useMemo(
    () =>
      unit?.map((u: any) => ({
        label: u.code,
        value: u.code, // string value
      })) || [],
    [unit]
  );

  // Category options for EditableCombobox
  const categoryOptions = useMemo(
    () =>
      categoriesAll?.map((cat: any) => ({
        label: cat.name,
        value: cat.name, // string value
      })) || [],
    [categoriesAll]
  );

  // Lazy load uchun sahifalar bo'yicha fetch va holatni boshqarish
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (page === 0) {
        setLoading(true);
        setLoadingMore(false);
      } else {
        setLoadingMore(true);
      }

      try {
        const { items, total } = await fetchTechniquesPage(page);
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
        console.error('[Technologies] Error fetching techniques:', error);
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
  }, [page, fetchTechniquesPage]);

  // Infinite scroll uchun IntersectionObserver
  useEffect(() => {
    if (!observerTarget.current || !hasMore || loading) {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry.isIntersecting && hasMore && !loading && !loadingMore) {
          setPage((prev) => prev + 1);
        }
      },
      { threshold: 0.1 }
    );

    const currentTarget = observerTarget.current;
    observer.observe(currentTarget);

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, loading, loadingMore, allData.length]);

  const tableData = useMemo(
    () =>
      isAddingNew
        ? ([
            {
              id: 'new' as any,
              favorite: false,
              code: newTechnique.code,
              materialType: newTechnique.name,
              categoryName: '',
              unit: '',
              amount: 0,
              price: 0,
              moneyType: '',
              sourceName: '',
              createdAt: '',
              resourceTypeId: 0,
            } as unknown as TechniqueItem,
            ...allData,
          ] as TechniqueItem[])
        : allData,
    [isAddingNew, newTechnique.code, newTechnique.name, allData]
  );

  // CRUD wrapperlar – API chaqiruvlari va keyin birinchi sahifani qayta yuklash
  const createTechnique = useCallback(
    async (data: TechniqueCreateRequest) => {
      try {
        await techniqueCreate(data);
        setPage(0);
        return { success: true };
      } catch (err: any) {
        console.error('Create Error:', err);
        return { success: false, error: err.message };
      }
    },
    []
  );

  const updateTechnique = useCallback(
    async (id: number, data: TechniqueCreateRequest) => {
      try {
        await techniqueUpdate(id, data as any);
        setPage(0);
        return { success: true };
      } catch (err: any) {
        console.error('Update Error:', err);
        return { success: false, error: err.message };
      }
    },
    []
  );

  const deleteTechnique = useCallback(async (id: number) => {
    try {
      await techniqueDelete(id);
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
  const handleFavoriteToggle = useCallback(
    async (item: TechniqueItem) => {
      try {
        await updateFavorite(
          'ResourceTypeEntity',
          item.resourceTypeId,
          !Boolean(item.favorite)
        );
        // Favorite o'zgarganda birinchi sahifani qayta yuklaymiz
        setPage(0);
      } catch {}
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

  const handleImageUploadClick = useCallback((row: TechniqueItem) => {
    setSelectedImageRow(row);
    setImageUploadDialogOpen(true);
  }, []);

  const validate = useCallback((data: TechniqueCreateRequest): boolean => {
    const newErrors: Record<string, string> = {};
    if (!data.name.trim()) newErrors.name = 'Техника номи киритилиши шарт';
    if (!data.code.trim()) newErrors.code = 'Код киритилиши шарт';
    if (!data.category || !data.category.trim())
      newErrors.category = 'Категория танланиши шарт';
    if (!data.unit || !data.unit.trim())
      newErrors.unit = 'Бирлик танланиши шарт';
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, []);

  const handleStartAddNew = useCallback(() => {
    setIsAddingNew(true);
    setEditingId(null);
    setNewTechnique({
      name: '',
      code: '',
      category: '',
      unit: '',
      type: 'TECHNIQUE',
    });
    setErrors({});
  }, []);

  const handleSaveNew = useCallback(async () => {
    if (!validate(newTechnique)) return;
    const result = await createTechnique(newTechnique);
    if (result.success) {
      setIsAddingNew(false);
      setNewTechnique({
        name: '',
        code: '',
        category: '',
        unit: '',
        type: 'TECHNIQUE',
      });
      setErrors({});
    } else {
      setErrors({ submit: result.error || 'Хатолик юз берди' });
    }
  }, [newTechnique, validate, createTechnique]);

  const handleCancelNew = useCallback(() => {
    setIsAddingNew(false);
    setNewTechnique({
      name: '',
      code: '',
      category: '',
      unit: '',
      type: 'TECHNIQUE',
    });
    setErrors({});
  }, []);

  const handleStartEdit = useCallback((item: TechniqueItem) => {
    setEditingId(item.resourceTypeId);
    setEditingData({
      name: item.materialType,
      code: item.code,
      category: '',
      unit: item.unit || '',
      type: 'TECHNIQUE',
    });
    setIsAddingNew(false);
    setErrors({});
  }, []);

  const handleSaveEdit = useCallback(
    async (id: number) => {
      if (!editingData || !validate(editingData)) return;
      const result = await updateTechnique(id, editingData);
      if (result.success) {
        setEditingId(null);
        setEditingData(null);
        setErrors({});
      } else {
        setErrors({ submit: result.error || 'Хатолик юz berdi' });
      }
    },
    [editingData, validate, updateTechnique]
  );

  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setEditingData(null);
    setErrors({});
  }, []);

  const handleDeleteClick = useCallback((item: TechniqueItem) => {
    setSelectedMaterial(item);
    setIsDeleteDialogOpen(true);
  }, []);

  const handleDeleteConfirm = async () => {
    if (!selectedMaterial) return { success: false };
    return await deleteTechnique(selectedMaterial.resourceTypeId);
  };

  const handleCloseDeleteDialog = () => {
    setIsDeleteDialogOpen(false);
    setSelectedMaterial(null);
  };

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
    (row: TechniqueItem) => {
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

  const config: DataTableConfig<TechniqueItem> = useMemo(
    () => ({
      columns: [
        {
          id: 'favorite',
          label: '',
          accessor: 'favorite' as any,
          width: 5,
          sortable: true,
          render: (_v, row) => (
            <div
              onClick={(e) => {
                e.stopPropagation();
                handleFavoriteToggle(row as any);
              }}
              className="flex items-center justify-center py-1"
            >
              {(row as any).id === ('new' as any) ? null : (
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
          ),
        },
        {
          id: 'image',
          label: 'Расм',
          accessor: 'url' as any,
          width: 6,
          visible: (user && !user.roles.some(role => ['FOREMAN', 'SUPPLIER'].includes(role))) ?? false,
          render: (url: string, row: TechniqueItem) => {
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
          label: 'Техника номи',
          accessor: 'materialType',
          width: 20,
          sortable: true,
          render: (v, row) => {
            const isNew = (row as any).id === ('new' as any);
            const isEditing = editingId === (row as any).resourceTypeId;
            if (isNew)
              return (
                <Input
                  value={newTechnique.name}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setNewTechnique({ ...newTechnique, name: e.target.value })
                  }
                  className={`h-8 ${errors.name ? 'border-red-500' : ''}`}
                  placeholder="Техника номи"
                />
              );
            if (isEditing)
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
            return (
              <div className="px-2 py-0.5" title={v}>
                {String(v).slice(0, 30)}
                {String(v).length > 30 ? '...' : ''}
              </div>
            );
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
      actions:
        user && !user.roles.includes('FOREMAN')
          ? [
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
                  (row as any).id !== ('new' as any),
                variant: 'destructive',
              },
            ]
          : [],
      enableSelection: true,
      enablePagination: false,
      emptyMessage: 'Ҳеч қандай техника топилмади',
      onSortChange: handleSortChange,
      onRowClick: () => {},
    }),
    [
      handleSortChange,
      editingId,
      errors,
      newTechnique,
      editingData,
      categoryOptions,
      unitOptions,
      handleFavoriteToggle,
      handleImageClick,
      handleImageUploadClick,
      handleSaveNew,
      handleCancelNew,
      handleSaveEdit,
      handleCancelEdit,
      handleDeleteClick,
      handleStartEdit,
      handleRowClick,
    ]
  );

  // Column visibility and ordering
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useTechniqueColumns(config.columns);

  // Refs for measuring filter height
  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    }
  );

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
      // Rasm yuklanganda ma'lumotlarni yangilash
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

  // Filter handlers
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
  const isForeman = user?.roles?.includes('FOREMAN') ?? false;
  return (
    <div className="w-full flex flex-col">
      {/* Filters */}
      <div ref={filtersRef} className="sticky top-0 z-10 bg-white">
        <ResourceFilterBar
          isForeman={isForeman}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Технологияларни қидириш..."
          selectedBuilding={selectedBuilding}
          selectedCategory={selectedCategory}
          selectedUnit={selectedUnit}
          onBuildingChange={handleBuildingChange}
          onCategoryChange={handleCategoryChange}
          onUnitChange={handleUnitChange}
          buildingOptions={buildingOptions}
          categoryOptions={categoryOptionsForSelect}
          unitOptions={unitOptionsForSelect}
          onAddClick={handleStartAddNew}
          isAddingNew={isAddingNew}
          addButtonLabel="Техника қўшиш"
          canCreate={false}
          selectedCount={selectedIds.length}
          onRequestClick={() => {}}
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

      {/* Loading - faqat birinchi yuklanishda */}
      {loading && allData.length === 0 ? (
        <div className="flex-shrink-0 w-full h-96 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Юкланмоқда...</p>
          </div>
        </div>
      ) : (
        <>
          {/* DataTable + lazy loader */}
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
              storageKey="technologies-table-widths"
              visibleColumns={
                visibleColumns.length > 0 ? visibleColumns : undefined
              }
              columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              currentSorts={sorts}
              rowClassName={(row: TechniqueItem) => {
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

          {/* Footer with total count */}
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
              storageKey="technologies-table-columns"
            />
          )}
        </>
      )}

      {/* Image Preview Dialog */}
      <ImagePreviewDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        imageUrl={imagePreviewUrl}
        alt="Technique"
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
        resourceType="technique"
      />

      {/* Delete Confirmation Dialog */}
      <MaterialDeleteDialog
        type="TECHNIQUE"
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        material={selectedMaterial}
      />
    </div>
  );
};

export default Technologies;
