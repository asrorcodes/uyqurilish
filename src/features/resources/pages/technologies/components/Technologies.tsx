import {
  useState,
  useMemo,
  useCallback,
  useRef,
  useLayoutEffect,
  useEffect,
} from 'react';
import { Input } from '@/components/ui/input';
import { Trash2, X, Check, Star, Eye, Upload } from 'lucide-react';
import { updateFavorite } from '@/features/resource-estimates/api/resourcesapi';
import { useCategories } from '@/hooks/common/useCategories';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useUnits } from '@/hooks/common/useUnits';
import { EditableCombobox } from '@/components/common/EditableCombobox';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import type {
  TechniqueCreateRequest,
  TechniqueItem,
} from '../types/techniqueTypes';
import { useTechniques } from '../hooks/useTechnique';
import { DataTable } from '@/components/common/DataTable';
import { useAppToast } from '@/components/common/Toast';
import { api } from '@/shared/lib/axios';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { useTechniqueColumns } from '../hooks/useTechniqueColumns';
import { ResourceFilterBar } from '@/features/resources/components/ResourceFilterBar';
import { ImageUploadDialog } from '@/features/resources/components/ImageUploadDialog';
import { ImagePreviewDialog } from '@/features/resources/components/ImagePreviewDialog';

const Technologies = () => {
  // Filter States (localStorage'da saqlanmaydi)
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [selectedBuilding, setSelectedBuilding] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedUnit, setSelectedUnit] = useState<string>('all');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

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

  const {
    techniques,
    loading,
    metadata,
    createTechnique,
    updateTechnique,
    deleteTechnique,
    refetch,
  } = useTechniques({
    page,
    size,
    search: debouncedSearchQuery, // Use debounced search instead
    type: 'TECHNIQUE',
    buildingId:
      selectedBuilding !== 'all' ? Number(selectedBuilding) : undefined,
    categoryId:
      selectedCategory !== 'all' ? Number(selectedCategory) : undefined,
    unitId: selectedUnit !== 'all' ? Number(selectedUnit) : undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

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
            ...techniques,
          ] as TechniqueItem[])
        : techniques,
    [isAddingNew, newTechnique.code, newTechnique.name, techniques]
  );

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
        await refetch();
      } catch {}
    },
    [refetch]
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
      category: item.categoryName || '',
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
        setErrors({ submit: result.error || 'Хатолик юз берди' });
      }
    },
    [editingData, validate, updateTechnique]
  );

  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setEditingData(null);
    setErrors({});
  }, []);

  const handleDeleteClick = useCallback(
    async (item: TechniqueItem) => {
      await deleteTechnique(item.resourceTypeId);
    },
    [deleteTechnique]
  );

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
        setSelectAll(next.length > 0 && next.length === techniques.length);
        return next;
      });
    },
    [techniques.length]
  );

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      if (checked) {
        const allIds = techniques.map((m) => Number(m.id));
        setSelectedIds(allIds);
        setSelectAll(true);
      } else {
        setSelectedIds([]);
        setSelectAll(false);
      }
    },
    [techniques]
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
              className="flex items-center justify-center py-6"
            >
              {(row as any).id === ('new' as any) ? null : (
                <Star
                  className={`size-5 cursor-pointer ${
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
          render: (url: string, row: TechniqueItem) => {
            const hasImage = url && url.trim() !== '';
            return (
              <div className="flex items-center justify-center py-1">
                <div
                  className="w-[60px] h-[60px] border border-gray-300 rounded-md overflow-hidden cursor-pointer group relative bg-gray-50 flex items-center justify-center"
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
                      {' '}
                      <img
                        src={url}
                        alt="Rasm"
                        className="w-full h-full object-cover"
                      />{' '}
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                        {' '}
                        <Eye className="text-white" size={24} />{' '}
                      </div>{' '}
                    </>
                  ) : (
                    <>
                      {' '}
                      <Upload className="text-gray-400" size={24} />{' '}
                      <div className="absolute inset-0 bg-gray-200 bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                        {' '}
                        <Upload className="text-gray-600" size={24} />{' '}
                      </div>{' '}
                    </>
                  )}
                </div>
              </div>
            );
          },
        },
        {
          id: 'code',
          label: 'Код',
          accessor: 'code',
          width: 10,
          sortable: true,
          render: (v, row) => {
            const isNew = (row as any).id === ('new' as any);
            const isEditing = editingId === (row as any).resourceTypeId;
            if (isNew)
              return (
                <Input
                  value={newTechnique.code}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setNewTechnique({ ...newTechnique, code: e.target.value })
                  }
                  className={`h-8 ${errors.code ? 'border-red-500' : ''}`}
                  placeholder="Код"
                />
              );
            if (isEditing)
              return (
                <Input
                  value={editingData?.code || ''}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setEditingData({ ...editingData!, code: e.target.value })
                  }
                  className={`h-8 ${errors.code ? 'border-red-500' : ''}`}
                />
              );
            return <div className="px-2 py-1">{v}</div>;
          },
        },
        {
          id: 'materialType',
          label: 'Техника номи',
          accessor: 'materialType',
          width: 40,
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
              <div className="px-2 py-1" title={v}>
                {String(v).slice(0, 30)}
                {String(v).length > 30 ? '...' : ''}
              </div>
            );
          },
        },
        {
          id: 'categoryName',
          label: 'Категория',
          accessor: 'categoryName',
          width: 15,
          sortable: false,
          render: (_v, row) => {
            const isNew = (row as any).id === ('new' as any);
            const isEditing = editingId === (row as any).resourceTypeId;
            if (isNew)
              return (
                <EditableCombobox
                  value={newTechnique.category || ''}
                  options={categoryOptions}
                  onChange={(value) =>
                    setNewTechnique({ ...newTechnique, category: value })
                  }
                  placeholder="Танланг"
                  allowCustomValue={true}
                />
              );
            if (isEditing)
              return (
                <EditableCombobox
                  value={editingData?.category || ''}
                  options={categoryOptions}
                  onChange={(value) =>
                    setEditingData({ ...editingData!, category: value })
                  }
                  placeholder="Танланг"
                  allowCustomValue={true}
                />
              );
            return <div className="px-2 py-1">{(row as any).categoryName}</div>;
          },
        },
        {
          id: 'unit',
          label: 'Бирлик',
          accessor: 'unit',
          width: 10,
          sortable: false,
          render: (_v, row) => {
            const isNew = (row as any).id === ('new' as any);
            const isEditing = editingId === (row as any).resourceTypeId;
            if (isNew)
              return (
                <EditableCombobox
                  value={newTechnique.unit || ''}
                  options={unitOptions}
                  onChange={(value) =>
                    setNewTechnique({ ...newTechnique, unit: value })
                  }
                  placeholder="Танланг"
                  allowCustomValue={true}
                />
              );
            if (isEditing)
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
            return <div className="px-2 py-1">{(row as any).unit}</div>;
          },
        },
        {
          id: 'amount',
          label: 'Миқдор',
          accessor: 'amount',
          width: 10,
          sortable: true,
          render: (v) => <div className="px-2 py-1">{v || 0}</div>,
        },
        {
          id: 'price',
          label: 'Нарх',
          accessor: 'price',
          width: 10,
          sortable: true,
          render: (v) => <div className="px-2 py-1">{v || 0} </div>,
        },
        {
          id: 'totalPrice',
          label: 'Умумий нарх',
          accessor: 'amount',
          width: 12,
          sortable: false,
          render: (_v, r) => (
            <div className="px-2 py-1">
              {(
                ((r as any).amount || 0) * ((r as any).price || 0)
              ).toLocaleString()}
            </div>
          ),
        },
        {
          id: 'sourceName',
          label: 'Манба',
          accessor: 'sourceName',
          width: 15,
          sortable: false,
          render: (v) => <div className="px-2 py-1">{v}</div>,
        },
        {
          id: 'createdAt',
          label: 'Яратилган',
          accessor: 'createdAt',
          width: 10,
          sortable: true,
          render: (v) => (
            <div className="px-2 py-1">
              {v && v !== '9999-12-31T00:00:00'
                ? new Date(v).toLocaleDateString('uz-UZ')
                : '-'}
            </div>
          ),
        },
      ],
      actions: [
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
      ],
      enableSelection: true,
      enablePagination: false,
      emptyMessage: 'Ҳеч қандай техника топилмади',
      onSortChange: handleSortChange,
      onRowClick: handleRowClick,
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
  const [tableHeight, setTableHeight] = useState<string>('calc(100vh)');

  // Calculate table height based on filter height
  useLayoutEffect(() => {
    const calculateHeight = () => {
      if (!filtersRef.current) {
        // If ref is not ready, use default calculation
        const defaultHeight = window.innerHeight - 250; // Approximate header + filter heights
        setTableHeight(`${Math.max(400, defaultHeight)}px`);
        return;
      }

      const headerHeight = 56; // MainLayout header height (approximately)
      const filtersHeight = filtersRef.current.offsetHeight;
      const padding = 32; // Total padding

      const availableHeight =
        window.innerHeight - headerHeight - filtersHeight - padding;
      setTableHeight(`${Math.max(400, availableHeight)}px`);
    };

    // Calculate after a short delay to ensure ref is ready
    const timeoutId = setTimeout(() => {
      calculateHeight();
    }, 0);

    // Observe window resize
    window.addEventListener('resize', calculateHeight);

    // Observe filters height changes using ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      calculateHeight();
    });

    // Use setTimeout to ensure ref is mounted before observing
    const observeTimeoutId = setTimeout(() => {
      if (filtersRef.current) {
        resizeObserver.observe(filtersRef.current);
      }
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      clearTimeout(observeTimeoutId);
      window.removeEventListener('resize', calculateHeight);
      resizeObserver.disconnect();
    };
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
      refetch();
    } catch (error: any) {
      console.error('Upload error:', error);
      const errorMessage =
        error?.response?.data?.message || 'Rasm yuklashda xatolik';
      toast.error('Xatolik', errorMessage);
    }
  }, [selectedImageRow, imageFile, toast, refetch]);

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

  return (
    <div className="w-full flex flex-col">
      {/* Filters */}
      <div ref={filtersRef} className="sticky top-0 z-10 bg-white">
        <ResourceFilterBar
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
          selectedCount={0}
          onRequestClick={() => {}}
          onSettingsClick={() => setColumnVisibilityDialogOpen(true)}
          page={page}
          size={size}
          total={metadata?.total || 0}
          onPageChange={setPage}
          onSizeChange={setSize}
        />
      </div>

      {/* Error message */}
      {errors.submit && (
        <div className="flex-shrink-0 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {errors.submit}
        </div>
      )}

      {/* Loading */}
      {loading && techniques.length === 0 ? (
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
              storageKey="technologies-table-widths"
              visibleColumns={
                visibleColumns.length > 0 ? visibleColumns : undefined
              }
              columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              currentSorts={sorts}
              rowClassName={(row: TechniqueItem) => {
                // Agar red maydoni true bo'lsa, qatorni qizil rangga bo'yash
                return (row as any).red
                  ? 'bg-red-50 hover:bg-red-100 text-red-900'
                  : '';
              }}
            />
          </div>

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
    </div>
  );
};

export default Technologies;
