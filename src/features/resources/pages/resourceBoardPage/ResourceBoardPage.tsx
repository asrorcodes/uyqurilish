import { useState, useCallback, useEffect, useMemo } from 'react';
import { useResourceBoard } from './hooks/useResourceBoard';
import { useDebounce } from './hooks/useDebounce';
import { useAppToast } from '@/components/common/Toast';
import {
  moveItemToPending,
  moveItemToDone,
  acceptPendingItem,
  rejectPendingItem,
  getResourceRequisitionItemDetail,
} from './api/resourceBoardApi';
import { useContractors } from '@/features/contractors/hooks/useContractors';
import { permissions } from '@/shared/common/permissionApi';
import { ResourceBoardHeader } from './components/ResourceBoardHeader';
import { SummaryCards } from './components/SummaryCards';
import { RequisitionCard } from './components/RequisitionCard';
import { MoveToPendingModal } from './components/MoveToPendingModal';
import type {
  ResourceRequisitionItem,
  ResourceRequisitionWithUI,
  ColumnStatus,
  ResourceRequestPermission,
} from './types';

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
    inProgress: 0,
    send: 0,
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
  const {
    contractors: vendors,
    loading: vendorsLoading,
    refetch: refetchVendors,
  } = useContractors({ page: 0, size: 100 });
  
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
        toast.error('Хатолик', 'Сизда бу амални бажариш учун рухсат йўқ');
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
      toast.error('Хатолик', 'Барча майдонларни тўлдиринг');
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

      toast.success('Муваффақиятли', 'Ресурс «Жараёнда» устунига кўчирилди');
      await loadItems(selectedMoveItem.requisitionId);
      await fetchRequisitions();
      setMoveModalOpen(false);
      setSelectedMoveItem(null);
      setSelectedVendorId(null);
      setGivenAmount(0);
      setUnitPrice(0);
    } catch (error: any) {
      console.error('Error moving item to pending:', error);
      const errorMessage =
        error?.response?.data?.message || 'Ресурс кўчиришда хатолик';
      toast.error('Хатолик', errorMessage);
    } finally {
      setMoving(false);
    }
  }, [
    selectedMoveItem,
    selectedVendorId,
    givenAmount,
    unitPrice,
    loadItems,
    fetchRequisitions,
    toast,
  ]);

  // Jarayonda ustunidagi kartochka bosilganda modalni ochish (detal ma'lumot bilan)
  const handleEditInProgressItem = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        const res = await getResourceRequisitionItemDetail(item.id);
        const detail = res.data;

        // Asosiy item ma'lumotlarini yangilab, modalga uzatamiz
        const enrichedItem: ResourceRequisitionItem = {
          ...item,
          name: detail.name,
          unit: detail.unit,
          imageUrl: detail.imageUrl,
          requestAmount: detail.requestAmount,
          madeAmount: detail.madeAmount,
        };

        setSelectedMoveItem({ requisitionId, item: enrichedItem });
        // Default sifatida berilgan miqdor sifatida madeAmount (yoki requestAmount)
        setGivenAmount(detail.madeAmount ?? detail.requestAmount);
        setUnitPrice(0);
        setSelectedVendorId(detail.counterpartyId ?? null);
        setMoveModalOpen(true);
      } catch (error: any) {
        // eslint-disable-next-line no-console
        console.error('Error loading item detail:', error);
        const message =
          error?.response?.data?.message ||
          'Маълумотларни юклашда хатолик';
        toast.error('Хатолик', message);
      }
    },
    [toast]
  );

  const handleMoveToDone = useCallback(
    async (
      requisitionId: number,
      item: ResourceRequisitionItem,
      targetStatus: ColumnStatus
    ) => {
      try {
        if (targetStatus === 'send') {
          // Jarayonda -> Yuborildi: status = SEND
          await moveItemToDone(item.id, 'SEND');
          toast.success('Муваффақиятли', 'Ресурс юборилди');
        } else if (targetStatus === 'done') {
          // Yuborildi -> Yakunlandi: backend talabi bo'yicha ham ACCEPTED yuboriladi
          await moveItemToDone(item.id, 'ACCEPTED');
          toast.success('Муваффақиятли', 'Ресурс якунланди');
        } else {
          return;
        }

        await loadItems(requisitionId);
        await fetchRequisitions();
      } catch (error: any) {
        console.error('Error moving item to next status:', error);
        const errorMessage =
          error?.response?.data?.message || 'Ресурс кўчиришда хатолик';
        toast.error('Хатолик', errorMessage);
      }
    },
    [loadItems, fetchRequisitions, toast]
  );

  const handleAcceptPending = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        await acceptPendingItem(item.id);
        toast.success('Муваффақиятли', 'Ресурс тасдиқланди');
        await loadItems(requisitionId);
        await fetchRequisitions();
      } catch (error: any) {
        console.error('Error accepting pending item:', error);
        const errorMessage =
          error?.response?.data?.message || 'Ресурс тасдиқлашда хатолик';
        toast.error('Хатолик', errorMessage);
      }
    },
    [loadItems, fetchRequisitions, toast]
  );

  const handleRejectPending = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        await rejectPendingItem(item.id);
        toast.success('Муваффақиятли', 'Ресурс рад этилди');
        await loadItems(requisitionId);
        await fetchRequisitions();
      } catch (error: any) {
        console.error('Error rejecting pending item:', error);
        const errorMessage =
          error?.response?.data?.message || 'Ресурс рад этишда хатолик';
        toast.error('Хатолик', errorMessage);
      }
    },
    [loadItems, fetchRequisitions, toast]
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
      
      <div className="sticky top-[73px] z-10 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-sm px-6 py-2">
        <SummaryCards
          requestsCount={summaryCounts.requests}
          inProgressCount={summaryCounts.inProgress}
          sendCount={summaryCounts.send}
          doneCount={summaryCounts.done}
        />
      </div>

      {/* Static list - full width rows */}
      <div className="flex-1 overflow-y-auto px-6 py-1">
        <div className="space-y-1">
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
              onEditInProgress={handleEditInProgressItem}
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
        onRefreshVendors={refetchVendors}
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
