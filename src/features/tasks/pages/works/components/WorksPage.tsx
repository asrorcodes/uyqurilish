import {
  useState,
  useMemo,
  useCallback,
  useRef,
  useLayoutEffect,
  useEffect,
} from 'react';
import { useWorks } from '../hooks/useWorks';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useUnits } from '@/hooks/common/useUnits';
import { useCategories } from '@/hooks/common/useCategories';
import { useAppToast } from '@/components/common/Toast';
import { useAuthStore } from '@/features/auth/store/useAuthStore';
import { DataTable } from '@/components/common/DataTable';
import type { WorkItem } from '../types/works';
import { createMoneyRequest } from '../api/moneyRequestApi';
import { uploadWorkImage, attachResourcesToWork } from '../api/worksApi';
import WorkOrderResourcePooling from './WorkOrderResourcePooling';
import type { WorkOrderResourceItem } from '../types/works';
import { api } from '@/shared/lib/axios';
import { validateWorkItem } from '../utils/workValidation';
import { WorksFilters } from './WorksFilters';
import { ErrorDisplay } from './ErrorDisplay';
import { MoneyRequestDialog } from './MoneyRequestDialog';
import { WorkReportDialog } from './WorkReportDialog';
import { useWorkColumns } from '../config/worksTableConfig';
import { useWorkActions } from '../config/worksTableConfig';
import { useWorkColumns as useWorkColumnVisibility } from '../hooks/useWorkColumns';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { permissions } from '@/shared/common/permissionApi';

