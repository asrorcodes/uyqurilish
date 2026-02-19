import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { Package, Loader2 } from 'lucide-react';
import { useUnits } from '@/hooks/common/useUnits';
import type {
  ResourceEstimateItem,
  ResourceEstimateCreateRequest,
} from '@/features/resource-estimates/types/resourcestimateTypes';
import {
  resourceEstimatesGet,
  resourceEstimateUpdate,
  resourceEstimateDelete,
} from '@/features/resource-estimates/api/resourcesapi';
import { ResourceDeleteDialog } from '@/features/resource-estimates/components/Resourcedeletedialog';
import { DataTable } from '@/components/common/DataTable';
import { Button } from '@/components/ui/button';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useBuildingSection } from '@/hooks/common/useBuildingSection';
import useResourceImageColumn from '@/features/resource-estimates/hooks/useResourceImageColumn';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { useResourceEstimateMaterialColumns } from '@/features/resource-estimates/hooks/useResourceEstimateMaterialColumns';
import { ResourceEstimateFilterBar } from '@/features/resource-estimates/components/ResourceEstimateFilterBar';
import { ResourceEstimateRequestDialog } from '@/features/resource-estimates/components/ResourceEstimateRequestDialog';
import { useResourceEstimateHandlers } from '@/features/resource-estimates/hooks/useResourceEstimateHandlers';
import { useResourceEstimateTableConfig } from '@/features/resource-estimates/hooks/useResourceEstimateTableConfig';
import { useResourceEstimateTableHandlers } from '@/features/resource-estimates/hooks/useResourceEstimateTableHandlers';
import { useResourceEstimateBuildingSelection } from '@/features/resource-estimates/hooks/useResourceEstimateBuildingSelection';
import { getPermissionsFromStorage } from '@/shared/common/permissionApi';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
const Materials = () => {
  // Permission state
  const [canCreate, setCanCreate] = useState<boolean>(false);

  // Filter & pagination States (localStorage'da saqlanmaydi)
  const [page, setPage] = useState(0);
  const [size] = useState(20); // Lazy loader uchun 20 ta
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState('');
  const [filterBuildingId, setFilterBuildingId] = useState<string | null>(null);
  const [filterSectionId, setFilterSectionId] = useState<string | null>(null);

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

  const [requestOpen, setRequestOpen] = useState(false);

  // Hooks
  const { unit } = useUnits();
  const { buildings } = useBuildings();
  const storageKey = 'resource-estimates-materials-selected-building-id';
  const { buildingSection: buildingSections } = useBuildingSection(
    filterBuildingId ? Number(filterBuildingId) : null
  );

  // Load permissions for resourcerequest
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const res = getPermissionsFromStorage();
        const list = res?.data || [];
        const item = list.find((p: any) => p?.name === 'resourcerequest');
        setCanCreate(Boolean(item?.permission?.isCreate));
      } catch (e) {
        setCanCreate(false);
      }
    };
    loadPermissions();
  }, []);

  // Default building selection - faqat localStorage'dan o'qish
  useResourceEstimateBuildingSelection(
    buildings,
    filterBuildingId,
    setFilterBuildingId,
    storageKey
  );

  // Lazy loading / aggregated resources
  const [resources, setResources] = useState<ResourceEstimateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [totalAmount, setTotalAmount] = useState(0);
  const [usedTotal, setUsedTotal] = useState(0);
  const [moneyType, setMoneyType] = useState('UZS');
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const observerTarget = useRef<HTMLDivElement | null>(null);

  const filteredSections = useMemo(() => {
    if (!buildingSections) return [];
    // useBuildingSection hook'i endi buildingId bo'lsa faqat shu obyektga tegishli bo'limlarni qaytaradi
    return buildingSections.map((section) => ({
      id: section.id,
      name: section.name,
      buildingId: section.buildingId ?? 0,
    }));
  }, [buildingSections]);

  const { renderCell: renderImageCell, ImageModals } =
    useResourceImageColumn<ResourceEstimateItem>({
      onUploaded: () => {
        // Rasm yuklanganda ma'lumotlarni yangilash
        setPage(0);
      },
    });

  // Refetch helper – birinchi sahifadan qayta yuklash
  const refetch = useCallback(async () => {
    setPage(0);
  }, []);

  // CRUD wrapperlar – API chaqiruvlari va keyin refetch()
  const updateResource = useCallback(
    async (id: number, data: ResourceEstimateCreateRequest) => {
      try {
        const originalRow = resources.find(
          (r) => r.resourceTypeId === id,
        );
        if (!originalRow) {
          return { success: false, error: 'Resurs topilmadi' };
        }

        const updateRequest = {
          name: data.name,
          code: data.code,
          category: originalRow.category || '',
          unit: originalRow.unit,
          type: 'MATERIAL' as const,
        };

        await resourceEstimateUpdate(id, updateRequest);
        await refetch();
        return { success: true };
      } catch (err: any) {
        console.error('Update Error:', err);
        return { success: false, error: err.message };
      }
    },
    [resources, refetch],
  );

  const deleteResource = useCallback(
    async (id: number) => {
      try {
        await resourceEstimateDelete(id);
        await refetch();
        return { success: true };
      } catch (err: any) {
        console.error('Delete Error:', err);
        return { success: false, error: err.message };
      }
    },
    [refetch],
  );

  // CRUD Handlers
  const {
    editingId,
    editingData,
    setEditingData,
    errors,
    isDeleteDialogOpen,
    selectedResource,
    handleFavoriteToggle,
    handleStartEdit,
    handleSaveEdit,
    handleCancelEdit,
    handleDeleteClick,
    handleDeleteConfirm,
    handleCloseDeleteDialog,
  } = useResourceEstimateHandlers({
    updateResource,
    deleteResource,
    refetch,
    validateName: 'Материал номи киритилиши шарт',
    validateCode: 'Код киритилиши шарт',
  });

  // Table Handlers
  const {
    selectedIds,
    selectAll,
    handleSelectRow,
    handleSelectAll,
    clearSelection,
  } = useResourceEstimateTableHandlers(resources);

  // Handle sort change
  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: 'asc' | 'desc' }>) => {
      setSorts(newSorts);
      setPage(0);
    },
    []
  );

  // Table Configuration
  const { config, columns } = useResourceEstimateTableConfig({
    editingId,
    editingData,
    setEditingData,
    errors,
    unit,
    renderImageCell,
    handleFavoriteToggle,
    handleSaveEdit,
    handleCancelEdit,
    handleDeleteClick,
    handleSortChange,
    handleStartEdit,
    emptyMessage: 'Ҳеч қандай материал топилмади',
  });

  // Add additional columns for Materials component
  const allColumns = useMemo(() => {
    return [
      ...columns,
      {
        id: 'usedAmount',
        label: 'Ишлатилган миқдор',
        accessor: 'usedAmount' as keyof ResourceEstimateItem,
        width: 12,
        sortable: true,
        render: (_value: any, row: ResourceEstimateItem) => {
          const usedAmount = row.usedAmount || 0;
          return (
            <div className="px-2 py-1">
              {usedAmount
                ? Number(usedAmount).toLocaleString('en-US', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 3,
                  })
                : '0'}
            </div>
          );
        },
      },
      {
        id: 'amountDifference',
        label: 'Миқдор фарқи',
        accessor: 'amount' as keyof ResourceEstimateItem,
        width: 10,
        sortable: false,
        render: (_value: any, row: ResourceEstimateItem) => {
          const amount = row.amount || 0;
          const usedAmount = row.usedAmount || 0;
          const difference = amount - usedAmount;
          return (
            <div className="px-2 py-1 font-semibold">
              {difference
                ? Number(difference).toLocaleString('en-US', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 3,
                  })
                : '0'}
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
        render: (_value: any, row: ResourceEstimateItem) => {
          const totalUsedPrice = row.totalUsedPrice || 0;
          return (
            <div className="px-2 py-1">
              {totalUsedPrice
                ? Number(totalUsedPrice).toLocaleString('en-US', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 3,
                  })
                : '0'}
            </div>
          );
        },
      },
      {
        id: 'priceDifference',
        label: 'Сумма фарқи',
        accessor: 'amount' as keyof ResourceEstimateItem,
        width: 15,
        sortable: false,
        render: (_value: any, row: ResourceEstimateItem) => {
          const total = (row.amount || 0) * (row.price || 0);
          const totalUsedPrice = row.totalUsedPrice || 0;
          const priceDifference = total - totalUsedPrice;
          return (
            <div className="px-2 py-1 font-semibold">
              {priceDifference
                ? Number(priceDifference).toLocaleString('en-US', {
                    minimumFractionDigits: 0,
                    maximumFractionDigits: 3,
                  })
                : '0'}
            </div>
          );
        },
      },
    ];
  }, [columns]);

  const allConfig = useMemo(
    () => ({
      ...config,
      columns: allColumns,
    }),
    [config, allColumns]
  );

  // Column visibility and ordering
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useResourceEstimateMaterialColumns(allColumns);

  // Lazy loading bo'yicha ma'lumotlarni sahifalar bo'yicha olish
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
        const res = await resourceEstimatesGet({
          page,
          size,
          type: 'MATERIAL',
          search: debouncedSearchQuery || undefined,
          buildingId: filterBuildingId ? Number(filterBuildingId) : undefined,
          sectionId: filterSectionId ? Number(filterSectionId) : undefined,
          sorts: sorts.length > 0 ? sorts : undefined,
        });

        if (cancelled) return;

        const items = res?.data?.items || [];
        const total = res?.metadata?.total || 0;

        const dataWithId = items.map((item: any, index: number) => ({
          ...item,
          id: item.resourceTypeId || item.id || index,
        }));

        setTotalAmount(res.data?.total || 0);
        setUsedTotal(res.data?.usedTotal || 0);
        setMoneyType(res.data?.moneyType || 'UZS');

        if (page === 0) {
          setResources(dataWithId);
          setHasMore(dataWithId.length < total);
          setLoading(false);
        } else {
          setResources((prev) => {
            const merged = [...prev, ...dataWithId];
            setHasMore(merged.length < total);
            return merged;
          });
          setLoadingMore(false);
        }
      } catch (err: any) {
        if (cancelled) return;
        console.error(
          '[ResourceEstimates/Materials] Error fetching resources:',
          err,
        );

        if (page === 0) {
          setResources([]);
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
  }, [
    page,
    size,
    debouncedSearchQuery,
    filterBuildingId,
    filterSectionId,
    sorts,
  ]);

  // Infinite scroll uchun kuzatuvchi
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
      { threshold: 0.1 },
    );

    const currentTarget = observerTarget.current;
    observer.observe(currentTarget);

    return () => {
      if (currentTarget) {
        observer.unobserve(currentTarget);
      }
    };
  }, [hasMore, loading, loadingMore, resources.length]);

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    }
  );

  const handleRequestSuccess = useCallback(() => {
    clearSelection();
    refetch();
  }, [clearSelection, refetch]);

  // Request button
  const requestButton = useMemo(() => {
    if (!canCreate) return null;
    return (
      <Button
        className={`flex items-center gap-2 justify-center h-9 ${
          selectedIds.length > 0
            ? 'bg-orange-500 hover:bg-orange-600 text-white'
            : 'bg-gray-200 text-gray-600'
        }`}
        disabled={selectedIds.length === 0}
        onClick={() => {
          (document.activeElement as HTMLElement | null)?.blur();
          setRequestOpen(true);
        }}
      >
        <Package className="w-4 h-4" /> Resurs so'rash  ({selectedIds.length})
      </Button>
    );
  }, [canCreate, selectedIds.length]);

  return (
    <div className="w-full flex flex-col">
      {/* Filters */}
      <div ref={filtersRef} className="sticky top-0 z-10 bg-white">
        <ResourceEstimateFilterBar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          buildingId={filterBuildingId}
          onBuildingChange={setFilterBuildingId}
          sectionId={filterSectionId}
          onSectionChange={setFilterSectionId}
          buildings={buildings}
          filteredSections={filteredSections}
          totalAmount={totalAmount}
          usedTotal={usedTotal}
          moneyType={moneyType}
          summaryLabel="Жами:"
          onSettingsClick={() => setColumnVisibilityDialogOpen(true)}
          page={page}
          size={size}
          total={0}
          onPageChange={setPage}
          onSizeChange={() => {}}
          requestButton={requestButton}
          storageKey={storageKey}
        />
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
            className="overflow-y-auto overflow-x-auto flex-shrink-0"
            style={{ height: tableHeight }}
          >
            <DataTable
              data={resources}
              config={allConfig}
              selectedRows={selectedIds}
              onSelectRow={handleSelectRow}
              onSelectAll={handleSelectAll}
              selectAll={selectAll}
              modifiedRows={editingId !== null ? [editingId] : []}
              storageKey="resource-estimates-materials-table-widths"
              visibleColumns={
                visibleColumns.length > 0 ? visibleColumns : undefined
              }
              columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              currentSorts={sorts}
              rowClassName={(row: ResourceEstimateItem) => {
                // "Миқдор фарқи" 0 dan kichik bo'lsa, qatorni qizil rangga bo'yash
                const amount = row.amount || 0;
                const usedAmount = row.usedAmount || 0;
                const difference = amount - usedAmount;
                return difference < 0 ? 'bg-red-50 hover:bg-red-100' : '';
              }}
            />

            {hasMore && !loading && resources.length > 0 && (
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

          {/* Column Visibility Dialog */}
          {visibleColumns.length > 0 && columnOrder.length > 0 && (
            <ColumnVisibilityDialog
              open={columnVisibilityDialogOpen}
              onOpenChange={setColumnVisibilityDialogOpen}
              columns={allColumns}
              visibleColumns={visibleColumns}
              columnOrder={columnOrder}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              storageKey="resource-estimates-materials-table-columns"
            />
          )}
        </>
      )}

      <ImageModals />

      {/* Request Dialog */}
      <ResourceEstimateRequestDialog
        open={requestOpen}
        onOpenChange={setRequestOpen}
        selectedIds={selectedIds}
        resources={resources}
        buildings={buildings}
        title="Материал сўраш"
        onSuccess={handleRequestSuccess}
      />

      {/* Delete Confirmation Dialog */}
      <ResourceDeleteDialog
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        resource={selectedResource}
        title="Материал"
      />
    </div>
  );
};

export default Materials;
