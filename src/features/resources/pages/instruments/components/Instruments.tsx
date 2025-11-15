import {
  useState,
  useMemo,
  useCallback,
  useRef,
  useLayoutEffect,
  useEffect,
} from 'react';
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
  Package,
  Settings2,
} from 'lucide-react';
// import { Checkbox } from "@/components/ui/checkbox";
import { updateFavorite } from '@/features/resource-estimates/api/resourcesapi';
import { useCategories } from '@/hooks/common/useCategories';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useUnits } from '@/hooks/common/useUnits';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import type {
  InstrumentCreateRequest,
  InstrumentItem,
} from '../types/instrumentTypes';
import { useInstruments } from '../hooks/useInstrument';
import { InstrumentDeleteDialog } from './Instrumentdeletedialog';
import { DataTable } from '@/components/common/DataTable';
import { api } from '@/shared/lib/axios';
import { useAppToast } from '@/components/common/Toast';
import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { useInstrumentColumns } from '../hooks/useInstrumentColumns';
import { TablePagination } from '@/components/common/TablePagination';
import { permissions } from '@/shared/common/permissionApi';

const Instruments = () => {
  // ======================================
  // STATE MANAGEMENT
  // ======================================
  // Permission state
  const [canCreate, setCanCreate] = useState<boolean>(false);

  // Filter States (localStorage'da saqlanmaydi)
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBuilding, setSelectedBuilding] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedUnit, setSelectedUnit] = useState<string>('all');
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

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
    category_id: 0,
    unit_id: 0,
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

  // Instruments hook with filters
  const {
    instruments,
    loading,
    metadata,
    createInstrument,
    updateInstrument,
    deleteInstrument,
    refetch,
  } = useInstruments({
    page,
    size,
    search: searchQuery,
    type: 'INSTRUMENT',
    buildingId:
      selectedBuilding !== 'all' ? Number(selectedBuilding) : undefined,
    categoryId:
      selectedCategory !== 'all' ? Number(selectedCategory) : undefined,
    unitId: selectedUnit !== 'all' ? Number(selectedUnit) : undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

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
            ...instruments,
          ] as InstrumentItem[])
        : instruments,
    [isAddingNew, newInstrument.code, newInstrument.name, instruments]
  );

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
        await refetch();
      } catch (e) {
        // swallow
      }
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
    if (!data.category_id || data.category_id === 0) {
      newErrors.category_id = 'Категория танланиши шарт';
    }
    if (!data.unit_id || data.unit_id === 0) {
      newErrors.unit_id = 'Бирлик танланиши шарт';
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
      category_id: 0,
      unit_id: 0,
    });
    setErrors({});
  }, []);

  // Yangi instrumentni saqlash
  const handleSaveNew = useCallback(async () => {
    if (!validate(newInstrument)) return;

    const result = await createInstrument(newInstrument);
    if (result.success) {
      setIsAddingNew(false);
      setNewInstrument({ name: '', code: '', category_id: 0, unit_id: 0 });
      setErrors({});
    } else {
      setErrors({ submit: result.error || 'Хатолик юз берди' });
    }
  }, [newInstrument, validate, createInstrument]);

  // Yangi instrumentni bekor qilish
  const handleCancelNew = useCallback(() => {
    setIsAddingNew(false);
    setNewInstrument({ name: '', code: '', category_id: 0, unit_id: 0 });
    setErrors({});
  }, []);

  // Tahrirlashni boshlash
  const handleStartEdit = useCallback((instrument: InstrumentItem) => {
    setEditingId(instrument.resourceTypeId);
    setEditingData({
      name: instrument.materialType,
      code: instrument.code,
      category_id: instrument.categoryId,
      unit_id: instrument.unitId,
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

  const config: DataTableConfig<InstrumentItem> = useMemo(
    () => ({
      columns: [
        {
          id: 'favorite',
          label: '',
          accessor: 'favorite' as any,
          width: 5,
          sortable: false,
          render: (_value, row) => {
            const isNew = (row as any).id === ('new' as any);
            return (
              <div className="flex items-center justify-center">
                {isNew ? null : (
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
            );
          },
        },
        {
          id: 'image',
          label: 'Расм',
          accessor: 'url' as any,
          width: 6,
          render: (url: string, row: InstrumentItem) => {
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
                      <img
                        src={url}
                        alt="Rasm"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                        <Eye className="text-white" size={24} />
                      </div>
                    </>
                  ) : (
                    <>
                      <Upload className="text-gray-400" size={24} />
                      <div className="absolute inset-0 bg-gray-200 bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                        <Upload className="text-gray-600" size={24} />
                      </div>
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
            if (isNew) {
              return (
                <Input
                  value={newInstrument.code}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setNewInstrument({ ...newInstrument, code: e.target.value })
                  }
                  className={`h-8 ${errors.code ? 'border-red-500' : ''}`}
                  placeholder="Код"
                />
              );
            }
            if (isEditing) {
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
            }
            return <div className="px-2 py-1">{v}</div>;
          },
        },
        {
          id: 'materialType',
          label: 'Инструмент номи',
          accessor: 'materialType',
          width: 25,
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
            if (isNew) {
              return (
                <Select
                  value={newInstrument.category_id.toString()}
                  onValueChange={(value) =>
                    setNewInstrument({
                      ...newInstrument,
                      category_id: Number(value),
                    })
                  }
                >
                  <SelectTrigger
                    className={`h-8 ${
                      errors.category_id ? 'border-red-500' : ''
                    }`}
                  >
                    <SelectValue placeholder="Танланг" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoriesAll?.map((cat: any) => (
                      <SelectItem key={cat.id} value={cat.id.toString()}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              );
            }
            if (isEditing) {
              return (
                <Select
                  value={editingData?.category_id.toString() || '0'}
                  onValueChange={(value) =>
                    setEditingData({
                      ...editingData!,
                      category_id: Number(value),
                    })
                  }
                >
                  <SelectTrigger
                    className={`h-8 ${
                      errors.category_id ? 'border-red-500' : ''
                    }`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categoriesAll?.map((cat: any) => (
                      <SelectItem key={cat.id} value={cat.id.toString()}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              );
            }
            return <div className="px-2 py-1">{(row as any).categoryName}</div>;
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
                <Select
                  value={newInstrument.unit_id.toString()}
                  onValueChange={(value) =>
                    setNewInstrument({
                      ...newInstrument,
                      unit_id: Number(value),
                    })
                  }
                >
                  <SelectTrigger
                    className={`h-8 ${errors.unit_id ? 'border-red-500' : ''}`}
                  >
                    <SelectValue placeholder="Танланг" />
                  </SelectTrigger>
                  <SelectContent>
                    {unit?.map((u: any) => (
                      <SelectItem key={u.id} value={u.id.toString()}>
                        {u.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              );
            }
            if (isEditing) {
              return (
                <Select
                  value={editingData?.unit_id.toString() || '0'}
                  onValueChange={(value) =>
                    setEditingData({ ...editingData!, unit_id: Number(value) })
                  }
                >
                  <SelectTrigger
                    className={`h-8 ${errors.unit_id ? 'border-red-500' : ''}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {unit?.map((u: any) => (
                      <SelectItem key={u.id} value={u.id.toString()}>
                        {u.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              );
            }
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
              ).toLocaleString()}{' '}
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
      emptyMessage: 'Ҳеч қандай инструмент топилмади',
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
      newInstrument,
      editingData,
      categoriesAll,
      unit,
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
  } = useInstrumentColumns(config.columns);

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

  // ======================================
  // RENDER
  // ======================================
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
                placeholder="Инструментларни қидириш..."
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
              <Plus className="w-4 h-4" /> Инструмент қўшиш
            </Button>

            {/* Selected counter action */}
            {canCreate && (
              <Button
                className={`flex items-center gap-2 justify-center h-9 ${
                  selectedIds.length > 0
                    ? 'bg-orange-500 hover:bg-orange-600 text-white'
                    : 'bg-gray-200 text-gray-600'
                }`}
                disabled={selectedIds.length === 0}
                onClick={() => {
                  (document.activeElement as HTMLElement | null)?.blur();
                  setRequestSource(
                    selectedBuilding !== 'all' ? selectedBuilding : ''
                  );
                  // Build resourceTypeIds from selected rows
                  const ids = instruments
                    .filter((item: any) =>
                      selectedIds.includes(Number(item.id))
                    )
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
                      const qs = ids
                        .map((id: number) => `resourceTypeIds=${id}`)
                        .join('&');
                      const res = await api.get(
                        `/resources/all/selections?${qs}`
                      );
                      const list = res?.data?.data ?? res?.data ?? [];
                      setRequestItems(Array.isArray(list) ? list : []);
                    } catch (e: any) {
                      setRequestError(
                        e?.response?.data?.message ||
                          e.message ||
                          'Юклашда хатолик'
                      );
                    } finally {
                      setRequestLoading(false);
                      setRequestDate(getTodayDate());
                      setRequestOpen(true);
                    }
                  })();
                }}
              >
                <Package className="w-4 h-4" /> Resurs so'rash (
                {selectedIds.length})
              </Button>
            )}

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
      {loading && instruments.length === 0 ? (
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
                    next.length > 0 && next.length === instruments.length
                  );
                  return next;
                });
              }}
              onSelectAll={(checked) => {
                if (checked) {
                  const allIds = instruments.map((m) => Number(m.id));
                  setSelectedIds(allIds);
                  setSelectAll(true);
                } else {
                  setSelectedIds([]);
                  setSelectAll(false);
                }
              }}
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
              storageKey="instruments-table-columns"
            />
          )}
        </>
      )}

      <AlertDialog
        open={requestOpen}
        onOpenChange={(open) => {
          setRequestOpen(open);
          if (!open) {
            setRequestItems([]);
            setRequestQty({});
            setRequestError(null);
            setRequestNote('');
            setRequestLoading(false);
            setSubmitLoading(false);
          }
        }}
      >
        <AlertDialogContent className="max-w-3xl overflow-y-auto max-h-[80vh]">
          <AlertDialogHeader>
            <AlertDialogTitle>Инструмент сўраш</AlertDialogTitle>
            <AlertDialogDescription>
              Танланган инструментлар учун сўралган миқдорларни киритинг.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2">
            <label className="text-sm font-medium">Манба</label>
            <Select value={requestSource} onValueChange={setRequestSource}>
              <SelectTrigger className="w-60">
                <SelectValue placeholder="Манба танланг" />
              </SelectTrigger>
              <SelectContent>
                {buildings?.map((item: any) => (
                  <SelectItem key={item.id} value={item.id.toString()}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="mt-4 rounded-lg border overflow-hidden">
            <table className="min-w-full table-auto text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">Инструмент</th>
                  <th className="px-4 py-2 text-center">Мавжуд миқдор</th>
                  <th className="px-4 py-2 text-center">Сўралаётган миқдор</th>
                </tr>
              </thead>
              <tbody>
                {requestLoading && (
                  <tr>
                    <td
                      className="px-4 py-6 text-center text-gray-500"
                      colSpan={3}
                    >
                      Юкланмоқда...
                    </td>
                  </tr>
                )}
                {requestError && !requestLoading && (
                  <tr>
                    <td
                      className="px-4 py-6 text-center text-red-600"
                      colSpan={3}
                    >
                      {requestError}
                    </td>
                  </tr>
                )}
                {!requestLoading &&
                  !requestError &&
                  (requestItems.length > 0 ? (
                    requestItems.map((item: any) => {
                      const key = Number(
                        item.id ?? item.resourceTypeId ?? item.resourceId ?? 0
                      );
                      const name =
                        item.materialType ||
                        item.name ||
                        item.resourceTypeName ||
                        '—';
                      const unit = item.unit || item.unitCode || '';
                      const code = item.code || item.resourceCode || '';
                      const available = item.available ?? item.amount ?? 0;
                      return (
                        <tr key={`${key}-${code}`} className="border-t">
                          <td className="px-4 py-3">
                            <div className="font-medium">{name}</div>
                            <div className="text-xs text-gray-500">
                              {unit} • {code}
                            </div>
                          </td>
                          <td className="px-4 py-3 text-center tabular-nums">
                            {available}
                          </td>
                          <td className="px-4 py-3 text-center">
                            <FormattedNumberInput
                              value={requestQty[key] || 0}
                              onChange={(value) => {
                                setRequestQty((prev) => ({
                                  ...prev,
                                  [key]: value,
                                }));
                              }}
                              placeholder="Миқдор"
                              className="h-9 w-32 mx-auto text-right"
                              allowDecimals={true}
                              emptyWhenZero={true}
                            />
                          </td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td
                        className="px-4 py-6 text-center text-gray-500"
                        colSpan={3}
                      >
                        Инструмент танланмаган
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4">
            <label className="text-sm font-medium">Изоҳ</label>
            <textarea
              value={requestNote}
              onChange={(e) => setRequestNote(e.target.value)}
              placeholder="Сўров учун қўшимча маълумот киритинг..."
              className="mt-2 w-full h-20 border rounded-md px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-gray-300"
            />
          </div>

          <div className="mt-2">
            <label className="text-sm font-medium">
              Кутилаётган етказиб бериш санаси
            </label>
            <Input
              type="date"
              value={requestDate}
              onChange={(e) => setRequestDate(e.target.value)}
              className="mt-2 w-60"
            />
          </div>

          <AlertDialogFooter className="mt-4">
            <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
            <Button
              onClick={async () => {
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
                      const resourceTypeId = Number(
                        item.resourceTypeId ?? item.id ?? 0
                      );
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
                    e?.response?.data?.message ||
                      e.message ||
                      'Юборишда хатолик'
                  );
                } finally {
                  setSubmitLoading(false);
                }
              }}
              disabled={
                selectedIds.length === 0 || submitLoading || !requestSource
              }
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white"
            >
              {submitLoading ? 'Юкланмоқда...' : 'Юбориш'}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <InstrumentDeleteDialog
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        instrument={selectedInstrument}
      />

      {/* Image Preview Modal */}
      <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
        <DialogContent className="max-w-4xl">
          <div className="flex justify-center">
            <img
              src={imagePreviewUrl}
              alt="Instrument"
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
              <label
                htmlFor="image-upload-instrument"
                className="cursor-pointer"
              >
                <input
                  id="image-upload-instrument"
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

export default Instruments;