const WorksPage = () => {
  const toast = useAppToast();
  const { user } = useAuthStore();

  // Check if user is chief
  const isChief = useMemo(() => {
    const normalizedRoles = (user?.roles ?? []).map((role) =>
      typeof role === 'string' ? role.toUpperCase() : String(role ?? '')
    );
    return normalizedRoles.includes('CHIEF');
  }, [user?.roles]);

  // Check if user is admin
  const isAdmin = useMemo(() => {
    const normalizedRoles = (user?.roles ?? []).map((role) =>
      typeof role === 'string' ? role.toUpperCase() : String(role ?? '')
    );
    return normalizedRoles.includes('ADMIN');
  }, [user?.roles]);

  // Permission states
  const [isRequestMoney, setIsRequestMoney] = useState<boolean>(false);
  const [isUpdateChildStatus, setIsUpdateChildStatus] = useState<boolean>(false);
  const [isUpdate, setIsUpdate] = useState<boolean>(false);
  const [isDelete, setIsDelete] = useState<boolean>(false);
  // Pagination States
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);

  // Filter States (localStorage'da saqlanmaydi)
  const [search, setSearch] = useState('');
  const [selectedBoss, setSelectedBoss] = useState<string>('');
  const [selectedBuilding, setSelectedBuilding] = useState<string>('');
  const [selectedCategory, setSelectedCategory] = useState<string>('');
  const [selectedStatus, setSelectedStatus] = useState<string>('');

  // Sort States
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: 'asc' | 'desc' }>
  >([]);

  const [moneyDialogOpen, setMoneyDialogOpen] = useState(false);
  const [moneyRequestWork, setMoneyRequestWork] = useState<WorkItem | null>(
    null
  );

  const [resourceDialogOpen, setResourceDialogOpen] = useState(false);
  const [resourceDialogKey, setResourceDialogKey] = useState(0);
  const [selectedWorkForResource, setSelectedWorkForResource] =
    useState<WorkItem | null>(null);

  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<WorkItem>>
  >({});

  const [reportOpen, setReportOpen] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<any | null>(null);
  const [reportWorkOrderId, setReportWorkOrderId] = useState<number | null>(
    null
  );
  const [reportBossInfo, setReportBossInfo] = useState<WorkItem | null>(null);

  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  // Load permissions for workrequest
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const res = await permissions();
        const list = res?.data || [];
        const item = list.find((p: any) => p?.name === 'workrequest');
        setIsRequestMoney(Boolean(item?.permission?.isRequestMoney));
        setIsUpdateChildStatus(Boolean(item?.permission?.isUpdateChildStatus));
        setIsUpdate(Boolean(item?.permission?.isUpdate));
        setIsDelete(Boolean(item?.permission?.isDelete));
      } catch (e) {
        setIsRequestMoney(false);
        setIsUpdateChildStatus(false);
        setIsUpdate(false);
        setIsDelete(false);
      }
    };
    loadPermissions();
  }, []);

  const {
    works,
    loading,
    error,
    updateWorkItem,
    deleteWorkItem,
    refetch,
    metadata,
  } = useWorks({
    page,
    size,
    search: search || undefined,
    bossId:
      selectedBoss && selectedBoss !== 'all'
        ? parseInt(selectedBoss)
        : undefined,
    buildingId:
      selectedBuilding && selectedBuilding !== 'all'
        ? parseInt(selectedBuilding)
        : undefined,
    workCategoryId:
      selectedCategory && selectedCategory !== 'all'
        ? parseInt(selectedCategory)
        : undefined,
    status:
      selectedStatus && selectedStatus !== 'all' ? selectedStatus : undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

  const { buildings } = useBuildings();
  const { unit: units } = useUnits();
  const { categoriesAll: categories } = useCategories();

  const uniqueBosses = useMemo(
    () =>
      Array.from(
        new Map(
          works.map((work) => [
            work.boosId,
            { id: work.boosId, name: work.bossName },
          ])
        ).values()
      ),
    [works]
  );

  const handleCellEdit = useCallback(
    (id: number | string, field: keyof WorkItem, value: any) => {
      const numId = typeof id === 'string' ? parseInt(id) : id;

      // Agar boshqa qator edit qilingan bo'lsa, yangi qatorni edit qilishni bloklash
      if (modifiedRows.length > 0 && !modifiedRows.includes(numId)) {
        toast.error('Хатолик', 'Бир вақтда фақат битта қаторни таҳрирлаш мумкин');
        return;
      }

      setEditingData((prev) => ({
        ...prev,
        [numId]: {
          ...(prev[numId] || {}),
          [field]: value,
        },
      }));

      if (!modifiedRows.includes(numId)) {
        setModifiedRows((prev) => [...prev, numId]);
      }
    },
    [modifiedRows, toast]
  );

  const handleRowClick = useCallback(
    (row: WorkItem) => {
      // Agar canUpdate false bo'lsa, edit qilish mumkin emas
      if (!isUpdate) {
        return;
      }

      // Agar bu qator allaqachon edit qilingan bo'lsa, hech narsa qilmaymiz
      if (modifiedRows.includes(row.id)) {
        return;
      }

      // Agar boshqa qator edit qilingan bo'lsa, avval uni tozalash kerak
      if (modifiedRows.length > 0) {
        toast.error('Хатолик', 'Бир вақтда фақат битта қаторни таҳрирлаш мумкин. Аввал жорий қаторни сақлаш ёки бекор қилиш керак');
        return;
      }

      // Yangi qatorni edit qilish
      setEditingData({
        [row.id]: { ...row },
      });
      setModifiedRows([row.id]);
    },
    [modifiedRows, toast, isUpdate]
  );

  const handleSaveRow = useCallback(
    async (id: number) => {
      const editedData = editingData[id];
      const originalWork = works.find((w) => w.id === id);

      if (!editedData || !originalWork) {
        toast.error('Хатолик', 'Ўзгаришлар топилмади');
        return;
      }

      const mergedData = { ...originalWork, ...editedData };
      const validation = validateWorkItem(mergedData, originalWork);

      if (!validation.isValid) {
        toast.error('Хатолик', validation.error || 'Валидация хатолиги');
        return;
      }

      const updateData = {
        workTypeId: mergedData.workTypeId,
        bossName: mergedData.bossName,
        boosId: mergedData.boosId,
        unitId: mergedData.unitId,
        amount: mergedData.amount,
        unitPrice: mergedData.unitPrice,
        status: mergedData.status,
        requisitionStatus: originalWork.requisitionStatus,
        moneyTypeId: mergedData.moneyTypeId,
        requiredWorkId: originalWork.requiredWorkId,
        requisitionId: originalWork.requisitionId,
        start: mergedData.start,
        end: mergedData.end,
        comment: mergedData.comment,
      };

      const result = await updateWorkItem(id, updateData);

      if (result.success) {
        toast.success('Муффақиятли', 'Иш янгиланди');
        setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
        setEditingData((prev) => {
          const newData = { ...prev };
          delete newData[id];
          return newData;
        });
      } else {
        toast.error('Xatolik', result.error || 'Yangilashda xatolik');
      }
    },
    [editingData, works, updateWorkItem, toast]
  );

  const handleCancelEdit = useCallback((id: number) => {
    setEditingData((prev) => {
      const newData = { ...prev };
      delete newData[id];
      return newData;
    });
    setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
  }, []);

  const handleRequestMoney = useCallback((work: WorkItem) => {
    setMoneyRequestWork(work);
    setMoneyDialogOpen(true);
  }, []);

  const handleSubmitMoneyRequest = useCallback(
    async (amount: number) => {
      if (!moneyRequestWork) return;

      try {
        await createMoneyRequest(
          moneyRequestWork.requisitionId,
          moneyRequestWork.id,
          {
            amount,
            moneyTypeId: moneyRequestWork.moneyTypeId || 1,
          }
        );
        toast.success('Муваффақиятли', 'Пул сўрови юборилди');
        await refetch();
      } catch (e: any) {
        const msg =
          e?.response?.data?.message || e.message || 'Сўров юборишда хатолик';
        toast.error('Хатолик', msg);
        throw e;
      }
    },
    [moneyRequestWork, refetch, toast]
  );

  const handleAttachResource = useCallback((work: WorkItem) => {
    setSelectedWorkForResource(work);
    setResourceDialogKey((k) => k + 1);
    setResourceDialogOpen(true);
  }, []);

  const handleSaveResources = useCallback(
    async (payload: {
      materials: WorkOrderResourceItem[];
      instruments: WorkOrderResourceItem[];
      techniques: WorkOrderResourceItem[];
    }) => {
      if (!selectedWorkForResource) return;

      try {
        const allResources = [
          ...payload.materials,
          ...payload.instruments,
          ...payload.techniques,
        ];

        const resourcesToSend = allResources
          .filter((item) => (item.amount || 0) > 0)
          .map((item) => ({
            resourceTypeId: item.resourceTypeId,
            unitPrice: item.price || 0,
            amount: item.amount || 0,
            moneyTypeId: 1,
            workOrderId: selectedWorkForResource.id,
          }));

        if (resourcesToSend.length === 0) {
          toast.error(
            'Хатолик',
            'Камида битта ресурс танлаш ва миқдорни киритиш керак'
          );
          return;
        }

        await attachResourcesToWork(resourcesToSend);
        toast.success('Муваффақиятли', 'Ресурслар бириктирилди');
        await refetch();
        setResourceDialogOpen(false);
        setSelectedWorkForResource(null);
      } catch (error: any) {
        console.error('Resurs biriktirish xatosi:', error);
        const errorMessage =
          error?.response?.data?.message ||
          error.message ||
          'Ресурсларни бириктиришда хатолик юз берди';
        toast.error('Хатолик', errorMessage);
      }
    },
    [selectedWorkForResource, refetch, toast]
  );

  const handleUploadImage = useCallback(
    async (work: WorkItem) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = 'image/*';
      input.style.display = 'none';

      input.onchange = async (e: Event) => {
        const target = e.target as HTMLInputElement;
        const file = target.files?.[0];

        if (file) {
          try {
            await uploadWorkImage(work.id, file);
            toast.success('Муваффақиятли', 'Расм юкланди!');
            await refetch();
          } catch (error: any) {
            console.error('Rasm yuklash xatosi:', error);
            const errorMessage =
              error?.response?.data?.message ||
              error.message ||
              'Расм юклашда хатолик юз берди';
            toast.error('Хатолик', errorMessage);
          }
        }

        document.body.removeChild(input);
      };

      document.body.appendChild(input);
      input.click();
    },
    [refetch, toast]
  );

  const handleDelete = useCallback(
    async (work: WorkItem) => {
      if (window.confirm('Ишни ўчиришни хоҳлайсизми?')) {
        const result = await deleteWorkItem(work.id);
        if (result.success) {
          toast.success('Муваффақиятли', 'Иш муваффақиятли ўчирилди');
        } else {
          toast.error('Xatolik', result.error || 'Ўчиришда хатолик');
        }
      }
    },
    [deleteWorkItem, toast]
  );

  const handleViewReport = useCallback(
    async (row: WorkItem) => {
      try {
        setReportLoading(true);
        setReportOpen(true);
        setReportWorkOrderId(row.id);
        setReportBossInfo(row);
        const res = await api.get(`/reports/works/chiefs/${row.boosId}`, {
          params: { workOrderId: row.id },
        });
        setReportData(res.data?.data || null);
      } catch (e) {
        setReportData(null);
        toast.error('Xatolik', 'Hisobot yuklashda xatolik');
      } finally {
        setReportLoading(false);
      }
    },
    [toast]
  );

  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: 'asc' | 'desc' }>) => {
      setSorts(newSorts);
      setPage(0); // Reset to first page when sorting changes
    },
    []
  );

  const handleSearchChange = useCallback((value: string) => {
    setSearch(value);
    setPage(0); // Reset to first page when search changes
  }, []);

  const handleBossChange = useCallback((value: string) => {
    setSelectedBoss(value);
    setPage(0); // Reset to first page when filter changes
  }, []);

  const handleBuildingChange = useCallback((value: string) => {
    setSelectedBuilding(value);
    setPage(0); // Reset to first page when filter changes
  }, []);

  const handleCategoryChange = useCallback((value: string) => {
    setSelectedCategory(value);
    setPage(0); // Reset to first page when filter changes
  }, []);

  const handleStatusChange = useCallback((value: string) => {
    setSelectedStatus(value);
    setPage(0); // Reset to first page when filter changes
  }, []);

  const displayData = useMemo(
    () =>
      works.map((work) => {
        const edited = editingData[work.id];
        return edited ? { ...work, ...edited } : work;
      }),
    [works, editingData]
  );

  const columns = useWorkColumns(
    modifiedRows,
    editingData,
    units,
    handleCellEdit,
    isUpdateChildStatus,
    isUpdate
  );
  const actions = useWorkActions(
    modifiedRows,
    handleSaveRow,
    handleCancelEdit,
    handleRequestMoney,
    handleAttachResource,
    handleViewReport,
    handleUploadImage,
    handleDelete,
    isRequestMoney,
    isDelete,
    isChief,
    isAdmin
  );

  // Column visibility and order
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useWorkColumnVisibility(columns);

  const tableConfig = useMemo(
    () => ({
      columns,
      actions,
      enablePagination: false,
      emptyMessage: 'Маълумот топилмади',
      onRowClick: handleRowClick,
      onSortChange: handleSortChange,
    }),
    [columns, actions, handleRowClick, handleSortChange]
  );

  // Refs for measuring filter height
  const navigationRef = useRef<HTMLDivElement>(null);
  const filtersRef = useRef<HTMLDivElement>(null);
  const [tableHeight, setTableHeight] = useState<string>('calc(100vh - 250px)');

  // Calculate table height based on filter height
  useLayoutEffect(() => {
    const calculateHeight = () => {
      if (!navigationRef.current || !filtersRef.current) {
        // If refs are not ready, use default calculation
        const defaultHeight = window.innerHeight - 250; // Approximate header + filter heights
        setTableHeight(`${Math.max(400, defaultHeight)}px`);
        return;
      }

      const headerHeight = 56; // MainLayout header height (approximately)
      const navigationHeight = navigationRef.current.offsetHeight;
      const filtersHeight = filtersRef.current.offsetHeight;
      const padding = 32; // Total padding

      const availableHeight =
        window.innerHeight -
        headerHeight -
        navigationHeight -
        filtersHeight -
        padding;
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

    // Use setTimeout to ensure refs are mounted before observing
    const observeTimeoutId = setTimeout(() => {
      if (navigationRef.current) {
        resizeObserver.observe(navigationRef.current);
      }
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

  return (
    <div className="w-full flex flex-col ">
      <div className="bg-white rounded-lg shadow-sm flex flex-col">
       
        <div ref={filtersRef} className="flex-shrink-0 ">
          <WorksFilters
            search={search}
            onSearchChange={handleSearchChange}
            selectedBoss={selectedBoss}
            onBossChange={handleBossChange}
            selectedBuilding={selectedBuilding}
            onBuildingChange={handleBuildingChange}
            selectedCategory={selectedCategory}
            onCategoryChange={handleCategoryChange}
            selectedStatus={selectedStatus}
            onStatusChange={handleStatusChange}
            bosses={uniqueBosses}
            buildings={buildings}
            categories={categories}
            onColumnSettingsClick={() => setColumnVisibilityDialogOpen(true)}
            page={page}
            size={size}
            total={metadata?.total}
            onPageChange={setPage}
            onSizeChange={(newSize) => {
              setSize(newSize);
              setPage(0);
            }}
          />
        </div>
        <div
          className="overflow-y-auto overflow-x-auto flex-shrink-0 p-4"
          style={{ height: tableHeight }}
        >
          {loading ? (
            <div className="w-full h-full flex items-center justify-center">
              <div className="text-center">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
                <p className="text-gray-600">Yuklanmoqda...</p>
              </div>
            </div>
          ) : error ? (
            <ErrorDisplay message={error} />
          ) : (
            <>
              <DataTable
                data={displayData}
                config={tableConfig}
                onCellEdit={handleCellEdit}
                modifiedRows={modifiedRows}
                storageKey="works-table-widths"
                visibleColumns={
                  visibleColumns.length > 0 ? visibleColumns : undefined
                }
                columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
                onVisibleColumnsChange={onVisibleColumnsChange}
                onColumnOrderChange={onColumnOrderChange}
                currentSorts={sorts}
              />
            </>
          )}
        </div>
      </div>

      {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={columnVisibilityDialogOpen}
          onOpenChange={setColumnVisibilityDialogOpen}
          columns={columns}
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey="works-table-columns"
        />
      )}

      <MoneyRequestDialog
        open={moneyDialogOpen}
        onOpenChange={setMoneyDialogOpen}
        work={moneyRequestWork}
        onSubmit={handleSubmitMoneyRequest}
      />

      <WorkReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        workOrderId={reportWorkOrderId}
        reportData={reportData}
        reportLoading={reportLoading}
        bossName={reportBossInfo?.bossName || ''}
      />

      <WorkOrderResourcePooling
        key={resourceDialogKey}
        open={resourceDialogOpen}
        onOpenChange={setResourceDialogOpen}
        onSave={handleSaveResources}
        requiredWorkId={selectedWorkForResource?.requiredWorkId}
        workName={selectedWorkForResource?.workType}
      />
    </div>
  );
};

export default WorksPage;
