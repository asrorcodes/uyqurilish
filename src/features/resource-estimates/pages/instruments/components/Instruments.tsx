import {
  useState,
  useMemo,
  useCallback,
  useRef,
  useLayoutEffect,
  useEffect,
} from 'react';
import {
  Trash2,
  X,
  Check,
  Search,
  Star,
  Package,
  Settings2,
} from 'lucide-react';
import { useUnits } from '@/hooks/common/useUnits';
import { DataTable } from '@/components/common/DataTable';
import type {
  ResourceEstimateCreateRequest,
  ResourceEstimateItem,
} from '@/features/resource-estimates/types/resourcestimateTypes';
import { useResourceEstimates } from '@/features/resource-estimates/hooks/useResourcestimate';
import type {
  DataTableAction,
  DataTableColumn,
} from '@/components/common/DataTable/types';
import { ResourceDeleteDialog } from '@/features/resource-estimates/components/Resourcedeletedialog';
import { updateFavorite } from '@/features/resource-estimates/api/resourcesapi';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useBuildingSection } from '@/hooks/common/useBuildingSection';
import { api } from '@/shared/lib/axios';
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
import useResourceImageColumn from '@/features/resource-estimates/hooks/useResourceImageColumn';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { useResourceEstimateInstrumentColumns } from '@/features/resource-estimates/hooks/useResourceEstimateInstrumentColumns';
import { TablePagination } from '@/components/common/TablePagination';
import { SummaryWithTooltip } from '@/features/resource-estimates/components/SummaryWithTooltip';
import { permissions } from '@/shared/common/permissionApi';

