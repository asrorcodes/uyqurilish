import { FormattedNumberInput } from '@/components/common/inputs/FormattedNumberInput';
import { Button } from '@/components/ui/button';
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
  Search,
  Settings2,
} from 'lucide-react';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { TablePagination } from '@/components/common/TablePagination';
import { useCounterpartiesRequest } from '../hooks/useCounterpartiesRequest';
import { useCounterpartiesRequestColumns } from '../hooks/useCounterpartiesRequestColumns';
import { useState, useMemo, useRef, useEffect } from 'react';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';
import { Input } from '@/components/ui/input';
import { getPermissionsFromStorage } from '@/shared/common/permissionApi';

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

const CounterpartiesRequest = () => {
  // Pagination states
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [searchText, setSearchText] = useState('');

  // Permission for requestmoneyfromcounterparties
  const [canRequestMoney, setCanRequestMoney] = useState<boolean>(false);
  const [canUpdateMoneyStatus, setCanUpdateMoneyStatus] =
    useState<boolean>(false);

  // Column visibility dialog
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  // Load permissions
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const res = getPermissionsFromStorage();
        const list = res?.data || [];
        // requestmoneyfromcounterparties permission ni topish
        const item = list.find(
          (p: any) => p?.name === 'requestmoneyfromcounterparties'
        );
        // requestmoneyfromcounterparties->permission->isRequestMoney
        const isRequestMoney = Boolean(item?.permission?.isRequestMoney);
        // requestmoneyfromcounterparties->permission->isUpdateMoneyStatus
        const isUpdateMoneyStatus = Boolean(
          item?.permission?.isUpdateMoneyStatus
        );
        setCanRequestMoney(isRequestMoney);
        setCanUpdateMoneyStatus(isUpdateMoneyStatus);
      } catch (e) {
        setCanRequestMoney(false);
        setCanUpdateMoneyStatus(false);
      }
    };
    loadPermissions();
  }, []);

  const {
    sources,
    loading,
    error,
    metadata,
    expandedSources,
    setExpandedSources,
    expandedContractors,
    setExpandedContractors,
    requestAmounts,
    setRequestAmounts,
    requestingMoney,
    loadingDetails,
    handleRequestMoney,
    loadSourceDetails,
    handleUpdateStatus,
    updatingStatus,
  } = useCounterpartiesRequest({
    page,
    size,
    status:
      selectedStatus && selectedStatus !== 'all' ? selectedStatus : undefined,
    search: searchText.trim() || '',
  });

  const toggleSource = (id: number) => {
    const isCurrentlyOpen = !!expandedSources[id];
    setExpandedSources((prev) => ({ ...prev, [id]: !prev[id] }));

    // Agar dropdown ochilayotgan bo'lsa va hali ma'lumotlar yuklanmagan bo'lsa
    if (!isCurrentlyOpen) {
      loadSourceDetails(id);
    }
  };

  const toggleContractor = (id: number) =>
    setExpandedContractors((prev) => ({ ...prev, [id]: !prev[id] }));

  const sourceTotal = (s: (typeof sources)[0]) => {
    if (s.total && s.total.length > 0) {
      return s.total[0].amount || 0;
    }
    return s.contractors.reduce((sum, c) => sum + c.totalGiven, 0);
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
    ],
    []
  );

  // Column visibility and ordering
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useCounterpartiesRequestColumns(headerColumns);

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
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-9 h-9"
            />
          </div>
          {/* Left: Page Size Selector + Status Filter */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">Саҳифа ҳажми:</span>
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

      {loading && sources.length === 0 ? (
        <div className="flex items-center justify-center p-8">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto mb-2"></div>
            <div className="text-gray-600 text-sm">Юкланмоқда...</div>
          </div>
        </div>
      ) : sources.length === 0 ? (
        <div className="flex items-center justify-center p-8">
          <div className="text-center text-gray-500 bg-gray-50 border border-gray-200 rounded-lg p-6 max-w-md">
            <div className="font-medium mb-1">Маълумот топилмади</div>
            <div className="text-sm">Ҳеч қандай сўров топилмади</div>
          </div>
        </div>
      ) : (
        <div
          className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-y-auto w-full"
          style={{ height: tableHeight }}
        >
          {/* Header */}
          <div className="grid grid-cols-12 bg-gradient-to-r from-green-500 to-green-600 text-white text-sm font-semibold w-full">
            {displayColumns.map((col) => {
              const colSpan =
                col.id === 'source' ||
                col.id === 'requestedDate' ||
                col.id === 'deliveryDate' ||
                col.id === 'givenDate'
                  ? 'col-span-2'
                  : 'col-span-1';
              const textAlign = col.id === 'total' ? 'text-right' : '';
              const borderRight =
                col.id === 'total' ? '' : 'border-r border-green-400';
              return (
                <div
                  key={col.id}
                  className={`${
                    col.id === 'number' ? 'w-[60px]' : colSpan
                  } px-1 py-1 ${borderRight} min-w-0 ${textAlign}`}
                >
                  {col.label}
                </div>
              );
            })}
          </div>

          {/* Sources (Level 1) */}
          <div className="divide-y divide-gray-100 w-full">
            {sources.map((source, idx) => {
              const isSourceOpen = !!expandedSources[source.id];
              const total = sourceTotal(source);
              const statusConfig = STATUS_CONFIG[source.status];

              return (
                <div
                  key={source.id}
                  className="bg-white hover:bg-gray-50 transition-colors w-full"
                >
                  {/* Source Header (Level 1) */}
                  <button
                    className="grid grid-cols-12 w-full text-left items-center hover:bg-green-50/50 transition-colors border-b border-gray-100"
                    onClick={() => toggleSource(source.id)}
                  >
                    {displayColumns.map((col, index) => {
                      const colSpan =
                        col.id === 'source' ||
                        col.id === 'requestedDate' ||
                        col.id === 'deliveryDate' ||
                        col.id === 'givenDate'
                          ? 'col-span-2'
                          : 'col-span-1';
                      const borderRight =
                        index === displayColumns.length - 1
                          ? ''
                          : 'border-r border-gray-200';

                      if (col.id === 'number') {
                        return (
                          <div
                            key={col.id}
                            className={`w-[60px] col-span-1 text-sm text-gray-700 ${borderRight} px-4 truncate min-w-0 font-medium`}
                          >
                            {idx + 1}
                          </div>
                        );
                      }

                      if (col.id === 'source') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} flex items-center gap-3 ${borderRight} min-w-0`}
                          >
                            <div className="text-green-500 flex items-center flex-shrink-0">
                              {isSourceOpen ? (
                                <ChevronDown className="size-5" />
                              ) : (
                                <ChevronRight className="size-5" />
                              )}
                            </div>
                            <span
                              className="font-medium text-gray-900 truncate min-w-0"
                              title={source.sourceName}
                            >
                              {source.sourceName}
                            </span>
                          </div>
                        );
                      }

                      if (col.id === 'requestedDate') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} text-sm text-gray-700 ${borderRight} px-4 truncate min-w-0`}
                          >
                            {formatDate(source.requestedDate)}
                          </div>
                        );
                      }

                      if (col.id === 'deliveryDate') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} text-sm text-gray-700 ${borderRight} px-4 truncate min-w-0`}
                          >
                            {formatDate(source.deliveryDate)}
                          </div>
                        );
                      }

                      if (col.id === 'givenDate') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} text-sm text-gray-700 ${borderRight} px-4 truncate min-w-0`}
                          >
                            {formatDate(source.givenDate || null)}
                          </div>
                        );
                      }

                      if (col.id === 'status') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} ${borderRight} px-4 min-w-0`}
                          >
                            <span
                              className={`inline-block px-2.5 py-1 text-xs font-medium rounded ${statusConfig.bg} ${statusConfig.color} ${statusConfig.border}`}
                            >
                              {source.status}
                            </span>
                          </div>
                        );
                      }

                      if (col.id === 'comment') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} text-xs text-gray-600 ${borderRight} px-4 truncate min-w-0`}
                            title={source.note || ''}
                          >
                            {source.note || '-'}
                          </div>
                        );
                      }

                      if (col.id === 'total') {
                        return (
                          <div
                            key={col.id}
                            className={`${colSpan} text-right font-semibold text-gray-900 px-4 truncate min-w-0`}
                          >
                            {formatCurrency(total)}
                          </div>
                        );
                      }

                      return null;
                    })}
                  </button>

                  {/* Contractors (Level 2) */}
                  {isSourceOpen && (
                    <div className="bg-gray-50">
                      {loadingDetails[source.id] ? (
                        <div className="flex items-center justify-center py-8">
                          <div className="text-center">
                            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-500 mx-auto mb-2"></div>
                            <div className="text-gray-600 text-sm">
                              Юкланмоқда...
                            </div>
                          </div>
                        </div>
                      ) : (
                        <>
                          {source.contractors.map((contractor) => {
                            const isContractorOpen =
                              !!expandedContractors[contractor.id];
                            const contractorKey = `${source.id}-${contractor.id}`;
                            // Qoldiq - finance -> rest (yoki hisoblab topamiz)
                            const defaultAmount =
                              contractor.restAmount ??
                              contractor.totalAmount - contractor.totalGiven;
                            const currentAmount =
                              requestAmounts[contractorKey] ?? defaultAmount;

                            return (
                              <div
                                key={contractor.id}
                                className="border-t border-gray-200"
                              >
                                {/* Contractor Header (Level 2) */}
                                <div
                                  className="grid grid-cols-7 w-full text-left items-center p-3 hover:bg-green-50/30 transition-colors border-b border-gray-100 bg-white cursor-pointer"
                                  onClick={() =>
                                    toggleContractor(contractor.id)
                                  }
                                >
                                  <div className="flex items-center gap-3 border-r border-gray-200 pr-4 min-w-0">
                                    <div className="text-green-600 flex items-center flex-shrink-0 ml-6">
                                      {isContractorOpen ? (
                                        <ChevronDown className="h-4 w-4" />
                                      ) : (
                                        <ChevronRight className="h-4 w-4" />
                                      )}
                                    </div>
                                    <span
                                      className="font-medium text-gray-800 truncate min-w-0 text-sm"
                                      title={contractor.contractorName}
                                    >
                                      {contractor.contractorName}
                                    </span>
                                  </div>
                                  <div className="text-xs text-gray-600 border-r border-gray-200 px-4 truncate min-w-0">
                                    Умумий:{' '}
                                    {formatCurrency(contractor.totalAmount)}
                                  </div>
                                  <div className="text-xs border-r border-gray-200 px-4 truncate min-w-0">
                                    <span className="bg-red-50 text-red-700 px-2 py-0.5 rounded text-xs font-medium">
                                      Қарз: {formatCurrency(defaultAmount)}
                                    </span>
                                  </div>
                                  <div className="text-xs border-r border-gray-200 px-4 truncate min-w-0">
                                    <span className="bg-blue-50 text-blue-700 px-2 py-0.5 rounded text-xs font-medium">
                                      Сўралган:{' '}
                                      {formatCurrency(
                                        contractor.requestAmount || 0
                                      )}
                                    </span>
                                  </div>
                                  <div className="text-xs border-r border-gray-200 px-4 truncate min-w-0">
                                    <span className="bg-green-50 text-green-700 px-2 py-0.5 rounded text-xs font-medium">
                                      Берилган:{' '}
                                      {formatCurrency(
                                        contractor.totalGiven || 0
                                      )}
                                    </span>
                                  </div>
                                  <div
                                    className="px-4 min-w-0"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    {(() => {
                                      // Agar lastRequest null bo'lsa (requestId undefined), hech narsa ko'rsatmaymiz
                                      if (
                                        !contractor.requestId ||
                                        contractor.status === undefined
                                      ) {
                                        return null;
                                      }

                                      // lastRequest mavjud bo'lsa, statusni ko'rsatamiz
                                      const currentStatus =
                                        contractor.status || 'PENDING';
                                      const statusUpper =
                                        String(currentStatus).toUpperCase();
                                      const isAccepted =
                                        statusUpper === 'ACCEPTED';
                                      const isRejected =
                                        statusUpper === 'REJECTED';

                                      const contractorKey = `${source.id}-${contractor.id}`;
                                      const isUpdating =
                                        updatingStatus[contractorKey];

                                      const statusConfig = {
                                        bg: isAccepted
                                          ? 'bg-green-50'
                                          : isRejected
                                          ? 'bg-red-50'
                                          : 'bg-amber-50',
                                        color: isAccepted
                                          ? 'text-green-700'
                                          : isRejected
                                          ? 'text-red-700'
                                          : 'text-amber-700',
                                        border: isAccepted
                                          ? 'border-green-200'
                                          : isRejected
                                          ? 'border-red-200'
                                          : 'border-amber-200',
                                      };

                                      // canUpdateMoneyStatus true bo'lsa, Select ko'rsatamiz
                                      if (canUpdateMoneyStatus) {
                                        // Request ID bor bo'lsa, Select ko'rsatamiz
                                        // Faqat ACCEPTED yoki REJECTED bo'lsa value ko'rsatamiz
                                        const selectValue = isAccepted
                                          ? 'ACCEPTED'
                                          : isRejected
                                          ? 'REJECTED'
                                          : '';

                                        return (
                                          <Select
                                            value={selectValue}
                                            onValueChange={(value) => {
                                              if (contractor.requestId) {
                                                handleUpdateStatus(
                                                  contractor.requestId,
                                                  value as
                                                    | 'ACCEPTED'
                                                    | 'REJECTED',
                                                  source.id,
                                                  contractor.id
                                                );
                                              }
                                            }}
                                            disabled={isUpdating}
                                          >
                                            <SelectTrigger
                                              className={`h-7 text-xs border-0 shadow-none ${statusConfig.bg} ${statusConfig.color} ${statusConfig.border} hover:opacity-80`}
                                            >
                                              <SelectValue>
                                                {isUpdating
                                                  ? '...'
                                                  : isAccepted
                                                  ? 'Tasdiqlandi'
                                                  : isRejected
                                                  ? 'Rad etildi'
                                                  : 'Tanlang'}
                                              </SelectValue>
                                            </SelectTrigger>
                                            <SelectContent>
                                              <SelectItem value="ACCEPTED">
                                                Тасдиқланди
                                              </SelectItem>
                                              <SelectItem value="REJECTED">
                                                Рад этилди
                                              </SelectItem>
                                            </SelectContent>
                                          </Select>
                                        );
                                      }

                                      // canUpdateMoneyStatus false bo'lsa, faqat badge ko'rsatamiz
                                      return (
                                        <span
                                          className={`inline-block px-2.5 py-1 text-xs font-medium rounded ${statusConfig.bg} ${statusConfig.color} ${statusConfig.border}`}
                                        >
                                          {isAccepted
                                            ? 'Tasdiqlandi'
                                            : isRejected
                                            ? 'Rad etildi'
                                            : 'Kutilmoqda'}
                                        </span>
                                      );
                                    })()}
                                  </div>
                                  <div
                                    className="col-span-1 text-right font-semibold text-gray-900 px-4 min-w-0"
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <div className="flex items-center gap-2 justify-end">
                                      <FormattedNumberInput
                                        value={currentAmount}
                                        onChange={(value) => {
                                          setRequestAmounts((prev) => ({
                                            ...prev,
                                            [contractorKey]: value,
                                          }));
                                        }}
                                        className="h-8 w-[130px] text-xs border-gray-300 focus:border-green-500 focus:ring-green-500"
                                        allowDecimals={true}
                                        emptyWhenZero={false}
                                        disabled={!canRequestMoney}
                                      />
                                      <Button
                                        className="h-8 text-xs px-3 bg-green-500 hover:bg-green-600 text-white border-0"
                                        size="sm"
                                        disabled={!canRequestMoney}
                                        onClick={() =>
                                          handleRequestMoney(
                                            source.id,
                                            contractor.id,
                                            contractorKey,
                                            contractor,
                                            currentAmount
                                          )
                                        }
                                      >
                                        {requestingMoney[contractorKey]
                                          ? '...'
                                          : "Pul so'rash"}
                                      </Button>
                                    </div>
                                  </div>
                                </div>

                                {/* Materials (Level 3) */}
                                {isContractorOpen && (
                                  <div className="p-4 bg-gray-50">
                                    <div className="flex items-center bg-white border border-gray-300 rounded-lg px-3 py-3 mb-2 font-medium text-xs text-gray-500 w-full">
                                      <div className="flex-[0.5] px-2 border-r border-gray-200 text-center">
                                        РАСМ
                                      </div>
                                      <div className="flex-[1] px-2 border-r border-gray-200">
                                        КОДИ
                                      </div>
                                      <div className="flex-[2] px-2 border-r border-gray-200">
                                        НОМИ
                                      </div>
                                      <div className="flex-[0.5] px-2 border-r border-gray-200 text-center">
                                        БИРЛИК
                                      </div>
                                      <div className="flex-[0.8] px-2 border-r border-gray-200 text-right">
                                        СЎРАЛДИ
                                      </div>
                                      <div className="flex-[0.8] px-2 border-r border-gray-200 text-right">
                                        БЕРИЛДИ
                                      </div>
                                      <div className="flex-[1] px-2 border-r border-gray-200 text-right">
                                        НАРХ
                                      </div>
                                      <div className="flex-[1] px-2 border-r border-gray-200 text-right">
                                        ЖАМИ
                                      </div>
                                      <div className="flex-[1] px-2">ИЗОҲ</div>
                                    </div>

                                    {contractor.materials.length === 0 ? (
                                      <div className="text-center py-6 text-gray-500 text-sm bg-white rounded-lg border border-gray-200">
                                        Материаллар топилмади
                                      </div>
                                    ) : (
                                      <div className="space-y-2">
                                        {contractor.materials.map(
                                          (material) => {
                                            const materialTotal =
                                              material.price *
                                              material.givenQty;

                                            return (
                                              <div
                                                key={material.id}
                                                className="flex items-center bg-white border border-gray-200 rounded-lg px-3 py-3 hover:border-green-300 transition-colors"
                                              >
                                                <div className="flex-[0.5] px-2 border-r border-gray-200 flex justify-center">
                                                  <div className="w-10 h-10 rounded bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center overflow-hidden">
                                                    {material.imageUrl ? (
                                                      <img
                                                        src={material.imageUrl}
                                                        alt={material.name}
                                                        className="w-full h-full object-cover"
                                                      />
                                                    ) : (
                                                      <Image className="h-5 w-5 text-gray-400" />
                                                    )}
                                                  </div>
                                                </div>

                                                <div className="flex-[1] px-2 border-r border-gray-200 font-mono text-sm text-gray-600 truncate">
                                                  {material.code}
                                                </div>

                                                <div
                                                  className="flex-[2] px-2 border-r border-gray-200 font-medium text-gray-900 truncate"
                                                  title={material.name}
                                                >
                                                  {material.name}
                                                </div>

                                                <div className="flex-[0.5] px-2 border-r border-gray-200 text-gray-700 uppercase text-xs text-center truncate">
                                                  {material.unit}
                                                </div>

                                                <div className="flex-[0.8] px-2 border-r border-gray-200 text-right tabular-nums text-gray-900 truncate">
                                                  {material.requestedQty}
                                                </div>

                                                <div className="flex-[0.8] px-2 border-r border-gray-200 text-right tabular-nums text-gray-900 truncate">
                                                  {material.givenQty}
                                                </div>

                                                <div className="flex-[1] px-2 border-r border-gray-200 text-right tabular-nums text-gray-900 truncate">
                                                  {material.price}
                                                </div>

                                                <div className="flex-[1] px-2 border-r border-gray-200 text-right tabular-nums font-semibold text-gray-900 truncate">
                                                  {formatCurrency(
                                                    materialTotal
                                                  )}
                                                </div>

                                                <div
                                                  className="flex-[1] px-2 text-xs text-gray-600 truncate"
                                                  title={material.note || '-'}
                                                >
                                                  {material.note || '-'}
                                                </div>
                                              </div>
                                            );
                                          }
                                        )}
                                      </div>
                                    )}
                                  </div>
                                )}
                              </div>
                            );
                          })}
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
          storageKey="counterparties-request-table-columns"
        />
      )}
    </div>
  );
};

export default CounterpartiesRequest;
