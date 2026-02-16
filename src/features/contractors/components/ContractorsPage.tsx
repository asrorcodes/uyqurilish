import {
  Plus,
  Search,
  ChevronDown,
  ChevronRight,
  Edit,
  Eye,
  Trash2,
  Settings2,
  GripVertical,
} from 'lucide-react';
import { useState, useMemo, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { useContractors } from '../hooks/useContractors';
import { useContractorsColumns } from '../hooks/useContractorsColumns';
import { useMoneyTypesQuery } from '@/features/employees/hooks/useEmployees';
import { useAppToast } from '@/components/common/Toast';
import { PhoneNumberInput } from '@/components/common/inputs/PhoneNumberInput';
import FormattedNumberInput from '@/components/common/inputs/FormattedNumberInput';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { getCounterPartyItems } from '../api/contractorsApi';
import type {
  CounterPartyItem,
  CounterPartyItemDetail,
} from '../api/contractorsApi';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';

const ContractorsPage = () => {
  const toast = useAppToast();
  const [page] = useState(0);
  const [size] = useState(20);

  const {
    contractors,
    loading,
    error,
    createContractor,
    updateContractor,
    deleteContractor,
  } = useContractors({
    page,
    size,
  });

  const { data: moneyTypes = [] } = useMoneyTypesQuery();

  // Format phone number for display: +998XXXXXXXXX -> +998 (XX) XXX-XX-XX
  const formatPhoneDisplay = (phone: string): string => {
    if (!phone) return '';
    const digits = phone.replace(/\D/g, '');
    if (digits.length < 4) return phone;

    let digitsAfter998 = digits;
    if (digits.startsWith('998')) {
      digitsAfter998 = digits.slice(3);
    }

    if (digitsAfter998.length === 0) return '+998 ';

    let formatted = '+998 ';

    if (digitsAfter998.length > 0) {
      formatted += '(' + digitsAfter998.slice(0, 2);
    }
    if (digitsAfter998.length >= 2) {
      formatted += ') ';
    }
    if (digitsAfter998.length > 2) {
      formatted += digitsAfter998.slice(2, 5);
    }
    if (digitsAfter998.length >= 5) {
      formatted += '-';
    }
    if (digitsAfter998.length > 5) {
      formatted += digitsAfter998.slice(5, 7);
    }
    if (digitsAfter998.length >= 7) {
      formatted += '-';
    }
    if (digitsAfter998.length > 7) {
      formatted += digitsAfter998.slice(7, 9);
    }

    return formatted;
  };

  const [expandedRows, setExpandedRows] = useState<number[]>([]);
  const [searchText, setSearchText] = useState('');
  const [createModalOpen, setCreateModalOpen] = useState(false);
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingContractor, setEditingContractor] =
    useState<CounterPartyItem | null>(null);
  const [viewModalOpen, setViewModalOpen] = useState(false);
  const [viewingContractor, setViewingContractor] =
    useState<CounterPartyItem | null>(null);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [contractorToDelete, setContractorToDelete] =
    useState<CounterPartyItem | null>(null);
  const [itemsData, setItemsData] = useState<
    Record<number, CounterPartyItemDetail[]>
  >({});
  const [loadingItems, setLoadingItems] = useState<Record<number, boolean>>({});
  const [expandedItems, setExpandedItems] = useState<Set<string>>(new Set()); // Format: "contractorId-itemIndex"
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  // Column resizing
  const tableRef = useRef<HTMLTableElement>(null);
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>({});
  const [resizing, setResizing] = useState<{
    columnId: string;
    startX: number;
    startWidth: number;
  } | null>(null);

  // Form states
  const [formData, setFormData] = useState({
    name: '',
    responsiblePerson: '',
    phone: '',
    address: '',
    email: '',
    debitAmount: 0, // FormattedNumberInput uchun number
    moneyTypeId: '',
    creditAmount: '',
    tin: '',
    oked: '',
    mfi: '',
    accountNumber: '',
  });

  const toggleRow = async (id: number) => {
    const isExpanded = expandedRows.includes(id);

    if (isExpanded) {
      // Collapse - remove from expanded rows
      setExpandedRows((prev) => prev.filter((rowId) => rowId !== id));
    } else {
      // Expand - add to expanded rows and fetch items
      setExpandedRows((prev) => [...prev, id]);

      // If items not loaded yet, fetch them
      if (!itemsData[id]) {
        setLoadingItems((prev) => ({ ...prev, [id]: true }));
        try {
          const response = await getCounterPartyItems(id);
          setItemsData((prev) => ({ ...prev, [id]: response.data || [] }));
        } catch (err: any) {
          console.error('Error fetching items:', err);
          toast.error('Хатолик', 'Маълумотларни юклашда хатолик');
          setItemsData((prev) => ({ ...prev, [id]: [] }));
        } finally {
          setLoadingItems((prev) => ({ ...prev, [id]: false }));
        }
      }
    }
  };

  const handleCreateContractor = () => {
    setCreateModalOpen(true);
  };

  const handleEditContractor = (contractor: CounterPartyItem) => {
    setEditingContractor(contractor);
    setFormData({
      name: contractor.name || '',
      responsiblePerson: contractor.responsiblePerson || '',
      phone: contractor.phone || '',
      address: contractor.address || '',
      email: contractor.email || '',
      debitAmount: contractor.debit || 0,
      moneyTypeId: contractor.moneyTypeId ? String(contractor.moneyTypeId) : '',
      creditAmount: contractor.credit ? String(contractor.credit) : '',
      tin: contractor.tin || '',
      oked: contractor.oked || '',
      mfi: contractor.mfi || '',
      accountNumber: contractor.accountNumber || '',
    });
    setEditModalOpen(true);
  };

  const handleViewContractor = (contractor: CounterPartyItem) => {
    setViewingContractor(contractor);
    setViewModalOpen(true);
  };

  const handleDeleteContractor = (contractor: CounterPartyItem) => {
    setContractorToDelete(contractor);
    setDeleteDialogOpen(true);
  };

  const confirmDelete = async () => {
    if (!contractorToDelete) return;

    const result = await deleteContractor(contractorToDelete.id);
    if (result.success) {
      toast.success('Муваффақиятли', 'Контрагент ўчирилди');
      setDeleteDialogOpen(false);
      setContractorToDelete(null);
    } else {
      toast.error('Хатолик', result.error || 'Контрагент ўчиришда хатолик');
    }
  };

  const handleSaveContractor = async () => {
    // Validation - Faqat 3 ta maydon majburiy
    if (!formData.name.trim()) {
      toast.error('Хатолик', 'Компания номи киритилиши керак');
      return;
    }
    if (!formData.responsiblePerson.trim()) {
      toast.error('Хатолик', 'Жавобгар шахс киритилиши керак');
      return;
    }
    if (!formData.phone.trim()) {
      toast.error('Хатолик', 'Телефон рақами киритилиши керак');
      return;
    }

    // Qolgan maydonlar optional - bo'sh bo'lsa null yuboriladi
    const data = {
      name: formData.name.trim(),
      responsiblePerson: formData.responsiblePerson.trim(),
      phone: formData.phone.trim(),
      address: formData.address.trim() || null,
      email: formData.email.trim() || null,
      debit: formData.debitAmount || null,
      moneyTypeId: formData.moneyTypeId ? parseInt(formData.moneyTypeId) : null,
      credit: formData.creditAmount.trim()
        ? parseFloat(formData.creditAmount)
        : null,
      tin: formData.tin.trim() || null,
      oked: formData.oked.trim() || null,
      mfi: formData.mfi.trim() || null,
      accountNumber: formData.accountNumber.trim() || null,
    };

    const result = editingContractor
      ? await updateContractor(editingContractor.id, data)
      : await createContractor(data);

    if (result.success) {
      toast.success(
        'Муваффақиятли',
        editingContractor ? 'Контрагент янгиланди' : 'Контрагент қўшилди'
      );
      setCreateModalOpen(false);
      setEditModalOpen(false);
      setEditingContractor(null);
      // Reset form
      setFormData({
        name: '',
        responsiblePerson: '',
        phone: '',
        address: '',
        email: '',
        debitAmount: 0,
        moneyTypeId: '',
        creditAmount: '',
        tin: '',
        oked: '',
        mfi: '',
        accountNumber: '',
      });
    } else {
      toast.error(
        'Хатолик',
        result.error ||
          (editingContractor
            ? 'Контрагент янгилашда хатолик'
            : 'Контрагент қўшишда хатолик')
      );
    }
  };

  const filteredContractors = useMemo(() => {
    if (!searchText.trim()) return contractors;
    return contractors.filter(
      (contractor) =>
        contractor.name?.toLowerCase().includes(searchText.toLowerCase()) ||
        contractor.responsiblePerson
          ?.toLowerCase()
          .includes(searchText.toLowerCase()) ||
        contractor.phone?.includes(searchText)
    );
  }, [contractors, searchText]);

  const moneyTypeOptions = moneyTypes.map((mt) => ({
    label: `${mt.code}${mt.name ? ` - ${mt.name}` : ''}`,
    value: String(mt.id),
  }));

  // Table columns configuration
  const tableColumns = useMemo(
    () => [
      {
        id: 'name',
        label: 'KOMPANIYA NOMI',
        accessor: 'name' as any,
        width: 200,
      },
      {
        id: 'responsiblePerson',
        label: 'ALOQA SHAXSI',
        accessor: 'responsiblePerson' as any,
        width: 150,
      },
      { id: 'phone', label: 'TELEFON', accessor: 'phone' as any, width: 150 },
      {
        id: 'address',
        label: 'MANZIL',
        accessor: 'address' as any,
        width: 200,
      },
      { id: 'debit', label: 'DEBIT', accessor: 'debit' as any, width: 120 },
      { id: 'credit', label: 'KREDIT', accessor: 'credit' as any, width: 120 },
      { id: 'actions', label: 'AMALLAR', accessor: 'id' as any, width: 150 },
    ],
    []
  );

  // Column visibility and ordering
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useContractorsColumns(tableColumns);

  // Display columns in correct order
  const displayColumns = useMemo(() => {
    return columnOrder
      .map((colId) => tableColumns.find((col) => col.id === colId))
      .filter(
        (col) => col && visibleColumns.includes(col.id)
      ) as typeof tableColumns;
  }, [columnOrder, visibleColumns, tableColumns]);

  // Load column widths from localStorage
  useEffect(() => {
    try {
      const savedWidths = localStorage.getItem('contractors-table-widths');
      if (savedWidths) {
        setColumnWidths(JSON.parse(savedWidths));
      }
    } catch (error) {
      console.error('Error loading column widths:', error);
    }
  }, []);

  // Handle resize start
  const handleResizeStart = (e: React.MouseEvent, columnId: string) => {
    e.preventDefault();
    e.stopPropagation();

    const th = (e.target as HTMLElement).closest('th');
    if (!th) return;

    const startWidth = th.offsetWidth;
    setResizing({ columnId, startX: e.pageX, startWidth });
  };

  // Handle resize move
  useEffect(() => {
    if (!resizing) return;

    const handleMouseMove = (e: MouseEvent) => {
      const diff = e.pageX - resizing.startX;
      const newWidth = Math.max(80, resizing.startWidth + diff);

      setColumnWidths((prev) => ({
        ...prev,
        [resizing.columnId]: newWidth,
      }));
    };

    const handleMouseUp = () => {
      if (resizing) {
        // Save to localStorage
        try {
          const widthsToSave = {
            ...columnWidths,
            [resizing.columnId]: columnWidths[resizing.columnId],
          };
          localStorage.setItem(
            'contractors-table-widths',
            JSON.stringify(widthsToSave)
          );
        } catch (error) {
          console.error('Error saving column widths:', error);
        }
      }
      setResizing(null);
    };

    document.addEventListener('mousemove', handleMouseMove);
    document.addEventListener('mouseup', handleMouseUp);

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [resizing, columnWidths]);

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    }
  );


  return (
    <div className="w-full flex flex-col">
      {/* Header */}
      <div
        ref={filtersRef}
        className="bg-white border-b shadow-sm py-4 px-6 flex-shrink-0"
      >
        {/* Search and Filter */}
        <div className="flex justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
              size={18}
            />
            <Input
              placeholder="Kontragent qidirish..."
              value={searchText}
              onChange={(e) => setSearchText(e.target.value)}
              className="pl-10 h-10"
            />
          </div>

          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setColumnVisibilityDialogOpen(true)}
              className="h-10 flex items-center gap-2"
            >
              <Settings2 size={16} />
              Устунлар
            </Button>

            <Button
              onClick={handleCreateContractor}
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-10 px-4"
            >
              <Plus size={18} />
              Kontragent yaratish
            </Button>
          </div>
        </div>
      </div>

      {/* Table */}
      <div
        className="flex-1 overflow-y-auto bg-gray-50 flex-shrink-0"
        style={{ maxHeight: tableHeight }}
      >
        <div className="bg-white border rounded-lg m-4 overflow-x-auto">
          <table
            ref={tableRef}
            className="w-full"
            style={{ tableLayout: 'fixed', minWidth: '100%' }}
          >
            <colgroup>
              <col style={{ width: '60px' }} />
              {displayColumns.map((col) => (
                <col
                  key={col.id}
                  style={{
                    width: `${columnWidths[col.id] || col.width || 150}px`,
                  }}
                />
              ))}
            </colgroup>
            <thead>
              <tr className="border-b bg-gray-50">
                <th className="text-left py-4 px-4 font-semibold text-sm text-gray-700"></th>
                {displayColumns.map((col) => (
                  <th
                    key={col.id}
                    className="text-left py-4 px-4 font-semibold text-sm text-gray-700 relative select-none border-r border-gray-200 last:border-r-0"
                  >
                    <div className="flex items-center justify-between pr-2">
                      <span className="truncate">{col.label}</span>
                      <div
                        onMouseDown={(e) => handleResizeStart(e, col.id)}
                        className="absolute right-0 top-0 bottom-0 flex items-center justify-center w-3 cursor-col-resize hover:bg-blue-100 transition-colors z-10"
                        style={{ userSelect: 'none' }}
                      >
                        <GripVertical
                          size={14}
                          className="text-gray-400 hover:text-blue-500 transition-colors"
                        />
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr>
                  <td
                    colSpan={displayColumns.length + 1}
                    className="py-8 text-center text-gray-500"
                  >
                    <div className="flex items-center justify-center">
                      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mr-3"></div>
                      Юкланмоқда...
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td
                    colSpan={displayColumns.length + 1}
                    className="py-8 text-center text-red-500"
                  >
                    {error}
                  </td>
                </tr>
              ) : filteredContractors.length === 0 ? (
                <tr>
                  <td
                    colSpan={displayColumns.length + 1}
                    className="py-8 text-center text-gray-500"
                  >
                    Контрагентлар топилмади
                  </td>
                </tr>
              ) : (
                filteredContractors.flatMap((contractor) => {
                  const isExpanded = expandedRows.includes(contractor.id);
                  const items = itemsData[contractor.id] || [];
                  const isLoading = loadingItems[contractor.id];

                  return [
                    <tr
                      key={contractor.id}
                      className="border-b hover:bg-gray-50 cursor-pointer"
                      onClick={() => toggleRow(contractor.id)}
                    >
                      <td className="py-1 px-4 border-r border-gray-200">
                        {isExpanded ? (
                          <ChevronDown size={18} className="text-gray-600" />
                        ) : (
                          <ChevronRight size={18} className="text-gray-600" />
                        )}
                      </td>
                      {displayColumns.map((col) => {
                        if (col.id === 'name') {
                          return (
                            <td
                              key={col.id}
                              className="py-1 px-4 font-medium border-r border-gray-200 truncate"
                            >
                              {contractor.name}
                            </td>
                          );
                        }
                        if (col.id === 'responsiblePerson') {
                          return (
                            <td
                              key={col.id}
                              className="py-1 px-4 text-gray-600 border-r border-gray-200 truncate"
                            >
                              {contractor.responsiblePerson}
                            </td>
                          );
                        }
                        if (col.id === 'phone') {
                          return (
                            <td
                              key={col.id}
                              className="py-1 px-4 text-gray-600 border-r border-gray-200 truncate"
                            >
                              {formatPhoneDisplay(contractor.phone)}
                            </td>
                          );
                        }
                        if (col.id === 'address') {
                          return (
                            <td
                              key={col.id}
                              className="py-1 px-4 text-gray-600 border-r border-gray-200 truncate"
                            >
                              {contractor.address || '-'}
                            </td>
                          );
                        }
                        if (col.id === 'debit') {
                          return (
                            <td
                              key={col.id}
                              className="py-1 px-4 border-r border-gray-200"
                            >
                              <div className="font-medium truncate">
                                {contractor.moneyType || '-'}
                              </div>
                              <div className="text-sm truncate">
                                {contractor.debit?.toLocaleString() || '0'}
                              </div>
                            </td>
                          );
                        }
                        if (col.id === 'credit') {
                          return (
                            <td
                              key={col.id}
                              className="py-1 px-4 border-r border-gray-200"
                            >
                              <div className="font-medium truncate">
                                {contractor.moneyType || '-'}
                              </div>
                              <div className="text-sm truncate">
                                {contractor.credit?.toLocaleString() || '0'}
                              </div>
                            </td>
                          );
                        }
                        if (col.id === 'actions') {
                          return (
                            <td
                              key={col.id}
                              className="py-1 px-4 border-r border-gray-200 last:border-r-0"
                            >
                              <div className="flex items-center gap-2">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleViewContractor(contractor);
                                  }}
                                  className="flex items-center gap-1"
                                >
                                  <Eye size={14} />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleEditContractor(contractor);
                                  }}
                                  className="flex items-center gap-1"
                                >
                                  <Edit size={14} />
                                </Button>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleDeleteContractor(contractor);
                                  }}
                                  className="flex items-center gap-1 text-red-600 hover:text-red-700 hover:bg-red-50"
                                >
                                  <Trash2 size={14} />
                                </Button>
                              </div>
                            </td>
                          );
                        }
                        return null;
                      })}
                    </tr>,
                    ...(isExpanded
                      ? [
                          <tr key={`${contractor.id}-expanded`}>
                            <td
                              colSpan={displayColumns.length + 1}
                              className="py-4 px-4 bg-gray-50"
                            >
                              {isLoading ? (
                                <div className="text-center py-4 text-gray-500">
                                  Юкланмоқда...
                                </div>
                              ) : items.length === 0 ? (
                                <div className="text-center py-4 text-gray-500">
                                  Маълумотлар топилмади
                                </div>
                              ) : (
                                <div className="space-y-2">
                                  {items.map((item, index) => {
                                    const itemKey = `${contractor.id}-${index}`;
                                    const isItemExpanded =
                                      expandedItems.has(itemKey);

                                    return (
                                      <div
                                        key={index}
                                        className="bg-white rounded-lg border"
                                      >
                                        {/* Header - Clickable */}
                                        <div
                                          className="p-4 cursor-pointer hover:bg-gray-50 transition-colors"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setExpandedItems((prev) => {
                                              const newSet = new Set(prev);
                                              if (isItemExpanded) {
                                                newSet.delete(itemKey);
                                              } else {
                                                newSet.add(itemKey);
                                              }
                                              return newSet;
                                            });
                                          }}
                                        >
                                          <div className="flex items-center gap-2">
                                            {isItemExpanded ? (
                                              <ChevronDown
                                                size={16}
                                                className="text-gray-600"
                                              />
                                            ) : (
                                              <ChevronRight
                                                size={16}
                                                className="text-gray-600"
                                              />
                                            )}
                                            <div className="grid grid-cols-7 gap-4 flex-1">
                                              {/* Ustun 1-4: Asosiy ma'lumotlar */}
                                              <div>
                                                <div className="text-xs text-gray-500 mb-1">
                                                  Сана
                                                </div>
                                                <div className="font-medium">
                                                  {item.date}
                                                </div>
                                              </div>
                                              <div>
                                                <div className="text-xs text-gray-500 mb-1">
                                                  Манба
                                                </div>
                                                <div className="font-medium">
                                                  {item.source}
                                                </div>
                                              </div>
                                              <div>
                                                <div className="text-xs text-gray-500 mb-1">
                                                  Олувчи
                                                </div>
                                                <div className="font-medium">
                                                  {item.receiverName}
                                                </div>
                                              </div>
                                              <div>
                                                <div className="text-xs text-gray-500 mb-1">
                                                  Таъминловчи
                                                </div>
                                                <div className="font-medium">
                                                  {item.supplierName}
                                                </div>
                                              </div>

                                              {/* Ustun 5-7: Finance ma'lumotlari */}
                                              {item.finance &&
                                              item.finance.length > 0 ? (
                                                <>
                                                  <div>
                                                    <div className="text-xs text-gray-500 mb-1">
                                                      Жами
                                                    </div>
                                                    <div className="font-medium">
                                                      {item.finance.map(
                                                        (f, idx) => (
                                                          <div
                                                            key={idx}
                                                            className="text-left"
                                                          >
                                                            {f.total.toLocaleString()}{' '}
                                                            {f.moneyType}
                                                          </div>
                                                        )
                                                      )}
                                                    </div>
                                                  </div>
                                                  <div>
                                                    <div className="text-xs text-gray-500 mb-1">
                                                      Тўланган
                                                    </div>
                                                    <div className="font-medium">
                                                      {item.finance.map(
                                                        (f, idx) => (
                                                          <div
                                                            key={idx}
                                                            className="text-left"
                                                          >
                                                            {f.made.toLocaleString()}{' '}
                                                            {f.moneyType}
                                                          </div>
                                                        )
                                                      )}
                                                    </div>
                                                  </div>
                                                  <div>
                                                    <div className="text-xs text-gray-500 mb-1">
                                                      Қолдиқ
                                                    </div>
                                                    <div className="font-medium">
                                                      {item.finance.map(
                                                        (f, idx) => (
                                                          <div
                                                            key={idx}
                                                            className="text-left"
                                                          >
                                                            {f.rest.toLocaleString()}{' '}
                                                            {f.moneyType}
                                                          </div>
                                                        )
                                                      )}
                                                    </div>
                                                  </div>
                                                </>
                                              ) : (
                                                <>
                                                  <div>
                                                    <div className="text-xs text-gray-500 mb-1">
                                                      Жами
                                                    </div>
                                                    <div className="font-medium text-gray-400">
                                                      -
                                                    </div>
                                                  </div>
                                                  <div>
                                                    <div className="text-xs text-gray-500 mb-1">
                                                      Тўланган
                                                    </div>
                                                    <div className="font-medium text-gray-400">
                                                      -
                                                    </div>
                                                  </div>
                                                  <div>
                                                    <div className="text-xs text-gray-500 mb-1">
                                                      Қолдиқ
                                                    </div>
                                                    <div className="font-medium text-gray-400">
                                                      -
                                                    </div>
                                                  </div>
                                                </>
                                              )}
                                            </div>
                                          </div>
                                        </div>

                                        {/* Expanded Content - Items only */}
                                        {isItemExpanded && (
                                          <div className="px-4 pb-4 pt-0 border-t">
                                            {/* Items */}
                                            {item.items &&
                                            item.items.length > 0 ? (
                                              <div className="mt-4">
                                                <div className="overflow-x-auto">
                                                  <table className="w-full text-sm">
                                                    <thead>
                                                      <tr className="bg-gray-100">
                                                        <th className="px-3 py-2 text-left">
                                                          №
                                                        </th>
                                                        <th className="px-3 py-2 text-left">
                                                          Код
                                                        </th>
                                                        <th className="px-3 py-2 text-left">
                                                          Номи
                                                        </th>
                                                        <th className="px-3 py-2 text-left">
                                                          Бирлик
                                                        </th>
                                                        <th className="px-3 py-2 text-right">
                                                          Сўров миқдори
                                                        </th>
                                                        <th className="px-3 py-2 text-right">
                                                          Бэрилган
                                                        </th>
                                                        <th className="px-3 py-2 text-right">
                                                          Бирлик нарх
                                                        </th>
                                                        <th className="px-3 py-2 text-right">
                                                          Умумий нарх
                                                        </th>
                                                      </tr>
                                                    </thead>
                                                    <tbody>
                                                      {item.items.map(
                                                        (resource, idx) => (
                                                          <tr
                                                            key={resource.id}
                                                            className="border-b"
                                                          >
                                                            <td className="px-3 py-2">
                                                              {idx + 1}
                                                            </td>
                                                            <td className="px-3 py-2">
                                                              {resource.code ||
                                                                '-'}
                                                            </td>
                                                            <td
                                                              className="px-3 py-2"
                                                              title={
                                                                resource.name
                                                              }
                                                            >
                                                              {resource.name.slice(
                                                                0,
                                                                15
                                                              )}
                                                              {resource.name
                                                                .length > 15
                                                                ? '...'
                                                                : ''}
                                                            </td>
                                                            <td className="px-3 py-2">
                                                              {resource.unit}
                                                            </td>
                                                            <td className="px-3 py-2 text-right">
                                                              {resource.requestAmount.toLocaleString()}
                                                            </td>
                                                            <td className="px-3 py-2 text-right">
                                                              {resource.madeAmount.toLocaleString()}
                                                            </td>
                                                            <td className="px-3 py-2 text-right">
                                                              {resource.unitPrice.toLocaleString()}
                                                            </td>
                                                            <td className="px-3 py-2 text-right">
                                                              {(
                                                                resource.madeAmount *
                                                                resource.unitPrice
                                                              ).toLocaleString()}
                                                            </td>
                                                          </tr>
                                                        )
                                                      )}
                                                    </tbody>
                                                  </table>
                                                </div>
                                              </div>
                                            ) : (
                                              <div className="mt-4 text-center py-4 text-gray-500">
                                                Маълумот йўқ
                                              </div>
                                            )}
                                          </div>
                                        )}
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </td>
                          </tr>,
                        ]
                      : []),
                  ];
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Column Visibility Dialog */}
      {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={columnVisibilityDialogOpen}
          onOpenChange={setColumnVisibilityDialogOpen}
          columns={tableColumns as any}
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey="contractors-table-columns"
        />
      )}

      {/* Create/Edit Contractor Modal */}
      <Dialog
        open={createModalOpen || editModalOpen}
        onOpenChange={(open) => {
          if (!open) {
            setCreateModalOpen(false);
            setEditModalOpen(false);
            setEditingContractor(null);
            setFormData({
              name: '',
              responsiblePerson: '',
              phone: '',
              address: '',
              email: '',
              debitAmount: 0,
              moneyTypeId: '',
              creditAmount: '',
              tin: '',
              oked: '',
              mfi: '',
              accountNumber: '',
            });
          }
        }}
      >
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
              {editingContractor
                ? 'Контрагентни таҳрирлаш'
                : 'Kontragent yaratish'}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {/* Company Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <Label htmlFor="name">Компания номи *</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="Masalan: XYZ Texnika"
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="responsiblePerson">Жавобгар шахс *</Label>
                <Input
                  id="responsiblePerson"
                  value={formData.responsiblePerson}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      responsiblePerson: e.target.value,
                    })
                  }
                  placeholder="Masalan: Aziz R."
                  className="mt-1"
                />
              </div>

              <div>
                <Label htmlFor="phone">Телефон *</Label>
                <PhoneNumberInput
                  value={formData.phone}
                  onChange={(value) =>
                    setFormData({ ...formData, phone: value })
                  }
                  className="mt-1"
                  inputProps={{ required: true }}
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="address">Манзил</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  placeholder="Masalan: Toshkent, Sergeli tumani"
                  className="mt-1"
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="example@email.com"
                  className="mt-1"
                />
              </div>
            </div>

            {/* Financial Info */}
            <div className="border-t pt-4 mt-4">
              <h3 className="font-semibold mb-3 text-lg">
                Молиявий маълумотлар
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Debit */}
                <div>
                  <Label htmlFor="debitAmount">Debit</Label>
                  <div className="flex gap-2 mt-1">
                    <FormattedNumberInput
                      value={formData.debitAmount}
                      onChange={(value) =>
                        setFormData({ ...formData, debitAmount: value })
                      }
                      placeholder="0"
                      className="flex-1"
                      allowDecimals={true}
                      emptyWhenZero={true}
                    />
                    <Select
                      value={formData.moneyTypeId}
                      onValueChange={(value) =>
                        setFormData({ ...formData, moneyTypeId: value })
                      }
                    >
                      <SelectTrigger className="w-40">
                        <SelectValue placeholder="Валюта" />
                      </SelectTrigger>
                      <SelectContent>
                        {moneyTypeOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {/* Credit */}
                <div>
                  <Label htmlFor="creditAmount">Kredit</Label>
                  <Input
                    id="creditAmount"
                    type="number"
                    value={formData.creditAmount}
                    onChange={(e) =>
                      setFormData({ ...formData, creditAmount: e.target.value })
                    }
                    placeholder="0"
                    className="mt-1"
                  />
                </div>
              </div>
            </div>

            {/* Additional Info */}
            <div className="border-t pt-4 mt-4">
              <h3 className="font-semibold mb-3 text-lg">
                Қўшимча маълумотлар
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="tin">ИНН (TIN)</Label>
                  <Input
                    id="tin"
                    value={formData.tin}
                    onChange={(e) =>
                      setFormData({ ...formData, tin: e.target.value })
                    }
                    placeholder="ИНН"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="oked">ОКЭД</Label>
                  <Input
                    id="oked"
                    value={formData.oked}
                    onChange={(e) =>
                      setFormData({ ...formData, oked: e.target.value })
                    }
                    placeholder="ОКЭД"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="mfi">МФИ</Label>
                  <Input
                    id="mfi"
                    value={formData.mfi}
                    onChange={(e) =>
                      setFormData({ ...formData, mfi: e.target.value })
                    }
                    placeholder="МФИ"
                    className="mt-1"
                  />
                </div>

                <div>
                  <Label htmlFor="accountNumber">Ҳисоб рақами</Label>
                  <Input
                    id="accountNumber"
                    value={formData.accountNumber}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        accountNumber: e.target.value,
                      })
                    }
                    placeholder="Ҳисоб рақами"
                    className="mt-1"
                  />
                </div>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setCreateModalOpen(false);
                setEditModalOpen(false);
                setEditingContractor(null);
                setFormData({
                  name: '',
                  responsiblePerson: '',
                  phone: '',
                  address: '',
                  email: '',
                  debitAmount: 0,
                  moneyTypeId: '',
                  creditAmount: '',
                  tin: '',
                  oked: '',
                  mfi: '',
                  accountNumber: '',
                });
              }}
            >
              Bekor qilish
            </Button>
            <Button
              onClick={handleSaveContractor}
              className="bg-[#635bff] hover:bg-[#7200e0] text-white"
            >
              {editingContractor ? 'Янгилаш' : 'Saqlash'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Contractor Modal */}
      <Dialog open={viewModalOpen} onOpenChange={setViewModalOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="text-xl font-semibold">
              Контрагент маълумотлари
            </DialogTitle>
          </DialogHeader>
          {viewingContractor && (
            <div className="space-y-4 py-4">
              {/* Company Info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="md:col-span-2">
                  <Label>Компания номи</Label>
                  <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                    {viewingContractor.name || '-'}
                  </div>
                </div>

                <div>
                  <Label>Жавобгар шахс</Label>
                  <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                    {viewingContractor.responsiblePerson || '-'}
                  </div>
                </div>

                <div>
                  <Label>Телефон</Label>
                  <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                    {formatPhoneDisplay(viewingContractor.phone) || '-'}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <Label>Манзил</Label>
                  <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                    {viewingContractor.address || '-'}
                  </div>
                </div>

                <div className="md:col-span-2">
                  <Label>Email</Label>
                  <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                    {viewingContractor.email || '-'}
                  </div>
                </div>
              </div>

              {/* Financial Info */}
              <div className="border-t pt-4 mt-4">
                <h3 className="font-semibold mb-3 text-lg">
                  Молиявий маълумотлар
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>Debit</Label>
                    <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                      {viewingContractor.debit?.toLocaleString() || '0'}{' '}
                      {viewingContractor.moneyType || ''}
                    </div>
                  </div>

                  <div>
                    <Label>Kredit</Label>
                    <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                      {viewingContractor.credit?.toLocaleString() || '0'}{' '}
                      {viewingContractor.moneyType || ''}
                    </div>
                  </div>
                </div>
              </div>

              {/* Additional Info */}
              <div className="border-t pt-4 mt-4">
                <h3 className="font-semibold mb-3 text-lg">
                  Қўшимча маълумотлар
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label>ИНН (TIN)</Label>
                    <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                      {viewingContractor.tin || '-'}
                    </div>
                  </div>

                  <div>
                    <Label>ОКЭД</Label>
                    <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                      {viewingContractor.oked || '-'}
                    </div>
                  </div>

                  <div>
                    <Label>МФИ</Label>
                    <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                      {viewingContractor.mfi || '-'}
                    </div>
                  </div>

                  <div>
                    <Label>Ҳисоб рақами</Label>
                    <div className="mt-1 px-3 py-2 bg-gray-50 rounded-md border border-gray-200 text-gray-900">
                      {viewingContractor.accountNumber || '-'}
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setViewModalOpen(false);
                setViewingContractor(null);
              }}
            >
              Yopish
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialogOpen}
        onOpenChange={setDeleteDialogOpen}
        onConfirm={confirmDelete}
        title="Ишончингиз комилми?"
        description={
          contractorToDelete
            ? `"${contractorToDelete.name}" контрагентни ўчиришни хохлайсизми? Бу амални қайтариб бўлмайди.`
            : 'Бу амални қайтариб бўлмайди.'
        }
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    </div>
  );
};
 
export default ContractorsPage;
