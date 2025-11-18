import {
  useState,
  useMemo,
  useCallback,
  useRef,
  useLayoutEffect,
  useEffect,
} from 'react';
import { Trash2, X, Check, Search, Star, Settings2 } from 'lucide-react';
import { useUnits } from '@/hooks/common/useUnits';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useBuildingSection } from '@/hooks/common/useBuildingSection';
import type {
  ResourceEstimateCreateRequest,
  ResourceEstimateItem,
} from '@/features/resource-estimates/types/resourcestimateTypes';
import { useResourceEstimates } from '@/features/resource-estimates/hooks/useResourcestimate';
import { ResourceDeleteDialog } from '@/features/resource-estimates/components/Resourcedeletedialog';
import { updateFavorite } from '@/features/resource-estimates/api/resourcesapi';
import useResourceImageColumn from '@/features/resource-estimates/hooks/useResourceImageColumn';
import { DataTable } from '@/components/common/DataTable';
import type {
  DataTableColumn,
  DataTableAction,
} from '@/components/common/DataTable/types';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { useAllColumns } from '@/features/resource-estimates/hooks/useAllColumns';
import { TablePagination } from '@/components/common/TablePagination';
import { SummaryWithTooltip } from '@/features/resource-estimates/components/SummaryWithTooltip';

