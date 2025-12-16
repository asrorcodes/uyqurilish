import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { Package } from 'lucide-react';
import { useUnits } from '@/hooks/common/useUnits';
import type { ResourceEstimateItem } from '@/features/resource-estimates/types/resourcestimateTypes';
import { useResourceEstimates } from '@/features/resource-estimates/hooks/useResourcestimate';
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
import { permissions } from '@/shared/common/permissionApi';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
const Materials = () => {
  // Permission state
  const [canCreate, setCanCreate] = useState<boolean>(false);

  // Filter States (localStorage'da saqlanmaydi)
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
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

  // Default building selection - faqat localStorage'dan o'qish
  useResourceEstimateBuildingSelection(
    buildings,
    filterBuildingId,
    setFilterBuildingId,
    storageKey
  );

  // Resources hook - type=MATERIAL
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
    type: 'MATERIAL',
    search: debouncedSearchQuery, // Use debounced search instead
    buildingId: filterBuildingId ? Number(filterBuildingId) : undefined,
    sectionId: filterSectionId ? Number(filterSectionId) : undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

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
      onUploaded: refetch,
    });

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
                ? Number(usedAmount)
                    .toLocaleString('en-En', {
                      minimumFractionDigits: 3,
                      maximumFractionDigits: 3,
                    })
                    .replace(/,/g, '.')
                : '0.000'}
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
                ? Number(difference)
                    .toLocaleString('en-En', {
                      minimumFractionDigits: 3,
                      maximumFractionDigits: 3,
                    })
                    .replace(/,/g, '.')
                : '0.000'}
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
                ? Number(totalUsedPrice)
                    .toLocaleString('en-En', {
                      minimumFractionDigits: 3,
                      maximumFractionDigits: 3,
                    })
                    .replace(/,/g, '.')
                : '0.000'}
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
                ? Number(priceDifference)
                    .toLocaleString('en-En', {
                      minimumFractionDigits: 3,
                      maximumFractionDigits: 3,
                    })
                    .replace(/,/g, '.')
                : '0.000'}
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

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 40,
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
        <Package className="w-4 h-4" /> Resurs so'rash ({selectedIds.length})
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
          total={metadata?.total || 0}
          onPageChange={setPage}
          onSizeChange={setSize}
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
