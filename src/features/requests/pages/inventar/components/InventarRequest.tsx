import { EditableCombobox } from '@/components/common/EditableCombobox';
import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';
import { Button } from '@/components/ui/button';
import { getPermissionsFromStorage } from '@/shared/common/permissionApi';
import { useEffect, useState, useMemo, startTransition, useRef } from 'react';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

import {
  ChevronDown,
  ChevronRight,
  Image,
  Save,
  Search,
  Settings2,
  Trash2,
} from 'lucide-react';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { TablePagination } from '@/components/common/TablePagination';
import { useInventarRequest } from '../hooks/useInventarRequest';
import { useInventarRequestColumns } from '../hooks/useInventarRequestColumns';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
import { Input } from '@/components/ui/input';

const formatCurrency = (value: number) =>
  new Intl.NumberFormat('uz-UZ').format(value);

const formatDate = (iso: string | null | undefined) => {
  if (!iso) return '-';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '-';
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}.${mm}.${yyyy}`;
};

const STATUS_CONFIG: Record<
  'Tasdiqlandi' | 'Rad etildi' | 'Kutilmoqda' | "Jo'natildi",
  { color: string; bg: string; border: string }
> = {
  Tasdiqlandi: {
    color: 'text-green-700',
    bg: 'bg-green-50',
    border: 'border-green-200',
  },
  'Rad etildi': {
    color: 'text-red-700',
    bg: 'bg-red-50',
    border: 'border-red-200',
  },
  Kutilmoqda: {
    color: 'text-amber-700',
    bg: 'bg-amber-50',
    border: 'border-amber-200',
  },
  "Jo'natildi": {
    color: 'text-blue-700',
    bg: 'bg-blue-50',
    border: 'border-blue-200',
  },
};

// Map requisitionStatus to display status
const mapRequisitionStatusToDisplayStatus = (
  requisitionStatus: string | null | undefined
): 'Tasdiqlandi' | 'Rad etildi' | 'Kutilmoqda' | "Jo'natildi" => {
  if (!requisitionStatus) return 'Kutilmoqda';
  const upper = requisitionStatus.toUpperCase();
  if (upper === 'ACCEPTED') return 'Tasdiqlandi';
  if (upper === 'REJECTED') return 'Rad etildi';
  if (upper === 'SEND') return "Jo'natildi";
  return 'Kutilmoqda';
};

const InventarRequest = () => {
  // Pagination states
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [search, setSearchText] = useState('');

  const {
    groups,
    loading,
    error,
    metadata,
    expanded,
    setExpanded,
    counterparties,
    savingStatus,
    savingAllItems,
    loadingDetails,
    handleSaveAllItems,
    handleStatusUpdate,
    updateItemField,
    loadGroupDetails,
    refetch,
  } = useInventarRequest({
    page,
    size,
    status:
      selectedStatus && selectedStatus !== 'all' ? selectedStatus : undefined,
    search: search.trim(),
  });

  // Permission-based editing (resourcerequest)
  const [canUpdateStatus, setCanUpdateStatus] = useState<boolean>(false);
  const [canMadeResources, setCanMadeResources] = useState<boolean>(false);
  const [canDelete, setCanDelete] = useState<boolean>(false);

  // Column visibility dialog
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const res = getPermissionsFromStorage();
        const list = res?.data || [];
        // resourcerequest permission ni topish
        const item = list.find((p: any) => p?.name === 'resourcerequest');
        // resourcerequest->permission->isUpdateStatus
        const isUpdateStatus = Boolean(item?.permission?.isUpdateStatus);
        // resourcerequest->permission->isMadeResources
        const isMadeResources = Boolean(item?.permission?.isMadeResources);
        // resourcerequest->permission->isDelete
        const isDelete = Boolean(item?.permission?.isDelete);
        setCanUpdateStatus(isUpdateStatus);
        setCanMadeResources(isMadeResources);
        setCanDelete(isDelete);
      } catch (e) {
        setCanUpdateStatus(false);
        setCanMadeResources(false);
        setCanDelete(false);
      }
    };
    loadPermissions();
  }, []);

  const toggle = (id: number) => {
    const isCurrentlyOpen = !!expanded[id];
    setExpanded((prev) => ({ ...prev, [id]: !prev[id] }));

    // Agar dropdown ochilayotgan bo'lsa va hali ma'lumotlar yuklanmagan bo'lsa
    if (!isCurrentlyOpen) {
      loadGroupDetails(id);
    }
  };

  const groupTotal = (g: (typeof groups)[0]) => {
    if (g.total && g.total.length > 0) {
      return g.total[0].amount || 0;
    }
    return g.items.reduce((sum, it) => sum + it.price * (it.givenQty || 0), 0);
  };

  // Header columns configuration
  const headerColumns = useMemo(
    () => [
      { id: 'number', label: 'НОМЕР', accessor: 'id' as any },
      { id: 'source', label: 'МАНБА', accessor: 'sourceName' as any },
      {
        id: 'requestedDate',
        label: 'СЎРАЛГАН САНА',
        accessor: 'requestedDate' as any,
      },
      {
        id: 'deliveryDate',
        label: 'ЕТКАЗИБ БЕРИШ',
        accessor: 'deliveryDate' as any,
      },
      { id: 'givenDate', label: 'БЕРИЛГАН САНА', accessor: 'givenDate' as any },
      { id: 'status', label: 'СТАТУС', accessor: 'status' as any },
      { id: 'comment', label: 'ИЗОҲ', accessor: 'note' as any },
      { id: 'total', label: 'ЖАМИ', accessor: 'total' as any },
      { id: 'actions', label: 'Actions', accessor: 'actions' as any },
    ],
    []
  );

  // Column visibility and ordering
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useInventarRequestColumns(headerColumns);

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 40,
    }
  );

  // Display columns in correct order
  const displayColumns = useMemo(() => {
    return columnOrder
      .map((colId) => headerColumns.find((col) => col.id === colId))
      .filter(
        (col) => col && visibleColumns.includes(col.id)
      ) as typeof headerColumns;
  }, [columnOrder, visibleColumns, headerColumns]);

  if (error) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center text-red-600 bg-red-50 border border-red-200 rounded-lg p-4 max-w-md">
          <div className="font-medium mb-1">Хатолик</div>
          <div className="text-sm">{error}</div>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Top Bar: Page Size, Pagination, Settings */}
      <div
        ref={filtersRef}
        className="bg-white border-b shadow-sm py-1 px-2 sticky top-0 z-10"
      >
        <div className="flex justify-start items-center gap-2">
          <div className="min-w-[150px] relative col-span-2">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={16}
            />
            <Input
              placeholder="Қидириш..."
              value={search}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          {/* Left: Page Size Selector + Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Саҳифа ҳажми:</span>
            <Select
              value={selectedStatus}
              onValueChange={(value) => {
                setSelectedStatus(value);
                setPage(0); // Reset to first page when filter changes
              }}
            >
              <SelectTrigger className="w-[180px] h-9">
                <SelectValue placeholder="Статус" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Барча статус</SelectItem>
                <SelectItem value="PENDING">Kutilmoqda</SelectItem>
                <SelectItem value="SEND">Jo'natildi</SelectItem>
                <SelectItem value="ACCEPTED">Tasdiqlandi</SelectItem>
                <SelectItem value="REJECTED">Rad etildi</SelectItem>
              </SelectContent>
            </Select>

            <Select
              value={String(size)}
              onValueChange={(val) => {
                setSize(Number(val));
                setPage(0); // Reset to first page when size changes
              }}
            >
              <SelectTrigger className="h-9 w-24">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="10">10</SelectItem>
                <SelectItem value="20">20</SelectItem>
                <SelectItem value="50">50</SelectItem>
                <SelectItem value="100">100</SelectItem>
              </SelectContent>
            </Select>

            {/* Pagination */}
            {metadata.total > 0 && (
              <TablePagination
                page={page}
                size={size}
                total={metadata.total}
                onPageChange={setPage}
                onSizeChange={(newSize) => {
                  setSize(newSize);
                  setPage(0);
                }}
                showSizeSelector={false}
              />
            )}
          </div>

          {/* Right: Settings Button */}
          <Button
            variant="outline"
            size="sm"
            onClick={() => setColumnVisibilityDialogOpen(true)}
            className="h-9 flex items-center gap-2"
          >
            <Settings2 size={16} />
            Устунлар
          </Button>
        </div>
      </div>

      {loading && groups.length === 0 ? (
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto mb-2"></div>
            <div className="text-gray-600 text-sm">Юкланмоқда...</div>
          </div>
        </div>
      ) : groups.length === 0 ? (
        <div className="flex items-center justify-center p-8">
          <div className="text-center text-gray-500 bg-gray-50 border border-gray-200 rounded-lg p-6 max-w-md">
            <div className="font-medium mb-1">Маълумот топилмади</div>
            <div className="text-sm">Ҳеч қандай сўров топилмади</div>
          </div>
        </div>
      ) : (
        <div
          className="rounded-xl shadow-sm border border-gray-200 overflow-y-auto w-full"
          style={{ height: tableHeight }}
        >
          {/* Header */}
          <div className="flex bg-gradient-to-r from-orange-500 to-orange-600 text-white text-sm font-semibold w-full">
            {displayColumns.map((col) => {
              const colSpan =
                col.id === 'source'
                  ? 'flex-[2]'
                  : col.id === 'total'
                  ? 'flex-[2]'
                  : 'flex-1';
              const textAlign = col.id === 'total' ? 'text-right' : 'text-left';
              return (
                <div
                  key={col.id}
                  className={`${
                    col.id === 'number' ? 'w-[60px]' : colSpan
                  } px-1 py-1 border-r border-orange-400 min-w-0 last:border-r-0 ${textAlign}`}
                >
                  {col.label}
                </div>
              );
            })}
          </div>
          {/* Groups */}
          <div className="divide-y divide-gray-100 w-full">
            {groups.map((g, idx) => {
              const isOpen = !!expanded[g.id];
              const total = groupTotal(g);
              // GET dan kelgan requisitionStatus ning default qiymatini ko'rsatish
              const requisitionStatus = g.requisitionStatus || '';
              const displayStatus =
                mapRequisitionStatusToDisplayStatus(requisitionStatus);
              const statusConfig = STATUS_CONFIG[displayStatus];

              return (
                <div
                  key={g.id}
                  className="bg-white hover:bg-gray-50 transition-colors w-full"
                >
                  {/* Group Header */}
                  <div
                    className="flex w-full text-left items-center hover:bg-orange-50/50 transition-colors border-b border-gray-100 cursor-pointer"
                    onClick={() => toggle(g.id)}
                  >
                    {displayColumns.map((col) => {
                      const colSpan =
                        col.id === 'source'
                          ? 'flex-[2]'
                          : col.id === 'total'
                          ? 'flex-[2]'
                          : 'flex-1';

                      if (col.id === 'number') {
                        return (
                          <div
                            key={col.id}
                            className={`w-[60px] text-sm text-gray-700 border-r border-gray-200 px-1 truncate min-w-0 font-medium`}
                          >
                            {idx + 1}
                          </div>
                        );
                      }

                      if (col.id === 'source') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} flex items-center gap-3 border-r border-gray-200 pr-4 min-w-0`}
                          >
                            <div className="text-orange-500 flex items-center flex-shrink-0">
                              {isOpen ? (
                                <ChevronDown className="size-5" />
                              ) : (
                                <ChevronRight className="size-5" />
                              )}
                            </div>
                            <span
                              className="font-medium text-gray-900 truncate min-w-0"
                              title={g.sourceName}
                            >
                              {g.sourceName}
                            </span>
                          </div>
                        );
                      }

                      if (col.id === 'requestedDate') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0`}
                          >
                            {formatDate(g.requestedDate)}
                          </div>
                        );
                      }

                      if (col.id === 'deliveryDate') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0`}
                          >
                            {formatDate(g.deliveryDate)}
                          </div>
                        );
                      }

                      if (col.id === 'givenDate') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} text-sm text-gray-700 border-r border-gray-200 px-4 truncate min-w-0`}
                          >
                            {formatDate(g.givenDate || null)}
                          </div>
                        );
                      }

                      if (col.id === 'status') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} border-r border-gray-200 px-4 min-w-0`}
                            onClick={(e) => e.stopPropagation()}
                          >
                            {(() => {
                              // Agar canUpdateStatus true bo'lsa, status'ni o'zgartirish mumkin
                              const statusEditable = canUpdateStatus;

                              if (statusEditable) {
                                return (
                                  <Select
                                    value={displayStatus}
                                    onValueChange={(val) =>
                                      handleStatusUpdate(
                                        g.id,
                                        val as typeof g.status
                                      )
                                    }
                                    disabled={savingStatus[g.id]}
                                  >
                                    <SelectTrigger
                                      className={`h-7 px-2.5 text-xs font-medium ${statusConfig.bg} ${statusConfig.color} ${statusConfig.border} border-0`}
                                    >
                                      <SelectValue
                                        placeholder={displayStatus}
                                      />
                                    </SelectTrigger>
                                    <SelectContent>
                                      <SelectItem value="Kutilmoqda">
                                        Kutilmoqda
                                      </SelectItem>
                                      <SelectItem value="Jo'natildi">
                                        Jo'natildi
                                      </SelectItem>
                                      <SelectItem value="Tasdiqlandi">
                                        Tasdiqlandi
                                      </SelectItem>
                                      <SelectItem value="Rad etildi">
                                        Rad etildi
                                      </SelectItem>
                                    </SelectContent>
                                  </Select>
                                );
                              }
                              // Default: GET dan kelgan requisitionStatus ning qiymatini ko'rsatish
                              return (
                                <span
                                  className={`inline-block px-2.5 py-1 text-xs font-medium rounded ${statusConfig.bg} ${statusConfig.color} ${statusConfig.border}`}
                                >
                                  {displayStatus}
                                </span>
                              );
                            })()}
                          </div>
                        );
                      }

                      if (col.id === 'comment') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} text-xs text-gray-600 border-r border-gray-200 px-4 truncate min-w-0`}
                            title={g.note || ''}
                          >
                            {g.note || '-'}
                          </div>
                        );
                      }

                      if (col.id === 'total') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} text-right font-semibold text-gray-900 px-4 truncate min-w-0 border-r border-gray-200`}
                          >
                            {formatCurrency(total)}
                          </div>
                        );
                      }

                      if (col.id === 'actions') {
                        return (
                          <div
                            key={col.id}
                            className="flex-1 border-r-0 px-4 min-w-0 flex items-center justify-center"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {canDelete && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={async () => {
                                  if (
                                    window.confirm(
                                      'Ишончингиз комилми? Ушбу сўров ўчирилади.'
                                    )
                                  ) {
                                    try {
                                      const { deleteRequisition } =
                                        await import(
                                          '../api/inventarRequestApi'
                                        );
                                      await deleteRequisition(g.id);
                                      refetch();
                                    } catch (error: any) {
                                      console.error('Delete error:', error);
                                      alert(
                                        error?.response?.data?.message ||
                                          error.message ||
                                          'Ўчиришда хатолик'
                                      );
                                    }
                                  }
                                }}
                                className="h-7 w-7 p-0 text-red-600 hover:text-red-700 hover:bg-red-50"
                              >
                                <Trash2 size={16} />
                              </Button>
                            )}
                          </div>
                        );
                      }

                      return null;
                    })}
                  </div>

                  {/* Expanded Content */}
                  {isOpen && (
                    <div className="p-4 bg-gray-50 w-full">
                      {loadingDetails[g.id] ? (
                        <div className="flex items-center justify-center py-8">
                          <div className="text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-500 mx-auto mb-2"></div>
                            <div className="text-gray-600 text-sm">
                              Юкланмоқда...
                            </div>
                          </div>
                        </div>
                      ) : (
                        <>
                          {/* Items Table Header */}
                          <div className="flex items-center bg-white border border-gray-300 rounded-lg px-3 py-3 mb-2 font-medium text-xs text-gray-500 w-full">
                            <div className="flex-[0.5] px-2 border-r border-gray-200 text-center">
                              РАСМ{' '}
                            </div>
                            <div className="flex-[1] px-2 border-r border-gray-200">
                              КОДИ
                            </div>
                            <div className="flex-[1.5] px-2 border-r border-gray-200">
                              НОМИ
                            </div>
                            <div className="flex-[0.5] px-2 border-r border-gray-200 text-center">
                              БИРЛИК
                            </div>
                            <div className="flex-[1] px-2 border-r border-gray-200 text-right">
                              СЎРАЛДИ
                            </div>
                            <div className="flex-[1] px-2 border-r border-gray-200 text-right">
                              БЕРИЛДИ
                            </div>
                            <div className="flex-[1] px-2 border-r border-gray-200 text-right">
                              НАРХ
                            </div>
                            <div className="flex-[1.5] px-2 border-r border-gray-200 text-right">
                              ЖАМИ
                            </div>
                            <div className="flex-[1.5] px-2 border-r border-gray-200">
                              КОНТРАГЕНТ
                            </div>
                            <div className="flex-[1] px-2">ИЗОҲ</div>
                          </div>

                          {g.items.length === 0 ? (
                            <div className="text-center py-6 text-gray-500 text-sm bg-white rounded-lg border border-gray-200 w-full">
                              Материаллар топилмади
                            </div>
                          ) : (
                            <>
                              {/* Permission + Status: items faqat resourcerequest->permission->isMadeResources true bo'lsa editable */}
                              {(() => {
                                const isItemsEditable = canMadeResources;

                                // Validation: kamida 1 ta item uchun БЕРИЛДИ, НАРХ va КОНТРАГЕНТ to'ldirilgan bo'lishi kerak
                                const hasAtLeastOneValidItem = g.items.some(
                                  (it) => {
                                    const hasGivenQty =
                                      (it.givenQty || it.requestedQty || 0) > 0;
                                    const hasPrice = (it.price || 0) > 0;
                                    const hasContractor =
                                      it.contractor &&
                                      it.contractor.trim() !== '';
                                    return (
                                      hasGivenQty && hasPrice && hasContractor
                                    );
                                  }
                                );

                                return (
                                  <>
                                    <div className="space-y-2 w-full">
                                      {g.items.map((it) => {
                                        // ЖАМИ ni real-time hisoblash - price yoki givenQty o'zgarganda avtomatik yangilanadi
                                        // Status "Kutilmoqda" bo'lsa va givenQty 0 yoki bo'sh bo'lsa, requestedQty ni default qilib qo'yamiz
                                        const requisitionStatusUpper =
                                          g.requisitionStatus?.toUpperCase() ||
                                          '';
                                        const isPending =
                                          requisitionStatusUpper === 'PENDING';
                                        // Agar status "Kutilmoqda" bo'lsa va givenQty null, undefined yoki 0 bo'lsa, requestedQty ni ishlatamiz
                                        const effectiveGivenQty =
                                          isPending &&
                                          (it.givenQty === null ||
                                            it.givenQty === undefined ||
                                            it.givenQty === 0)
                                            ? 0
                                            : it.givenQty ??
                                              it.requestedQty ??
                                              0;
                                        const totalRow =
                                          (it.price || 0) * effectiveGivenQty;
                                        const groupCounterparties =
                                          counterparties[g.id] || [];
                                        const contractorOptions =
                                          groupCounterparties.map((cp) => ({
                                            label: cp.name,
                                            value:
                                              cp.id > 0
                                                ? String(cp.id)
                                                : cp.name,
                                          }));
                                        const selectedContractorValue =
                                          it.contractorId && it.contractorId > 0
                                            ? String(it.contractorId)
                                            : it.contractor || '';

                                        return (
                                          <div
                                            key={it.id}
                                            className="flex items-center bg-white border border-gray-200 rounded-lg px-3 py-3 hover:border-orange-300 transition-colors w-full"
                                          >
                                            {/* Image */}
                                            <div className="flex-[0.5] px-2 border-r border-gray-200 flex justify-center">
                                              <div className="w-10 h-10 rounded bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center overflow-hidden flex-shrink-0">
                                                {it.imageUrl ? (
                                                  <img
                                                    src={it.imageUrl}
                                                    alt={it.name}
                                                    className="w-full h-full object-cover"
                                                  />
                                                ) : (
                                                  <Image className="h-5 w-5 text-gray-400" />
                                                )}
                                              </div>
                                            </div>
                                            {/* Code */}
                                            <div
                                              className="flex-[1] px-2 border-r border-gray-200 font-mono text-sm text-gray-600 truncate min-w-0"
                                              title={it.code}
                                            >
                                              {it.code}
                                            </div>
                                            {/* Name */}
                                            <div
                                              className="flex-[1.5] px-2 border-r border-gray-200 font-medium text-gray-900 truncate min-w-0"
                                              title={it.name}
                                            >
                                              {it.name}
                                            </div>
                                            {/* Unit */}
                                            <div
                                              className="flex-[0.5] px-2 border-r border-gray-200 text-gray-700 uppercase text-xs text-center truncate min-w-0"
                                              title={it.unit}
                                            >
                                              {it.unit}
                                            </div>
                                            {/* Requested Quantity */}
                                            <div
                                              className="flex-[1] px-2 border-r border-gray-200 text-right tabular-nums text-gray-900 truncate min-w-0"
                                              title={it.requestedQty.toString()}
                                            >
                                              {it.requestedQty}
                                            </div>
                                            {/* Given Quantity */}
                                            <div
                                              className="flex-[1] px-2 border-r border-gray-200 min-w-0"
                                              title={
                                                effectiveGivenQty?.toString() ||
                                                '0'
                                              }
                                            >
                                              <FormattedNumberInput
                                                value={effectiveGivenQty}
                                                onChange={(val) => {
                                                  startTransition(() => {
                                                    updateItemField(
                                                      g.id,
                                                      it.id,
                                                      'givenQty',
                                                      val
                                                    );
                                                  });
                                                }}
                                                className="h-8 text-sm border-gray-300 focus:border-orange-500 focus:ring-orange-500 w-full"
                                                allowDecimals={true}
                                                emptyWhenZero={true}
                                                disabled={!isItemsEditable}
                                              />
                                            </div>
                                            {/* Price */}
                                            <div
                                              className="flex-[1] px-2 border-r border-gray-200 min-w-0"
                                              title={it.price?.toString()}
                                            >
                                              <FormattedNumberInput
                                                value={it.price}
                                                onChange={(val) => {
                                                  startTransition(() => {
                                                    updateItemField(
                                                      g.id,
                                                      it.id,
                                                      'price',
                                                      val
                                                    );
                                                  });
                                                }}
                                                className="h-8 text-sm border-gray-300 focus:border-orange-500 focus:ring-orange-500 w-full"
                                                allowDecimals={true}
                                                emptyWhenZero={true}
                                                disabled={!isItemsEditable}
                                              />
                                            </div>
                                            {/* Total */}
                                            <div
                                              className="flex-[1.5] px-2 border-r border-gray-200 text-right tabular-nums font-semibold text-gray-900 truncate min-w-0"
                                              title={formatCurrency(totalRow)}
                                            >
                                              {formatCurrency(totalRow)}
                                            </div>
                                            {/* Contractor */}
                                            <div
                                              className="flex-[1.5] px-2 border-r border-gray-200 min-w-0"
                                              title={it.contractor}
                                            >
                                              <EditableCombobox
                                                value={selectedContractorValue}
                                                options={contractorOptions}
                                                onChange={(val) => {
                                                  const selectedCpById =
                                                    groupCounterparties.find(
                                                      (cp) =>
                                                        String(cp.id) === val
                                                    );
                                                  const selectedCpByName =
                                                    groupCounterparties.find(
                                                      (cp) => cp.name === val
                                                    );
                                                  const selectedCp =
                                                    selectedCpById ||
                                                    selectedCpByName;

                                                  if (
                                                    selectedCp &&
                                                    selectedCp.id > 0
                                                  ) {
                                                    updateItemField(
                                                      g.id,
                                                      it.id,
                                                      'contractor',
                                                      selectedCp.name
                                                    );
                                                    updateItemField(
                                                      g.id,
                                                      it.id,
                                                      'contractorId',
                                                      selectedCp.id
                                                    );
                                                  } else {
                                                    updateItemField(
                                                      g.id,
                                                      it.id,
                                                      'contractor',
                                                      val
                                                    );
                                                    updateItemField(
                                                      g.id,
                                                      it.id,
                                                      'contractorId',
                                                      null
                                                    );
                                                  }
                                                }}
                                                placeholder="Танланг..."
                                                searchPlaceholder="Қидириш..."
                                                emptyMessage="Натижа топилмади"
                                                allowCustomValue={true}
                                                disabled={!isItemsEditable}
                                              />
                                            </div>
                                            {/* Note */}
                                            <div
                                              className="flex-[1] px-2 text-xs text-gray-600 truncate min-w-0"
                                              title={it.note || '-'}
                                            >
                                              {it.note || '-'}
                                            </div>
                                          </div>
                                        );
                                      })}
                                    </div>

                                    {/* Yagona Jo'natish tugmasi */}
                                    <div className="mt-4 flex justify-end">
                                      <Button
                                        onClick={() => handleSaveAllItems(g.id)}
                                        disabled={
                                          savingAllItems[g.id] ||
                                          !isItemsEditable ||
                                          !hasAtLeastOneValidItem
                                        }
                                        className="h-9 px-6 bg-orange-500 hover:bg-orange-600 text-white border-0 disabled:opacity-50 disabled:cursor-not-allowed"
                                        size="sm"
                                      >
                                        {savingAllItems[g.id] ? (
                                          <>
                                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                                            Жўнатилмоқда...
                                          </>
                                        ) : (
                                          <>
                                            <Save className="h-4 w-4 mr-2" />
                                            Жўнатиш
                                          </>
                                        )}
                                      </Button>
                                    </div>
                                  </>
                                );
                              })()}
                            </>
                          )}
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Column Visibility Dialog */}
      {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={columnVisibilityDialogOpen}
          onOpenChange={setColumnVisibilityDialogOpen}
          columns={headerColumns as any}
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey="inventar-request-table-columns"
        />
      )}
    </div>
  );
};

export default InventarRequest;
