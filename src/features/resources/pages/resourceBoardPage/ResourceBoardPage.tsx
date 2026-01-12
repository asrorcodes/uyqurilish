import { useState, useCallback, useEffect, useMemo } from 'react';
import { useResourceBoard } from './hooks/useResourceBoard';
import { useDebounce } from './hooks/useDebounce';
import { useAppToast } from '@/components/common/Toast';
import {
  moveItemToPending,
  moveItemToDone,
  acceptPendingItem,
  rejectPendingItem,
} from './api/resourceBoardApi';
import { useContractors } from '@/features/contractors/hooks/useContractors';
import { permissions } from '@/shared/common/permissionApi';
import { ResourceBoardHeader } from './components/ResourceBoardHeader';
import { SummaryCards } from './components/SummaryCards';
import { RequisitionCard } from './components/RequisitionCard';
import { MoveToPendingModal } from './components/MoveToPendingModal';
import type { ResourceRequisitionItem, ResourceRequisitionWithUI, ColumnStatus, ResourceRequestPermission } from './types';

const ResourceBoardPage = () => {
  const toast = useAppToast();
  
  // State
  const [requisitions, setRequisitions] = useState<ResourceRequisitionWithUI[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 500);
  const [summaryCounts, setSummaryCounts] = useState({
    requests: 0,
    assigned: 0,
    done: 0,
  });
  
  // Permissions state
  const [permissionsData, setPermissionsData] = useState<ResourceRequestPermission>({});
  
  // Modal state
  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [selectedMoveItem, setSelectedMoveItem] = useState<{
    requisitionId: number;
    item: ResourceRequisitionItem;
  } | null>(null);
  const [selectedVendorId, setSelectedVendorId] = useState<number | null>(null);
  const [givenAmount, setGivenAmount] = useState<number>(0);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [moving, setMoving] = useState(false);
  
  // Drag state
  const [draggedItem, setDraggedItem] = useState<{
    item: ResourceRequisitionItem;
    requisitionId: number;
    fromStatus: ColumnStatus;
  } | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<ColumnStatus | null>(null);
  
  // Load vendors
  const { contractors: vendors, loading: vendorsLoading } = useContractors({ page: 0, size: 100 });
  
  const { fetchRequisitions, loadItems } = useResourceBoard(
    page,
    pageSize,
    debouncedSearch,
    setRequisitions,
    setTotalCount,
    setSummaryCounts
  );

  useEffect(() => {
    fetchRequisitions();
  }, [fetchRequisitions]);

  // Fetch permissions on mount
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const res = await permissions();
        const list = res?.data || [];
        const item = list.find((p: any) => p?.name === 'resourcerequest');
        setPermissionsData(item?.permission || {});
      } catch (error) {
        console.error('Failed to fetch permissions:', error);
        setPermissionsData({});
      }
    };
    loadPermissions();
  }, []);

  // Memoize permission checks
  const canMoveToPending = useMemo(
    () => Boolean(permissionsData.isMadeResources),
    [permissionsData.isMadeResources]
  );

  const canUpdateChildStatus = useMemo(
    () => Boolean(permissionsData.isUpdateChildStatus),
    [permissionsData.isUpdateChildStatus]
  );

  const handleToggle = useCallback(
    (id: number) => {
      setRequisitions((prev) => {
        const before = prev.find((r) => r.id === id);
        const willExpand = before ? !before.isExpanded : true;

        const next = prev.map((req) =>
          req.id === id ? { ...req, isExpanded: !req.isExpanded } : req
        );

        if (willExpand && !before?.groups) {
          void loadItems(id);
        }

        return next;
      });
    },
    [loadItems]
  );

  const handleLoadItems = useCallback(
    async (id: number) => {
      await loadItems(id);
    },
    [loadItems]
  );

  const handleMoveToPending = useCallback(
    (requisitionId: number, item: ResourceRequisitionItem) => {
      if (!canMoveToPending) {
        toast.error('Xatolik', 'Sizda bu amalni bajarish uchun ruxsat yo\'q');
        return;
      }
      setSelectedMoveItem({ requisitionId, item });
      setGivenAmount(item.requestAmount);
      setUnitPrice(0);
      setSelectedVendorId(null);
      setMoveModalOpen(true);
    },
    [canMoveToPending, toast]
  );

  const handleMoveToPendingConfirm = useCallback(async () => {
    if (!selectedMoveItem || !selectedVendorId || !givenAmount || !unitPrice) {
      toast.error('Xatolik', "Barcha maydonlarni to'ldiring");
      return;
    }

    setMoving(true);
    try {
      await moveItemToPending({
        id: selectedMoveItem.item.id,
        amount: givenAmount,
        moneyTypeId: 1,
        price: unitPrice,
        sourceId: selectedVendorId,
      });

      toast.success('Muvaffaqiyatli', 'Resurs Pending ga ko\'chirildi');
      await loadItems(selectedMoveItem.requisitionId);
      setMoveModalOpen(false);
      setSelectedMoveItem(null);
      setSelectedVendorId(null);
      setGivenAmount(0);
      setUnitPrice(0);
    } catch (error: any) {
      console.error('Error moving item to pending:', error);
      const errorMessage =
        error?.response?.data?.message || 'Resurs ko\'chirishda xatolik';
      toast.error('Xatolik', errorMessage);
    } finally {
      setMoving(false);
    }
  }, [
    selectedMoveItem,
    selectedVendorId,
    givenAmount,
    unitPrice,
    loadItems,
    toast,
  ]);

  const handleMoveToDone = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        await moveItemToDone(item.id, 'ACCEPTED');
        toast.success('Muvaffaqiyatli', 'Resurs Done ga ko\'chirildi');
        await loadItems(requisitionId);
      } catch (error: any) {
        console.error('Error moving item to done:', error);
        const errorMessage =
          error?.response?.data?.message || 'Resurs ko\'chirishda xatolik';
        toast.error('Xatolik', errorMessage);
      }
    },
    [loadItems, toast]
  );

  const handleAcceptPending = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        await acceptPendingItem(item.id);
        toast.success('Muvaffaqiyatli', 'Resurs tasdiqlandi');
        await loadItems(requisitionId);
      } catch (error: any) {
        console.error('Error accepting pending item:', error);
        const errorMessage =
          error?.response?.data?.message || 'Resurs tasdiqlashda xatolik';
        toast.error('Xatolik', errorMessage);
      }
    },
    [loadItems, toast]
  );

  const handleRejectPending = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        await rejectPendingItem(item.id);
        toast.success('Muvaffaqiyatli', 'Resurs rad etildi');
        await loadItems(requisitionId);
      } catch (error: any) {
        console.error('Error rejecting pending item:', error);
        const errorMessage =
          error?.response?.data?.message || 'Resurs rad etishda xatolik';
        toast.error('Xatolik', errorMessage);
      }
    },
    [loadItems, toast]
  );

  const handleCloseModal = useCallback(() => {
    setMoveModalOpen(false);
    setSelectedMoveItem(null);
    setSelectedVendorId(null);
    setGivenAmount(0);
    setUnitPrice(0);
  }, []);

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-slate-50 to-slate-100">
      <ResourceBoardHeader
        search={search}
        page={page}
        pageSize={pageSize}
        totalCount={totalCount}
        onSearchChange={setSearch}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
      />
      
      <div className="sticky top-[73px] z-10 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-sm px-6 py-4">
        <SummaryCards
          requestsCount={summaryCounts.requests}
          assignedCount={summaryCounts.assigned}
          doneCount={summaryCounts.done}
        />
      </div>

      {/* Static list - full width rows */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="space-y-3">
          {requisitions.map((req) => (
            <RequisitionCard
              key={req.id}
              requisition={req}
              onToggle={handleToggle}
              onLoadItems={handleLoadItems}
              onMoveToPending={handleMoveToPending}
              onMoveToDone={handleMoveToDone}
              onAcceptPending={canUpdateChildStatus ? handleAcceptPending : undefined}
              onRejectPending={canUpdateChildStatus ? handleRejectPending : undefined}
              canMoveToPending={canMoveToPending}
              draggedItem={draggedItem}
              dragOverColumn={dragOverColumn}
              onDragItemChange={setDraggedItem}
              onDragOverColumnChange={setDragOverColumn}
            />
          ))}
        </div>
      </div>

      <MoveToPendingModal
        open={moveModalOpen}
        selectedMoveItem={selectedMoveItem}
        selectedVendorId={selectedVendorId}
        givenAmount={givenAmount}
        unitPrice={unitPrice}
        moving={moving}
        vendors={vendors}
        vendorsLoading={vendorsLoading}
        onClose={handleCloseModal}
        onConfirm={handleMoveToPendingConfirm}
        onVendorChange={setSelectedVendorId}
        onGivenAmountChange={setGivenAmount}
        onUnitPriceChange={setUnitPrice}
      />
    </div>
  );
};

export default ResourceBoardPage;