const All = () => {
  // Filter States (localStorage'da saqlanmaydi)
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [buildingId, setBuildingId] = useState<string | null>(null);
  const [sectionId, setSectionId] = useState<string | null>(null);

  // Sort States
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: 'asc' | 'desc' }>
  >([]);

  // Column visibility dialog
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  // Inline editing states
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] =
    useState<ResourceEstimateCreateRequest | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedResource, setSelectedResource] =
    useState<ResourceEstimateItem | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);

  // Hooks
  const { unit } = useUnits();
  const { buildings } = useBuildings();
  const { buildingSection: buildingSections } = useBuildingSection();

  // Default building selection - localStorage'dan o'qib, agar mavjud bo'lmasa birinchi binoni tanlash
  useEffect(() => {
    if (buildings.length > 0 && buildingId === null) {
      const savedBuildingId = localStorage.getItem(
        'resource-estimates-selected-building-id'
      );
      if (savedBuildingId) {
        // Saqlangan ID mavjud binolar ichida borligini tekshirish
        const buildingExists = buildings.some(
          (b) => String(b.id) === savedBuildingId
        );
        if (buildingExists) {
          setBuildingId(savedBuildingId);
          return;
        }
      }
      // Agar saqlangan ID yo'q yoki mavjud bo'lmasa, birinchi binoni tanlash
      setBuildingId(String(buildings[0].id));
    }
  }, [buildings, buildingId]);

  // Resources hook - type berilmaydi, hammasi keladi
  const {
    resources,
    loading,
    totalAmount,
    usedTotal,
    moneyType,
    updateResource,
    deleteResource,
    metadata,
    refetch,
  } = useResourceEstimates({
    page,
    size,
    search: searchQuery,
    buildingId: buildingId ? Number(buildingId) : undefined,
    sectionId: sectionId ? Number(sectionId) : undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
    // type yo'q - barcha resurslar
  });

  const ALL_BUILDINGS_VALUE = 'all';
  const ALL_SECTIONS_VALUE = 'all';

  const filteredSections = useMemo(() => {
    if (!buildingSections) return [];
    if (!buildingId) return buildingSections;
    return buildingSections.filter(
      (section) => section.buildingId === Number(buildingId)
    );
  }, [buildingSections, buildingId]);

  const { renderCell: renderImageCell, ImageModals } =
    useResourceImageColumn<ResourceEstimateItem>({
      onUploaded: refetch,
    });

  // ======================================
  // CRUD HANDLERS (columns dan oldin yaratilishi kerak)
  // ======================================

  // Favorite toggle handler
  const handleFavoriteToggle = useCallback(
    async (resource: ResourceEstimateItem) => {
      try {
        await updateFavorite(
          'RequiredResourceEntity',
          resource.resourceTypeId,
          !resource.favorite
        );
        await refetch();
      } catch (error) {
        console.error('Error toggling favorite:', error);
      }
    },
    [refetch]
  );

  // Validatsiya
  const validate = useCallback(
    (data: ResourceEstimateCreateRequest): boolean => {
      const newErrors: Record<string, string> = {};

      if (!data.name.trim()) {
        newErrors.name = 'Ном киритилиши шарт';
      }
      if (!data.code.trim()) {
        newErrors.code = 'Код киритилиши шарт';
      }
      if (!data.unit_id || data.unit_id === 0) {
        newErrors.unit_id = 'Бирлик танланиши шарт';
      }

      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    },
    []
  );

  // Tahrirlashni boshlash
  const handleStartEdit = useCallback((resource: ResourceEstimateItem) => {
    setEditingId(resource.resourceTypeId);
    setEditingData({
      name: resource.name,
      code: resource.code,
      category_id: 0,
      unit_id: resource.unitId,
    });
    setErrors({});
  }, []);

  // Tahrirlashni saqlash
  const handleSaveEdit = useCallback(
    async (id: number) => {
      if (!editingData) return;

      const isValid = validate(editingData);
      if (!isValid) return;

      const result = await updateResource(id, editingData);

      if (result.success) {
        setEditingId(null);
        setEditingData(null);
        setErrors({});
      } else {
        setErrors({ submit: result.error || 'Хатолик юз берди' });
      }
    },
    [editingData, validate, updateResource]
  );

  // Tahrirlashni bekor qilish
  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setEditingData(null);
    setErrors({});
  }, []);

  // O'chirish
  const handleDeleteClick = useCallback((resource: ResourceEstimateItem) => {
    setSelectedResource(resource);
    setIsDeleteDialogOpen(true);
  }, []);

  // Handle sort change
  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: 'asc' | 'desc' }>) => {
      setSorts(newSorts);
      setPage(0);
    },
    []
  );

  // ======================================
  // TABLE CONFIGURATION
  // ======================================

  const columns: DataTableColumn<ResourceEstimateItem>[] = useMemo(
    () => [
      {
        id: 'favorite',
        label: '',
        accessor: 'favorite' as keyof ResourceEstimateItem,
        width: 3,
        sortable: true,
        render: (_value, row) => (
          <div className="flex items-center justify-center">
            <Star
              className={`w-4 h-4 cursor-pointer ${
                row.favorite
                  ? 'text-yellow-500 fill-yellow-500'
                  : 'text-gray-400'
              }`}
              onClick={(e) => {
                e.stopPropagation();
                handleFavoriteToggle(row);
              }}
            />
          </div>
        ),
      },
      {
        id: 'image',
        label: 'Расм',
        accessor: 'url',
        width: 6,
        render: (value, row) => renderImageCell(value, row),
      },
      {
        id: 'code',
        label: 'Код',
        accessor: 'code',
        width: 5,
        sortable: true,
        render: (value, row) => {
          const isEditing = editingId === row.resourceTypeId;
          return isEditing ? (
            <Input
              value={editingData?.code || ''}
              onChange={(e) =>
                setEditingData({
                  ...editingData!,
                  code: e.target.value,
                })
              }
              className={`h-8 ${errors.code ? 'border-red-500' : ''}`}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <div className="px-2 py-1" title={value}>
              {value}
            </div>
          );
        },
      },
      {
        id: 'name',
        label: 'Номи',
        accessor: 'name',
        width: 30,
        sortable: true,
        render: (value, row) => {
          const isEditing = editingId === row.resourceTypeId;
          return isEditing ? (
            <Input
              value={editingData?.name || ''}
              onChange={(e) =>
                setEditingData({
                  ...editingData!,
                  name: e.target.value,
                })
              }
              className={`h-8 ${errors.name ? 'border-red-500' : ''}`}
              onClick={(e) => e.stopPropagation()}
            />
          ) : (
            <div className="px-2 py-1" title={value}>
              {value.slice(0, 30)}
              {value.length > 30 ? '...' : ''}
            </div>
          );
        },
      },
      {
        id: 'unit',
        label: 'Бирлик',
        accessor: 'unit',
        width: 10,
        sortable: false,
        render: (value, row) => {
          const isEditing = editingId === row.resourceTypeId;
          return isEditing ? (
            <Select
              value={editingData?.unit_id.toString() || '0'}
              onValueChange={(val) =>
                setEditingData({
                  ...editingData!,
                  unit_id: Number(val),
                })
              }
            >
              <SelectTrigger
                className={`h-8 ${errors.unit_id ? 'border-red-500' : ''}`}
                onClick={(e) => e.stopPropagation()}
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
          ) : (
            <div className="px-2 py-1">{value}</div>
          );
        },
      },
      {
        id: 'amount',
        label: 'Миқдор',
        accessor: 'amount',
        width: 10,
        sortable: true,
        render: (value) => (
          <div className="px-2 py-1">{value?.toLocaleString() || 0}</div>
        ),
      },
      {
        id: 'price',
        label: 'Нарх',
        accessor: 'price',
        width: 15,
        sortable: true,
        render: (value) => (
          <div className="px-2 py-1">{value?.toLocaleString() || 0}</div>
        ),
      },
      {
        id: 'total',
        label: 'Жами',
        accessor: 'amount',
        width: 15,
        sortable: false,
        render: (_, row) => {
          const total = (row.amount || 0) * (row.price || 0);
          return (
            <div className="px-2 py-1 font-semibold">
              {total.toLocaleString()}
            </div>
          );
        },
      },
      {
        id: 'usedAmount',
        label: 'Ишлатилган миқдор',
        accessor: 'usedAmount' as keyof ResourceEstimateItem,
        width: 12,
        sortable: true,
        render: (_value, row) => {
          const usedAmount = row.usedAmount || 0;
          return <div className="px-2 py-1">{usedAmount.toLocaleString()}</div>;
        },
      },
      {
        id: 'amountDifference',
        label: 'Миқдор фарқи',
        accessor: 'amount' as keyof ResourceEstimateItem,
        width: 10,
        sortable: false,
        render: (_value, row) => {
          const amount = row.amount || 0;
          const usedAmount = row.usedAmount || 0;
          const difference = amount - usedAmount;
          return (
            <div className="px-2 py-1 font-semibold">
              {difference.toLocaleString()}
            </div>
          );
        },
      },
      {
        id: 'totalUsedPrice',
        label: 'Ишлатилган сумма',
        accessor: 'totalUsedPrice' as keyof ResourceEstimateItem,
        width: 15,
        sortable: true,
        render: (_value, row) => {
          const totalUsedPrice = row.totalUsedPrice || 0;
          return (
            <div className="px-2 py-1">{totalUsedPrice.toLocaleString()}</div>
          );
        },
      },
      {
        id: 'priceDifference',
        label: 'Сумма фарқи',
        accessor: 'amount' as keyof ResourceEstimateItem,
        width: 15,
        sortable: false,
        render: (_value, row) => {
          const total = (row.amount || 0) * (row.price || 0);
          const totalUsedPrice = row.totalUsedPrice || 0;
          const priceDifference = total - totalUsedPrice;
          return (
            <div className="px-2 py-1 font-semibold">
              {priceDifference.toLocaleString()}
            </div>
          );
        },
      },
    ],
    [
      editingId,
      editingData,
      errors,
      unit,
      renderImageCell,
      handleFavoriteToggle,
    ]
  );

  const actions: DataTableAction<ResourceEstimateItem>[] = useMemo(
    () => [
      {
        label: 'Сақлаш',
        icon: <Check className="w-4 h-4 text-green-600" />,
        onClick: (row) => handleSaveEdit(row.resourceTypeId),
        variant: 'ghost',
        show: (row) => editingId === row.resourceTypeId,
      },
      {
        label: 'Бекор қилиш',
        icon: <X className="w-4 h-4 text-red-600" />,
        onClick: () => handleCancelEdit(),
        variant: 'ghost',
        show: (row) => editingId === row.resourceTypeId,
      },
      {
        label: 'Ўчириш',
        icon: <Trash2 className="w-4 h-4 text-red-600" />,
        onClick: (row) => handleDeleteClick(row),
        variant: 'destructive',
        show: (row) => editingId !== row.resourceTypeId,
      },
    ],
    [editingId, handleSaveEdit, handleCancelEdit, handleDeleteClick]
  );

  const config = useMemo(
    () => ({
      columns,
      actions,
      enablePagination: false,
      enableSelection: true,
      emptyMessage: 'Ҳеч қандай ресурс топилмади',
      onSortChange: handleSortChange,
      onRowClick: (row: ResourceEstimateItem) => {
        if (editingId !== row.resourceTypeId && editingId === null) {
          handleStartEdit(row);
        }
      },
    }),
    [columns, actions, editingId, handleSortChange, handleStartEdit]
  );

  // Column visibility and ordering
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useAllColumns(columns);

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

  const handleDeleteConfirm = async () => {
    if (!selectedResource) return { success: false };
    return await deleteResource(selectedResource.resourceTypeId);
  };

  const handleCloseDeleteDialog = () => {
    setIsDeleteDialogOpen(false);
    setSelectedResource(null);
  };

  return (
    <div className="w-full flex flex-col">
      {/* Filters */}
      <div
        ref={filtersRef}
        className="flex-shrink-0 bg-white border-b shadow-sm"
      >
        <div className="px-4 pb-1">
          {/* Filters Row */}
          <div className="flex items-center gap-2">
            {/* Search Input */}
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
                size={18}
              />
              <Input
                type="text"
                placeholder="Қидирув..."
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setPage(0);
                }}
                className="pl-10 h-9"
              />
            </div>

            {/* Building Filter */}
            <Select
              value={buildingId ?? ALL_BUILDINGS_VALUE}
              onValueChange={(val) => {
                setPage(0);
                setSectionId(null);
                if (val === ALL_BUILDINGS_VALUE) {
                  setBuildingId(null);
                  localStorage.removeItem(
                    'resource-estimates-selected-building-id'
                  );
                  return;
                }
                setBuildingId(val);
                localStorage.setItem(
                  'resource-estimates-selected-building-id',
                  val
                );
              }}
            >
              <SelectTrigger className="w-[140px] h-9">
                <SelectValue placeholder="Обект" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_BUILDINGS_VALUE}>Обект</SelectItem>
                {buildings?.map((building) => (
                  <SelectItem key={building.id} value={building.id.toString()}>
                    {building.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Section Filter */}
            <Select
              value={sectionId ?? ALL_SECTIONS_VALUE}
              onValueChange={(val) => {
                setPage(0);
                if (val === ALL_SECTIONS_VALUE) {
                  setSectionId(null);
                  return;
                }
                setSectionId(val);
              }}
              disabled={!filteredSections.length}
            >
              <SelectTrigger className="w-[140px] h-9">
                <SelectValue placeholder="Бўлим" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_SECTIONS_VALUE}>Бўлим</SelectItem>
                {filteredSections.map((section) => (
                  <SelectItem key={section.id} value={section.id.toString()}>
                    {section.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Summary */}
            <SummaryWithTooltip
              totalAmount={totalAmount}
              usedTotal={usedTotal}
              moneyType={moneyType}
            />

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

      {/* Error messages */}
      {(errors.submit || errors.name || errors.code || errors.unit_id) && (
        <div className="flex-shrink-0 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {errors.submit && <div>{errors.submit}</div>}
          {errors.name && <div>• {errors.name}</div>}
          {errors.code && <div>• {errors.code}</div>}
          {errors.unit_id && <div>• {errors.unit_id}</div>}
        </div>
      )}

      {/* Loading */}
      {loading && resources.length === 0 ? (
        <div className="flex-shrink-0 w-full h-96 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Юкланмоқда...</p>
          </div>
        </div>
      ) : (
        <>
          {/* DataTable with Inline Editing */}
          <div
            className="overflow-y-auto overflow-x-hidden flex-shrink-0"
            style={{ height: tableHeight }}
          >
            <DataTable
              data={resources}
              config={config}
              selectedRows={selectedIds}
              onSelectRow={(id) => {
                setSelectedIds((prev) => {
                  const exists = prev.includes(Number(id));
                  const next = exists
                    ? prev.filter((x) => x !== Number(id))
                    : [...prev, Number(id)];
                  setSelectAll(
                    next.length > 0 && next.length === resources.length
                  );
                  return next;
                });
              }}
              onSelectAll={(checked) => {
                if (checked) {
                  const allIds = resources.map((r) => Number(r.id));
                  setSelectedIds(allIds);
                  setSelectAll(true);
                } else {
                  setSelectedIds([]);
                  setSelectAll(false);
                }
              }}
              selectAll={selectAll}
              modifiedRows={editingId !== null ? [editingId] : []}
              storageKey="all-resources-table-widths"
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
              columns={columns}
              visibleColumns={visibleColumns}
              columnOrder={columnOrder}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              storageKey="all-resources-table-columns"
            />
          )}
        </>
      )}

      {/* Delete Confirmation Dialog */}
      <ResourceDeleteDialog
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        resource={selectedResource}
        title="Ресурс"
      />
      <ImageModals />
    </div>
  );
};

export default All;