const Instruments = () => {
  // Permission state
  const [canCreate, setCanCreate] = useState<boolean>(false);

  // Filter States (localStorage'da saqlanmaydi)
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBuildingId, setFilterBuildingId] = useState<string | null>(null);
  const [filterSectionId, setFilterSectionId] = useState<string | null>(null);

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

  // Hooks
  const { unit } = useUnits();
  const { buildings } = useBuildings();
  const { buildingSection: buildingSections } = useBuildingSection();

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

  // Default building selection - localStorage'dan o'qib, agar mavjud bo'lmasa birinchi binoni tanlash
  useEffect(() => {
    if (buildings.length > 0 && filterBuildingId === null) {
      const savedBuildingId = localStorage.getItem('resource-estimates-selected-building-id');
      if (savedBuildingId) {
        // Saqlangan ID mavjud binolar ichida borligini tekshirish
        const buildingExists = buildings.some(b => String(b.id) === savedBuildingId);
        if (buildingExists) {
          setFilterBuildingId(savedBuildingId);
          return;
        }
      }
      // Agar saqlangan ID yo'q yoki mavjud bo'lmasa, birinchi binoni tanlash
      setFilterBuildingId(String(buildings[0].id));
    }
  }, [buildings, filterBuildingId]);

  // Resources hook - type=INSTRUMENT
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
    type: 'INSTRUMENT',
    search: searchQuery,
    buildingId: filterBuildingId ? Number(filterBuildingId) : undefined,
    sectionId: filterSectionId ? Number(filterSectionId) : undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

  const ALL_BUILDINGS_VALUE = 'all';
  const ALL_SECTIONS_VALUE = 'all';

  const filteredSections = useMemo(() => {
    if (!buildingSections) return [];
    if (!filterBuildingId) return buildingSections;
    return buildingSections.filter(
      (section) => section.buildingId === Number(filterBuildingId)
    );
  }, [buildingSections, filterBuildingId]);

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
        newErrors.name = 'Инструмент номи киритилиши шарт';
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

  // Tahrirlashni bekor қилish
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
        label: 'Инструмент номи',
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
      emptyMessage: 'Ҳеч қандай инструмент топилмади',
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
  } = useResourceEstimateInstrumentColumns(columns);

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
        <div className="px-4 py-4">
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
              value={filterBuildingId ?? ALL_BUILDINGS_VALUE}
              onValueChange={(val) => {
                setPage(0);
                setFilterSectionId(null);
                if (val === ALL_BUILDINGS_VALUE) {
                  setFilterBuildingId(null);
                  localStorage.removeItem('resource-estimates-selected-building-id');
                  return;
                }
                setFilterBuildingId(val);
                localStorage.setItem('resource-estimates-selected-building-id', val);
              }}
            >
              <SelectTrigger className="w-[140px] h-9">
                <SelectValue placeholder="Обект" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_BUILDINGS_VALUE}>Обект</SelectItem>
                {buildings?.map((building: any) => (
                  <SelectItem key={building.id} value={building.id.toString()}>
                    {building.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* Section Filter */}
            <Select
              value={filterSectionId ?? ALL_SECTIONS_VALUE}
              onValueChange={(val) => {
                setPage(0);
                if (val === ALL_SECTIONS_VALUE) {
                  setFilterSectionId(null);
                  return;
                }
                setFilterSectionId(val);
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

            {/* Resurs so'rash button */}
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
                    buildings?.[0]?.id ? String(buildings[0].id) : ''
                  );
                  const ids = resources
                    .filter((item: any) =>
                      selectedIds.includes(Number(item.id))
                    )
                    .map((item: any) => Number(item.resourceTypeId))
                    .filter((id: number) => !!id);

                  // Tanlangan resurslarning amount qiymatlarini olish
                  const selectedResources = resources.filter((item: any) =>
                    selectedIds.includes(Number(item.id))
                  );
                  const initialQty: Record<number, number> = {};
                  selectedResources.forEach((item: any) => {
                    const resourceTypeId = Number(item.resourceTypeId);
                    if (resourceTypeId) {
                      const amount = Number(item.amount) || 0;
                      initialQty[resourceTypeId] = amount;
                    }
                  });

                  if (!ids.length) {
                    setRequestItems([]);
                    setRequestQty(initialQty);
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
                      const qs = ids
                        .map((id: number) => `resourceTypeIds=${id}`)
                        .join('&');
                      const res = await api.get(
                        `/resources/all/selections?${qs}`
                      );
                      const list = res?.data?.data ?? res?.data ?? [];
                      const items = Array.isArray(list) ? list : [];
                      setRequestItems(items);

                      // API dan kelgan ma'lumotlar bilan amount qiymatlarini birlashtirish
                      const mergedQty: Record<number, number> = {
                        ...initialQty,
                      };
                      items.forEach((item: any) => {
                        const key = Number(
                          item.id ?? item.resourceTypeId ?? item.resourceId ?? 0
                        );
                        // Agar initialQty da mavjud bo'lsa, uni saqlash, aks holda 0
                        if (!(key in mergedQty)) {
                          mergedQty[key] = 0;
                        }
                      });
                      setRequestQty(mergedQty);
                    } catch (e: any) {
                      setRequestError(
                        e?.response?.data?.message ||
                          e.message ||
                          'Юклашда хатолик'
                      );
                      setRequestQty(initialQty);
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

            {/* Summary */}
            <SummaryWithTooltip
              totalAmount={totalAmount}
              usedTotal={usedTotal}
              moneyType={moneyType}
              label="Инструментлар жами сумма:"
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

      {/* Tanlanganlar hisoblagichi */}
      {selectedIds.length > 0 && (
        <div className="flex-shrink-0 bg-purple-50 border border-purple-200 px-3 py-2 rounded-md text-sm text-purple-700 mx-4 mt-3">
          Танланган: {selectedIds.length} та
        </div>
      )}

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
              storageKey="resource-estimates-instruments-table-widths"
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
              storageKey="resource-estimates-instruments-table-columns"
            />
          )}
        </>
      )}

      <ImageModals />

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
                      : resources.filter((item: any) =>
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
      <ResourceDeleteDialog
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        resource={selectedResource}
        title="Инструмент"
      />
    </div>
  );
};

export default Instruments;
