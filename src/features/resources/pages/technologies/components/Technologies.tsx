import { useState, useMemo, useCallback, useRef, useLayoutEffect } from 'react';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import {
  Plus,
  Search,
  Trash2,
  X,
  Check,
  Star,
  Eye,
  Upload,
  Settings2,
} from 'lucide-react';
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
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { useAppToast } from '@/components/common/Toast';
import { api } from '@/shared/lib/axios';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { useTechniqueColumns } from '../hooks/useTechniqueColumns';
import { TablePagination } from '@/components/common/TablePagination';

const Technologies = () => {
  // Filter States (localStorage'da saqlanmaydi)
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBuilding, setSelectedBuilding] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedUnit, setSelectedUnit] = useState<string>('all');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(100);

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
    search: searchQuery,
    type: 'TECHNIQUE',
    buildingId:
      selectedBuilding !== 'all' ? Number(selectedBuilding) : undefined,
    categoryId:
      selectedCategory !== 'all' ? Number(selectedCategory) : undefined,
    unitId: selectedUnit !== 'all' ? Number(selectedUnit) : undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

  // Unit options for EditableCombobox
  const unitOptions =
    unit?.map((u: any) => ({
      label: u.code,
      value: u.code, // string value
    })) || [];

  // Category options for EditableCombobox
  const categoryOptions =
    categoriesAll?.map((cat: any) => ({
      label: cat.name,
      value: cat.name, // string value
    })) || [];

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

  const config: DataTableConfig<TechniqueItem> = useMemo(
    () => ({
      columns: [
        {
          id: 'favorite',
          label: '',
          accessor: 'favorite' as any,
          width: 5,
          sortable: false,
          render: (_v, row) => (
            <div className="flex items-center justify-center">
              {(row as any).id === ('new' as any) ? null : (
                <Star
                  className={`w-4 h-4 cursor-pointer ${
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
      onRowClick: (row) => {
        if ((row as any).id === ('new' as any)) return;
        const isEditing = editingId === (row as any).resourceTypeId;
        if (!isEditing && editingId === null) {
          handleStartEdit(row as any);
        }
      },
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

  // ======================================
  // IMAGE HANDLERS (qolgan qismi)
  // ======================================
  const handleImageFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // Max size 1MB validation
      if (file.size > 1024 * 1024) {
        toast.error('Xatolik', "Rasm hajmi 1MB dan katta bo'lmasligi kerak");
        return;
      }
      setImageFile(file);
    }
  };

  const handleUploadImage = async () => {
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
  };

  // Filter handlers
  const handleSearchChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      setSearchQuery(e.target.value);
      setPage(0);
    },
    []
  );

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
      <div
        ref={filtersRef}
        className="flex-shrink-0 bg-white border-b shadow-sm"
      >
        <div className="px-4 py-4">
          {/* Filters Row */}
          <div className="flex items-center gap-2">
            {/* Search */}
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={18}
              />
              <Input
                type="search"
                placeholder="Технологияларни қидириш..."
                value={searchQuery}
                onChange={handleSearchChange}
                className="pl-10 h-9"
              />
            </div>

            {/* Building select */}
            <Select
              value={selectedBuilding}
              onValueChange={handleBuildingChange}
            >
              <SelectTrigger className="w-[140px] h-9">
                <SelectValue placeholder="Объект танланг" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Объектлар</SelectItem>
                {buildings?.map((item: any) => (
                  <SelectItem key={item.id} value={item.id.toString()}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Category select */}
            <Select
              value={selectedCategory}
              onValueChange={handleCategoryChange}
            >
              <SelectTrigger className="w-[140px] h-9">
                <SelectValue placeholder="Категория танланг" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Категориялар</SelectItem>
                {categoriesAll?.map((cat: any) => (
                  <SelectItem key={cat.id} value={cat.id.toString()}>
                    {cat.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Unit select */}
            <Select value={selectedUnit} onValueChange={handleUnitChange}>
              <SelectTrigger className="w-[140px] h-9">
                <SelectValue placeholder="Бирлик танланг" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Бирликлар</SelectItem>
                {unit?.map((u: any) => (
                  <SelectItem key={u.id} value={u.id.toString()}>
                    {u.code}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Add button */}
            <Button
              className="flex items-center gap-2 bg-[#635bff] text-white h-9"
              onClick={handleStartAddNew}
              disabled={isAddingNew}
            >
              <Plus className="w-4 h-4" /> Техника қўшиш
            </Button>

            {/* Settings button */}
            <Button
              variant="outline"
              size="sm"
              onClick={() => setColumnVisibilityDialogOpen(true)}
              className="h-9 flex items-center gap-2 ml-auto"
            >
              <Settings2 size={16} />
              Устунлар
            </Button>

            {/* Pagination */}
            {metadata && metadata.total > 0 && (
              <TablePagination
                page={page}
                size={size}
                total={metadata.total}
                onPageChange={setPage}
                onSizeChange={(newSize) => {
                  setSize(newSize);
                  setPage(0);
                }}
              />
            )}
          </div>
        </div>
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
            className="overflow-y-auto overflow-x-hidden flex-shrink-0"
            style={{ height: tableHeight }}
          >
            <DataTable
              data={tableData}
              config={config}
              selectedRows={selectedIds}
              onSelectRow={(id) => {
                if (id === ('new' as any)) return;
                setSelectedIds((prev) => {
                  const exists = prev.includes(Number(id));
                  const next = exists
                    ? prev.filter((x) => x !== Number(id))
                    : [...prev, Number(id)];
                  setSelectAll(
                    next.length > 0 && next.length === techniques.length
                  );
                  return next;
                });
              }}
              onSelectAll={(checked) => {
                if (checked) {
                  const allIds = techniques.map((m) => Number(m.id));
                  setSelectedIds(allIds);
                  setSelectAll(true);
                } else {
                  setSelectedIds([]);
                  setSelectAll(false);
                }
              }}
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

      {/* Image Preview Modal */}
      <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
        <DialogContent className="max-w-4xl">
          <div className="flex justify-center">
            <img
              src={imagePreviewUrl}
              alt="Technique"
              className="max-h-[80vh] rounded-lg"
            />
          </div>
        </DialogContent>
      </Dialog>

      {/* Image Upload Dialog */}
      <Dialog
        open={imageUploadDialogOpen}
        onOpenChange={setImageUploadDialogOpen}
      >
        <DialogContent className="max-w-md">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Rasm yuklash</h3>

            {imageFile && (
              <div className="flex justify-center">
                <img
                  src={URL.createObjectURL(imageFile)}
                  alt="Preview"
                  className="max-h-64 rounded-lg"
                />
              </div>
            )}

            <div className="flex justify-center">
              <label htmlFor="image-upload-tech" className="cursor-pointer">
                <input
                  id="image-upload-tech"
                  type="file"
                  accept="image/*"
                  onChange={handleImageFileSelect}
                  className="hidden"
                />
                <div className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground">
                  <Upload size={16} />
                  Rasm tanlang
                </div>
              </label>
            </div>
            <p className="text-xs text-gray-500 text-center">Макс: 1МБ</p>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setImageUploadDialogOpen(false);
                  setImageFile(null);
                  setSelectedImageRow(null);
                }}
              >
                Бекор қилиш
              </Button>
              <Button
                onClick={handleUploadImage}
                disabled={!imageFile}
                className="bg-[#635bff] hover:bg-[#7200e0]"
              >
                Юклаш
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Technologies;
