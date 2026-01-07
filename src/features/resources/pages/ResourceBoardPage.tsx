import { useEffect, useState, useCallback, useMemo } from 'react';
import {
  ChevronRight,
  ChevronDown,
  Plus,
  Wrench,
  Package,
  CheckCircle2,
  Clock,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { TablePagination } from '@/components/common/TablePagination';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';
import { useAppToast } from '@/components/common/Toast';
import {
  getResourceRequisitions,
  getResourceRequisitionItems,
  moveItemToPending,
  moveItemToDone,
} from '@/features/resources/api/resourceBoardApi';
import { useContractors } from '@/features/contractors/hooks/useContractors';
import type {
  ResourceRequisition,
  ResourceRequisitionItem,
  ResourceRequisitionItemsGroups,
} from '@/features/resources/types/resourceBoardTypes';

type ResourceRequisitionWithUI = ResourceRequisition & {
  isExpanded?: boolean;
  groups?: ResourceRequisitionItemsGroups;
};

const ResourceBoardPage = () => {
  const toast = useAppToast();
  const [requisitions, setRequisitions] = useState<ResourceRequisitionWithUI[]>(
    []
  );
  const [totalCount, setTotalCount] = useState(0);
  const [page, setPage] = useState(0);
  const [pageSize, setPageSize] = useState(10);
  const pageSizeOptions = [10, 20, 50, 100, 1000];

  // Modal state for Request -> Pending move
  const [moveModalOpen, setMoveModalOpen] = useState(false);
  const [selectedMoveItem, setSelectedMoveItem] = useState<{
    requisitionId: number;
    item: ResourceRequisitionItem;
  } | null>(null);
  const [selectedVendorId, setSelectedVendorId] = useState<number | null>(null);
  const [givenAmount, setGivenAmount] = useState<number>(0);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const moneyTypeId = 1; // Default money type (USD)
  const [moving, setMoving] = useState(false);
  
  // Drag state for visual feedback
  const [draggedItem, setDraggedItem] = useState<{
    item: ResourceRequisitionItem;
    requisitionId: number;
    fromStatus: 'request' | 'pending' | 'done';
  } | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<'request' | 'pending' | 'done' | null>(null);

  // Get vendors (counterparties)
  const { contractors: vendors } = useContractors({ page: 0, size: 100 });

  const fetchData = useCallback(async () => {
    try {
      const res = await getResourceRequisitions(page, pageSize);
      setRequisitions(res.data || []);
      setTotalCount(res.metadata?.total || 0);
    } catch (error) {
      console.error('Error loading resource requisitions:', error);
    }
  }, [page, pageSize]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const loadItems = useCallback(async (id: number) => {
    try {
      const res = await getResourceRequisitionItems(id);
      const groups = res.data;

      setRequisitions((prev) =>
        prev.map((req) =>
          req.id === id ? { ...req, groups } : req
        )
      );
    } catch (error) {
      console.error('Error loading requisition items:', error);
    }
  }, []);

  const handleToggle = useCallback(
    (id: number) => {
      setRequisitions((prev) => {
        const before = prev.find((r) => r.id === id);
        const willExpand = before ? !before.isExpanded : true;

        const next = prev.map((req) =>
          req.id === id ? { ...req, isExpanded: !req.isExpanded } : req
        );

        if (willExpand && !before?.groups) {
          // load items only first time when expanding
          void loadItems(id);
        }

        return next;
      });
    },
    [loadItems]
  );

  const handleMoveToPending = useCallback(
    (requisitionId: number, item: ResourceRequisitionItem) => {
      setSelectedMoveItem({ requisitionId, item });
      setGivenAmount(item.requestAmount);
      setUnitPrice(0);
      setSelectedVendorId(null);
      setMoveModalOpen(true);
    },
    []
  );

  const handleMoveToPendingConfirm = useCallback(async () => {
    if (!selectedMoveItem || !selectedVendorId || !givenAmount || !unitPrice) {
      toast.error('Xatolik', 'Barcha maydonlarni to\'ldiring');
      return;
    }

    setMoving(true);
    try {
      await moveItemToPending({
        id: selectedMoveItem.item.id,
        amount: givenAmount,
        moneyTypeId,
        price: unitPrice,
        sourceId: selectedVendorId,
      });

      toast.success('Muvaffaqiyatli', 'Resurs Pending ga ko\'chirildi');

      // Reload items for this requisition
      await loadItems(selectedMoveItem.requisitionId);

      setMoveModalOpen(false);
      setSelectedMoveItem(null);
    } catch (error: any) {
      console.error('Error moving item to pending:', error);
      const errorMessage =
        error?.response?.data?.message || 'Resurs ko\'chirishda xatolik';
      toast.error('Xatolik', errorMessage);
    } finally {
      setMoving(false);
    }
  }, [selectedMoveItem, selectedVendorId, givenAmount, unitPrice, moneyTypeId, loadItems, toast]);

  const handleMoveToDone = useCallback(
    async (requisitionId: number, item: ResourceRequisitionItem) => {
      try {
        await moveItemToDone(item.id, 'ACCEPTED');
        toast.success('Muvaffaqiyatli', 'Resurs Done ga ko\'chirildi');
        // Reload items for this requisition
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

  const totalPrice = useMemo(() => {
    if (!givenAmount || !unitPrice) return 0;
    return givenAmount * unitPrice;
  }, [givenAmount, unitPrice]);

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  };

  const getStatusBadgeClass = (status: string) => {
    switch (status) {
      case 'PENDING':
      case 'ACCEPTED':
        return 'bg-orange-100 text-orange-700 border-orange-200';
      case 'DONE':
        return 'bg-green-100 text-green-700 border-green-200';
      default:
        return 'bg-gray-100 text-gray-700 border-gray-200';
    }
  };

  return (
    <div className="h-full flex flex-col bg-gradient-to-br from-slate-50 to-slate-100">
      {/* Header with filters */}
      <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-sm border-b border-gray-200 shadow-sm px-6 py-5">
        <div className="flex flex-col gap-5">
          <div className="flex items-center justify-between gap-4">
            {/* Filters and search */}
            {/* <div className="flex items-center gap-3">
              <Button
                variant="outline"
                size="sm"
                className="gap-2 border-gray-300 hover:bg-gray-50 hover:border-gray-400 transition-all"
              >
                <Filter className="size-4" />
                Status
              </Button>
              <Button
                variant="outline"
                size="sm"
                className="gap-2 border-gray-300 hover:bg-gray-50 hover:border-gray-400 transition-all"
              >
                <Building2 className="size-4" />
                Building
              </Button>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-gray-400" />
                <Input
                  placeholder="Search requests..."
                  className="pl-9 w-72 h-9 border-gray-300 focus:border-blue-400 focus:ring-blue-400"
                />
              </div>
            </div> */}
          </div>

          {/* Summary cards */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-gradient-to-br from-orange-50 to-orange-100/50 border border-orange-200/50 p-5 rounded-xl shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-orange-200/50 rounded-lg">
                  <Clock className="size-5 text-orange-600" />
                </div>
                <p className="text-sm font-semibold text-orange-700">Requests</p>
              </div>
              <p className="text-3xl font-bold text-orange-900 ml-11">
                {totalCount}
              </p>
            </div>
            <div className="bg-gradient-to-br from-blue-50 to-blue-100/50 border border-blue-200/50 p-5 rounded-xl shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-200/50 rounded-lg">
                  <Package className="size-5 text-blue-600" />
                </div>
                <p className="text-sm font-semibold text-blue-700">Assigned</p>
              </div>
              <p className="text-3xl font-bold text-blue-900 ml-11">1</p>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-green-100/50 border border-green-200/50 p-5 rounded-xl shadow-sm hover:shadow-md transition-all">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-green-200/50 rounded-lg">
                  <CheckCircle2 className="size-5 text-green-600" />
                </div>
                <p className="text-sm font-semibold text-green-700">Done</p>
              </div>
              <p className="text-3xl font-bold text-green-900 ml-11">2</p>
            </div>
          </div>
        </div>
      </div>

      {/* Static list - full width rows */}
      <div className="flex-1 overflow-y-auto px-6 py-6">
        <div className="space-y-3">
          {requisitions.map((req) => {
            const title = req.comment && req.comment.trim()
              ? req.comment
              : `Request #${req.id}`;

            const subtitle = `${req.date ?? ''} • ${req.count} requests`;

            return (
              <div
                key={req.id}
                className="bg-white border border-gray-200 rounded-xl overflow-hidden w-full shadow-sm hover:shadow-md transition-all duration-200"
              >
                {/* Header */}
                <div className="flex items-center justify-between p-5 hover:bg-gradient-to-r hover:from-gray-50 hover:to-white transition-all cursor-pointer">
                  <div className="flex items-center gap-4 flex-1">
                    <button
                      className="text-gray-400 hover:text-gray-600 transition-all hover:scale-110"
                      onClick={() => handleToggle(req.id)}
                    >
                      {req.isExpanded ? (
                        <ChevronDown className="size-5 transition-transform" />
                      ) : (
                        <ChevronRight className="size-5 transition-transform" />
                      )}
                    </button>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-900 text-base">
                        {title}
                      </div>
                      <div className="text-sm text-gray-500 mt-1 flex items-center gap-2">
                        <span>{subtitle}</span>
                      </div>
                    </div>
                  </div>
                  <span
                    className={`px-4 py-1.5 text-xs font-semibold rounded-full border-2 shadow-sm ${getStatusBadgeClass(
                      req.status
                    )}`}
                  >
                    {req.status}
                  </span>
                </div>

                {/* Expanded items by status (request / pending / done) */}
                {req.isExpanded && (
                  <div className="border-t border-gray-200 bg-gradient-to-br from-gray-50/50 to-white">
                    <div className="p-6">
                      {(() => {
                        const groups = req.groups;
                        const totalItems =
                          (groups?.request?.length || 0) +
                          (groups?.pending?.length || 0) +
                          (groups?.done?.length || 0);

                        if (!groups || totalItems === 0) {
                          return (
                            <div className="text-center py-8">
                              <Package className="size-12 text-gray-300 mx-auto mb-3" />
                              <p className="text-sm text-gray-500 font-medium">
                                Ma&apos;lumotlar topilmadi
                              </p>
                            </div>
                          );
                        }

                        const renderColumn = (
                          label: string,
                          items: ResourceRequisitionItem[] | undefined,
                          fromStatus: 'request' | 'pending' | 'done'
                        ) => {
                          const handleDragStart = (
                            e: React.DragEvent,
                            item: ResourceRequisitionItem
                          ) => {
                            e.dataTransfer.setData('itemId', String(item.id));
                            e.dataTransfer.setData(
                              'application/json',
                              JSON.stringify({ item, requisitionId: req.id, fromStatus })
                            );
                            e.dataTransfer.effectAllowed = 'move';
                            
                            // Set drag state for visual feedback
                            setDraggedItem({ item, requisitionId: req.id, fromStatus });
                          };

                          const handleDragEnd = () => {
                            // Clear drag state
                            setDraggedItem(null);
                            setDragOverColumn(null);
                          };

                          const handleDragOver = (e: React.DragEvent) => {
                            e.preventDefault();
                            e.stopPropagation();
                            
                            // Check if we can drop here based on dragged item state
                            if (draggedItem) {
                              const { fromStatus: sourceStatus } = draggedItem;
                              
                              // Request -> Pending
                              if (sourceStatus === 'request' && fromStatus === 'pending') {
                                e.dataTransfer.dropEffect = 'move';
                                setDragOverColumn(fromStatus);
                                return;
                              }
                              
                              // Pending -> Done
                              if (sourceStatus === 'pending' && fromStatus === 'done') {
                                e.dataTransfer.dropEffect = 'move';
                                setDragOverColumn(fromStatus);
                                return;
                              }
                            }
                            
                            // Not allowed
                            e.dataTransfer.dropEffect = 'none';
                            setDragOverColumn(null);
                          };

                          const handleDragLeave = (e: React.DragEvent) => {
                            // Only clear if we're actually leaving the column area
                            const target = e.currentTarget as HTMLElement;
                            const rect = target.getBoundingClientRect();
                            const x = e.clientX;
                            const y = e.clientY;
                            
                            if (
                              x < rect.left ||
                              x > rect.right ||
                              y < rect.top ||
                              y > rect.bottom
                            ) {
                              setDragOverColumn(null);
                            }
                          };

                          const handleDrop = (e: React.DragEvent) => {
                            e.preventDefault();
                            e.stopPropagation();
                            
                            setDragOverColumn(null);

                            const raw = e.dataTransfer.getData('application/json');
                            if (!raw) {
                              console.error('No drag data found');
                              setDraggedItem(null);
                              return;
                            }

                            try {
                              const parsed = JSON.parse(raw);
                              const { item, requisitionId, fromStatus: sourceStatus } = parsed;

                              if (!item || !requisitionId || !sourceStatus) {
                                console.error('Invalid drag data:', parsed);
                                setDraggedItem(null);
                                return;
                              }

                              // Request -> Pending
                              if (sourceStatus === 'request' && fromStatus === 'pending') {
                                handleMoveToPending(requisitionId, item);
                              }
                              // Pending -> Done (only via drag-and-drop, not onClick)
                              else if (sourceStatus === 'pending' && fromStatus === 'done') {
                                handleMoveToDone(requisitionId, item);
                              }
                              
                              setDraggedItem(null);
                            } catch (error) {
                              console.error('Error parsing drag data:', error);
                              setDraggedItem(null);
                            }
                          };

                          const isDragOver = dragOverColumn === fromStatus;
                          const canAcceptDrop =
                            draggedItem &&
                            ((draggedItem.fromStatus === 'request' &&
                              fromStatus === 'pending') ||
                              (draggedItem.fromStatus === 'pending' &&
                                fromStatus === 'done'));

                          const getColumnIcon = () => {
                            if (fromStatus === 'request') {
                              return <Clock className="size-4 text-orange-500" />;
                            } else if (fromStatus === 'pending') {
                              return <Package className="size-4 text-blue-500" />;
                            } else {
                              return <CheckCircle2 className="size-4 text-green-500" />;
                            }
                          };

                          const getColumnBg = () => {
                            if (isDragOver && canAcceptDrop) {
                              return 'bg-blue-100 border-2 border-blue-400 border-dashed';
                            }
                            if (fromStatus === 'request') {
                              return 'bg-orange-50/50 border border-orange-200/50';
                            } else if (fromStatus === 'pending') {
                              return 'bg-blue-50/50 border border-blue-200/50';
                            } else {
                              return 'bg-green-50/50 border border-green-200/50';
                            }
                          };

                          return (
                            <div
                              className={`space-y-3 min-h-[120px] transition-all duration-200 rounded-xl p-4 ${getColumnBg()}`}
                              onDragOver={handleDragOver}
                              onDragLeave={handleDragLeave}
                              onDrop={handleDrop}
                            >
                              <div className="flex items-center gap-2 mb-2">
                                {getColumnIcon()}
                                <p className="text-sm font-semibold text-gray-700">
                                  {label}
                                </p>
                                {items && items.length > 0 && (
                                  <span className="ml-auto px-2 py-0.5 bg-white/70 rounded-full text-xs font-medium text-gray-600">
                                    {items.length}
                                  </span>
                                )}
                              </div>
                              {items && items.length > 0 ? (
                                items.map((item) => (
                                  <div
                                    key={item.id}
                                    draggable={
                                      fromStatus === 'request' ||
                                      fromStatus === 'pending'
                                    }
                                    onDragStart={(e) => handleDragStart(e, item)}
                                    onDragEnd={handleDragEnd}
                                    className={`bg-white border rounded-lg p-3.5 shadow-sm transition-all duration-200 ${
                                      fromStatus === 'request' ||
                                      fromStatus === 'pending'
                                        ? 'cursor-move hover:shadow-md hover:border-blue-300 hover:-translate-y-0.5 active:opacity-50'
                                        : 'hover:shadow-sm'
                                    } ${
                                      draggedItem?.item.id === item.id
                                        ? 'opacity-50 scale-95'
                                        : ''
                                    }`}
                                    onClick={() => {
                                      // Only allow click for Request -> Pending (opens modal)
                                      // Pending -> Done must be done via drag-and-drop only
                                      if (fromStatus === 'request') {
                                        handleMoveToPending(req.id, item);
                                      }
                                    }}
                                  >
                                    <div className="flex items-start gap-3 mb-2">
                                      <div className="p-1.5 bg-gray-100 rounded-md mt-0.5 flex-shrink-0">
                                        <Wrench className="size-3.5 text-gray-600" />
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="font-semibold text-gray-900 text-sm leading-tight">
                                          {item.name}
                                        </div>
                                      </div>
                                    </div>
                                    <div className="flex items-center justify-between mt-2 pt-2 border-t border-gray-100">
                                      <div className="text-xs font-medium text-gray-600">
                                        {item.requestAmount}{' '}
                                        <span className="text-gray-500">
                                          {item.unit}
                                        </span>
                                      </div>
                                      {fromStatus === 'done' && (
                                        <CheckCircle2 className="size-4 text-green-500" />
                                      )}
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <div className="text-center py-6">
                                  <p className="text-xs text-gray-400 italic">
                                    Bo&apos;sh
                                  </p>
                                </div>
                              )}
                            </div>
                          );
                        };

                        return (
                          <div className="grid grid-cols-3 gap-5">
                            {renderColumn('Request', groups.request, 'request')}
                            {renderColumn('Pending', groups.pending, 'pending')}
                            {renderColumn('Done', groups.done, 'done')}
                          </div>
                        );
                      })()}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>
      {/* Pagination footer */}
      <div className="border-t border-gray-200 bg-white/95 backdrop-blur-sm px-6 py-4 flex items-center justify-center shadow-sm">
        <TablePagination
          page={page}
          size={pageSize}
          total={totalCount}
          onPageChange={setPage}
          onSizeChange={setPageSize}
          sizeOptions={pageSizeOptions}
          showSizeSelector={true}
        />
      </div>

      {/* Move to Pending Modal */}
      <Dialog open={moveModalOpen} onOpenChange={setMoveModalOpen}>
        <DialogContent className="max-w-md rounded-2xl shadow-xl">
          <DialogHeader className="pb-4 border-b border-gray-200">
            <DialogTitle className="text-xl font-bold text-gray-900">
              Assign to Vendor
            </DialogTitle>
          </DialogHeader>

          {selectedMoveItem && (
            <div className="space-y-5 pt-4">
              {/* Item Info */}
              <div className="flex items-center gap-4 p-4 bg-gradient-to-br from-blue-50 to-blue-100/50 border border-blue-200/50 rounded-xl">
                <div className="p-2.5 bg-blue-200/50 rounded-lg">
                  <Wrench className="size-6 text-blue-600" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-gray-900 text-base">
                    {selectedMoveItem.item.name}
                  </div>
                  <div className="text-sm text-gray-600 mt-1">
                    Needed: <span className="font-medium">{selectedMoveItem.item.requestAmount}</span>{' '}
                    {selectedMoveItem.item.unit}
                  </div>
                </div>
              </div>

              {/* Vendor Selection */}
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2.5">
                  Vendor
                </label>
                <div className="flex items-center gap-2">
                  <Select
                    value={selectedVendorId?.toString() || ''}
                    onValueChange={(value) =>
                      setSelectedVendorId(Number(value))
                    }
                  >
                    <SelectTrigger className="flex-1 h-10 border-gray-300 focus:border-blue-400 focus:ring-blue-400">
                      <SelectValue placeholder="Choose a vendor" />
                    </SelectTrigger>
                    <SelectContent>
                      {vendors.map((vendor) => (
                        <SelectItem
                          key={vendor.id}
                          value={vendor.id.toString()}
                        >
                          {vendor.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    size="sm"
                    variant="outline"
                    className="gap-2 border-gray-300 hover:bg-gray-50"
                  >
                    <Plus className="size-4" />
                  </Button>
                </div>
              </div>

              {/* Quantity and Price */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2.5">
                    Given Quantity
                  </label>
                  <FormattedNumberInput
                    value={givenAmount}
                    onChange={(value) => setGivenAmount(value || 0)}
                    placeholder="0"
                    className="w-full h-10 border-gray-300 focus:border-blue-400 focus:ring-blue-400"
                    allowDecimals={true}
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2.5">
                    Unit Price
                  </label>
                  <FormattedNumberInput
                    value={unitPrice}
                    onChange={(value) => setUnitPrice(value || 0)}
                    placeholder="0"
                    className="w-full h-10 border-gray-300 focus:border-blue-400 focus:ring-blue-400"
                    allowDecimals={true}
                  />
                </div>
              </div>

              {/* Total Price */}
              <div className="flex items-center justify-between p-4 bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-200/50 rounded-xl">
                <span className="text-sm font-semibold text-gray-700">
                  Total Price
                </span>
                <span className="text-xl font-bold text-blue-700">
                  {formatCurrency(totalPrice)}
                </span>
              </div>

              {/* Action Buttons */}
              <div className="flex justify-end gap-3 pt-2 border-t border-gray-200">
                <Button
                  variant="outline"
                  onClick={() => setMoveModalOpen(false)}
                  disabled={moving}
                  className="px-6 border-gray-300 hover:bg-gray-50"
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleMoveToPendingConfirm}
                  disabled={
                    moving ||
                    !selectedVendorId ||
                    !givenAmount ||
                    !unitPrice
                  }
                  className="px-6 bg-[#635bff] hover:bg-[#5548e6] text-white shadow-md hover:shadow-lg transition-all"
                >
                  {moving ? 'Assigning...' : 'Confirm'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default ResourceBoardPage;


