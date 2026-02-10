import { Plus, Trash2, Save, X, Loader2 } from "lucide-react";
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { DataTable } from "@/components/common/DataTable";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { useAppToast } from "@/components/common/Toast";
import { useTags } from "../hooks/useFinance";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useMoneyTypes } from "@/features/employees/hooks/useEmployees";
import { uploadDocument } from "../api/financeApi";
import type {
  TransactionItem,
  TransactionCreateRequest,
  TransactionUpdateRequest,
  TransactionMetadata,
} from "../types/index";
import { FinanceFilters } from "./FinanceFilters";
import { TotalsFooter } from "./TotalsFooter";
import { CurrencyConversionDialog } from "./CurrencyConversionDialog";
import { useFinanceFilters } from "../hooks/useFinanceFilters";
import { useFinanceTableConfig } from "../config/financeTableConfig";
import { validateTransaction } from "../utils/transactionValidation";
import { processTagChange } from "../utils/tagUtils";
import type { DataTableAction } from "@/components/common/DataTable/types";
import { ColumnVisibilityDialog } from "@/components/common/ColumnVisibilityDialog";
import { useFinanceColumns } from "../hooks/useFinanceColumns";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { useEmployees } from "@/features/employees/hooks/useEmployees";
import { TransactionDialog } from "./CreateTransactionDialog";
import {
  transactionsGet,
  transactionCreate,
  transactionUpdate,
  transactionDelete,
} from "../api/financeApi";

const FinancePage = () => {
  const toast = useAppToast();

  // Refs for measuring filter height
  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 30,
    },
  );

  // Pagination / lazy loading states
  const [page, setPage] = useState(0);
  const [size] = useState(20); // Default 20 ta yozuv
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState<TransactionMetadata | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [totalCount, setTotalCount] = useState(0);
  const observerTarget = useRef<HTMLDivElement | null>(null);

  const { employees } = useEmployees({ page: 0, size: 1000 });
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] =
    useState<TransactionItem | null>(null);

  // Edit tugmasi bosilganda
  const handleEdit = (transaction: TransactionItem) => {
    setSelectedTransaction(transaction);
    setDialogOpen(true);
  };

  // const handleSuccess = () => {
  //   // Refresh data or show success message
  // };

  // Sort States
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: "asc" | "desc" }>
  >([]);

  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<TransactionItem>>
  >({});

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    id?: number;
  }>({ open: false });

  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);
  const [currencyConversionDialogOpen, setCurrencyConversionDialogOpen] =
    useState(false);

  // Filters
  const filters = useFinanceFilters();

  // Hooks
  const { buildings } = useBuildings();
  const { moneyTypes } = useMoneyTypes();
  const { tags, refetch: refetchTags } = useTags();

  // Qayta yuklash helperi – birinchi sahifadan boshlab yuklaydi
  const refetch = useCallback(() => {
    setPage(0);
  }, []);

  // Lazy loading bo'yicha transactionlarni sahifalar bo'yicha yuklash
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      if (page === 0) {
        setLoading(true);
        setLoadingMore(false);
      } else {
        setLoadingMore(true);
      }
      setError(null);

      try {
        const res = await transactionsGet({
          page,
          size,
          search: filters.search.trim() || undefined,
          type: filters.filterType as "INCOME" | "EXPENSE" | null,
          moneyTypeId: filters.filterMoneyTypeId,
          buildingId: filters.filterBuildingId,
          status: filters.filterStatus as
            | "ACCEPTED"
            | "PENDING"
            | "REJECTED"
            | null,
          from: filters.filterFrom || undefined,
          to: filters.filterTo || undefined,
          sorts: sorts.length > 0 ? sorts : undefined,
        });

        if (cancelled) return;

        const items = res.data || [];
        const total = res.metadata?.total || 0;

        setMetadata(res.metadata);
        setTotalCount(total);

        if (page === 0) {
          setTransactions(items);
          setHasMore(items.length < total);
          setLoading(false);
        } else {
          setTransactions((prev) => {
            const merged = [...prev, ...items];
            setHasMore(merged.length < total);
            return merged;
          });
          setLoadingMore(false);
        }
      } catch (err: any) {
        if (cancelled) return;
        console.error("[Finance] Error fetching transactions:", err);
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          "Ma'lumot yuklashda xatolik yuz berdi";
        setError(errorMessage);

        if (page === 0) {
          setTransactions([]);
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
    filters.search,
    filters.filterType,
    filters.filterMoneyTypeId,
    filters.filterBuildingId,
    filters.filterStatus,
    filters.filterFrom,
    filters.filterTo,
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
  }, [hasMore, loading, loadingMore, transactions.length]);

  const tagOptions = useMemo(() => {
    if (!tags || tags.length === 0) return [];

    return tags.map((tag) => ({
      label: tag.name,
      value: tag.name, // yoki tag.id.toString() ishlatishingiz mumkin
    }));
  }, [tags]);

  // CRUD wrapperlar – API chaqiruvlari va keyin birinchi sahifani qayta yuklash
  const createTransaction = useCallback(
    async (data: TransactionCreateRequest) => {
      try {
        await transactionCreate(data);
        refetch();
        return { success: true };
      } catch (err: any) {
        console.error("Create Error:", err);
        const errorMessage =
          err?.response?.data?.message || err.message || "Transaction qo'shishda xatolik";
        return { success: false, error: errorMessage };
      }
    },
    [refetch],
  );

  const updateTransaction = useCallback(
    async (id: number, data: TransactionUpdateRequest) => {
      try {
        await transactionUpdate(id, data);
        refetch();
        return { success: true };
      } catch (err: any) {
        console.error("Update Error:", err);
        const errorMessage =
          err?.response?.data?.message || err.message || "Transaction yangilashda xatolik";
        return { success: false, error: errorMessage };
      }
    },
    [refetch],
  );

  const deleteTransaction = useCallback(
    async (id: number) => {
      try {
        await transactionDelete(id);
        refetch();
        return { success: true };
      } catch (err: any) {
        console.error("Delete Error:", err);
        const errorMessage =
          err?.response?.data?.message || err.message || "Transaction o'chirishda xatolik";
        return { success: false, error: errorMessage };
      }
    },
    [refetch],
  );
  // Handlers
  const handleFileUpload = useCallback(
    async (transactionId: number, file: File) => {
      try {
        await uploadDocument(transactionId, file);
        toast.success("Муваффақиятли", "Файл юклаб олинди");
        refetch();
      } catch (error: any) {
        console.error("File upload error:", error);
        const errorMessage =
          error?.response?.data?.message ||
          error.message ||
          "Файл юклашда хатолик юз берди";
        toast.error("Хатолик", errorMessage);
      }
    },
    [refetch, toast],
  );

  const handleViewFiles = useCallback((files: any[]) => {
    if (!files || files.length === 0) return;

    files.forEach((file: any) => {
      const fileUrl = file.url || file.path || file.documentUrl;
      if (fileUrl) {
        const fullUrl = fileUrl.startsWith("http")
          ? fileUrl
          : `http://84.247.139.7:8081/api/v1${fileUrl}`;
        window.open(fullUrl, "_blank");
      } else if (file.id) {
        const fileUrl = `/files/${file.id}/documents?type=TRANSACTION`;
        const fullUrl = `http://84.247.139.7:8081/api/v1${fileUrl}`;
        window.open(fullUrl, "_blank");
      }
    });
  }, []);

  const handleTagChange = useCallback(
    (id: number, tagIds: string[]) => {
      const currentData =
        editingData[id] || transactions.find((t) => t.id === id) || {};
      const currentTags = currentData.tags || [];
      const newTags = processTagChange(currentTags, tagIds, tags);
      handleCellEdit(id, "tags", newTags);
    },
    [editingData, transactions, tags],
  );

  const handleAddNew = useCallback(() => {
    setDialogOpen(true);
    // const newId = Math.min(...transactions.map((t) => t.id), 0) - 1;
    // const initialIso = getDefaultTransactionDate();

    // const newTransaction: TransactionItem = {
    //   id: newId,
    //   type: "INCOME",
    //   date: initialIso,
    //   comment: null,
    //   amount: "",
    //   moneyType: "UZS",
    //   moneyTypeId: 1,
    //   tags: [],
    //   userName: "",
    //   userId: null,
    //   buildingName: "",
    //   buildingId: null,
    //   status: "ACCEPTED",
    //   files: [],
    // };

    // setEditingData((prev) => ({ ...prev, [newId]: newTransaction }));
    // setModifiedRows((prev) => [...prev, newId]);
    // toast.success(
    //   "Yangi qator qo'shildi",
    //   "Ma'lumotlarni to'ldiring va saqlang",
    // );
  }, [transactions, toast]);

  const handleCellEdit = useCallback(
    (id: number | string, field: keyof TransactionItem, value: any) => {
      const numId = typeof id === "string" ? parseInt(id) : id;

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
    [modifiedRows],
  );

  const handleSaveRow = useCallback(
    async (id: number) => {
      const editedData = editingData[id];
      const originalTransaction = transactions.find((t) => t.id === id);

      if (!editedData) {
        toast.error("Хатолик", "Ўзгаришлар топилмади");
        return;
      }

      const mergedData = { ...originalTransaction, ...editedData };
      const validation = validateTransaction(mergedData);

      if (!validation.isValid) {
        toast.error("Xatolik", validation.error || "Валидация хатолиги");
        return;
      }

      // Create or Update
      if (id < 0) {
        // New transaction
        const createData: TransactionCreateRequest = {
          type: mergedData.type!,
          date: mergedData.date!,
          comment: mergedData.comment || null,
          amount: mergedData.amount!.toString(),
          moneyTypeId: mergedData.moneyTypeId!,
          tags: mergedData.tags || [],
          userId: mergedData.userId || null,
          buildingId: mergedData.buildingId || null,
          status: mergedData.status || "PENDING",
        };

        const result = await createTransaction(createData);
        if (result.success) {
          toast.success("Muvaffaqiyatli", "Transaction qo'shildi");
          if (refetchTags) {
            refetchTags();
          }
          setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
          setEditingData((prev) => {
            const newData = { ...prev };
            delete newData[id];
            return newData;
          });
        } else {
          toast.error("Хатолик", result.error || "Қўшишда хатолик");
        }
      } else {
        // Update existing transaction
        const updateData: TransactionUpdateRequest = {
          type: mergedData.type!,
          date: mergedData.date!,
          comment: mergedData.comment || null,
          amount: mergedData.amount!.toString(),
          moneyTypeId: mergedData.moneyTypeId!,
          tags: mergedData.tags || [],
          userId: mergedData.userId || null,
          buildingId: mergedData.buildingId || null,
          status: mergedData.status || "PENDING",
        };

        const result = await updateTransaction(id, updateData);
        if (result.success) {
          toast.success("Muvaffaqiyatli", "Transaction yangilandi");
          if (refetchTags) {
            refetchTags();
          }
          setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
          setEditingData((prev) => {
            const newData = { ...prev };
            delete newData[id];
            return newData;
          });
        } else {
          toast.error("Xatolik", result.error || "Yangilashda xatolik");
        }
      }
    },
    [
      editingData,
      transactions,
      createTransaction,
      updateTransaction,
      refetchTags,
      toast,
    ],
  );

  const handleCancelEdit = useCallback(
    (id: number) => {
      setEditingData((prev) => {
        const newData = { ...prev };
        delete newData[id];
        return newData;
      });
      setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));

      if (id < 0) {
        refetch();
      }
    },
    [refetch],
  );

  const handleDeleteClick = useCallback(
    (id: number) => {
      if (id < 0) {
        handleCancelEdit(id);
        toast.success("O'chirildi", "Yangi qator bekor qilindi");
        return;
      }
      setDeleteDialog({ open: true, id });
    },
    [handleCancelEdit, toast],
  );

  const confirmDelete = useCallback(async () => {
    if (deleteDialog.id) {
      const result = await deleteTransaction(deleteDialog.id);
      if (result.success) {
        toast.success("Muvaffaqiyatli", `Transaction o'chirildi`);
      } else {
        toast.error("Хатолик", result.error || "Ўчиришда хатолик");
      }
    }
    setDeleteDialog({ open: false });
  }, [deleteDialog, deleteTransaction, toast]);

  // Handle sort change
  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: "asc" | "desc" }>) => {
      setSorts(newSorts);
      setPage(0); // Reset to first page when sorting changes
    },
    [],
  );

  // Handle filter changes - reset page
  const handleFilterChange = useCallback(() => {
    setPage(0);
  }, []);

  const handleRowEdit = useCallback(
    (row: TransactionItem) => {
      if (modifiedRows.includes(row.id)) {
        return;
      }

      if (row.id < 0) {
        return;
      }

      setModifiedRows(() => [row.id]);
      setEditingData(() => ({
        [row.id]: { ...row },
      }));
    },
    [modifiedRows],
  );

  // Display data
  const displayData = useMemo(
    () =>
      transactions.map((transaction) => {
        const edited = editingData[transaction.id];
        return edited ? { ...transaction, ...edited } : transaction;
      }),
    [transactions, editingData],
  );

  const newRows = useMemo(
    () =>
      Object.entries(editingData)
        .filter(([id]) => Number(id) < 0)
        .map(([id, data]) => ({ id: Number(id), ...data }) as TransactionItem),
    [editingData],
  );

  const allDisplayData = useMemo(
    () => [...newRows, ...displayData],
    [newRows, displayData],
  );

  // Table config
  const tableConfig = useFinanceTableConfig({
    modifiedRows,
    editingData,
    moneyTypes,
    buildings,
    tags,
    onCellEdit: handleCellEdit,
    onFileUpload: handleFileUpload,
    onViewFiles: handleViewFiles,
    onTagChange: handleTagChange,
    onSortChange: handleSortChange,
    employees: employees,
  });

  // Column visibility and ordering
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useFinanceColumns(tableConfig.columns);

  // Actions
  const actions: DataTableAction<TransactionItem>[] = useMemo(
    () => [
      {
        label: "Saqlash",
        icon: <Save size={16} className="text-green-600" />,
        variant: "default",
        onClick: (row) => handleSaveRow(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "Bekor qilish",
        icon: <X size={16} className="text-red-600" />,
        variant: "outline",
        onClick: (row) => handleCancelEdit(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "O'chirish",
        icon: <Trash2 size={16} className="text-red-600" />,
        variant: "destructive",
        onClick: (row) => handleDeleteClick(row.id),
        show: (row) => !modifiedRows.includes(row.id),
      },
    ],
    [modifiedRows, handleSaveRow, handleCancelEdit, handleDeleteClick],
  );

  const finalTableConfig = useMemo(
    () => ({
      ...tableConfig,
      actions,
      onRowClick: handleEdit,
    }),
    [tableConfig, actions, handleRowEdit],
  );

  // Render
  if (loading && transactions.length === 0) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Юкланмоқда...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold mb-2">Xatolik yuz berdi</p>
          <p>{error}</p>
          <Button onClick={refetch} className="mt-4">
            Qayta yuklash
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full flex flex-col bg-gray-50">
      <div
        ref={filtersRef}
        className="flex-shrink-0 flex items-center w-full gap-2 py-2 sticky top-0 z-10 bg-white border-b-2 border-gray-400"
      >
        <FinanceFilters
          search={filters.search}
          onSearchChange={(value) => {
            filters.setSearch(value);
            handleFilterChange();
          }}
          filterType={filters.filterType}
          onFilterTypeChange={(value) => {
            filters.setFilterType(value);
            handleFilterChange();
          }}
          filterMoneyTypeId={filters.filterMoneyTypeId}
          onFilterMoneyTypeIdChange={(value) => {
            filters.setFilterMoneyTypeId(value);
            handleFilterChange();
          }}
          filterBuildingId={filters.filterBuildingId}
          onFilterBuildingIdChange={(value) => {
            filters.setFilterBuildingId(value);
            handleFilterChange();
          }}
          filterStatus={filters.filterStatus}
          onFilterStatusChange={(value) => {
            filters.setFilterStatus(value);
            handleFilterChange();
          }}
          filterFrom={filters.filterFrom}
          onFilterFromChange={(value) => {
            filters.setFilterFrom(value);
            handleFilterChange();
          }}
          filterTo={filters.filterTo}
          onFilterToChange={(value) => {
            filters.setFilterTo(value);
            handleFilterChange();
          }}
          filterTagId={filters.filterTagId}
          onFilterTagIdChange={(value) => {
            filters.setFilterTagId(value);
            handleFilterChange();
          }}
          onClearFilters={filters.clearFilters}
          hasActiveFilters={filters.hasActiveFilters}
          moneyTypes={moneyTypes}
          buildings={buildings}
          tags={tags}
          onAddNew={handleAddNew}
          onColumnSettingsClick={() => setColumnVisibilityDialogOpen(true)}
          onCurrencyConversion={() => setCurrencyConversionDialogOpen(true)}
          page={undefined}
          size={undefined}
          total={undefined}
          onPageChange={undefined}
          onSizeChange={undefined}
        />
      </div>

      {/* Table Container */}
      <div className="flex-1 overflow-y-auto bg-white">
        {allDisplayData.length === 0 && !loading ? (
          <div className="flex flex-col items-center justify-center py-16 px-4">
            <div className="text-center">
              <div className="mx-auto h-16 w-16 rounded-full bg-gradient-to-br from-blue-100 to-purple-100 flex items-center justify-center mb-4">
                <svg
                  className="h-8 w-8 text-gray-400"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth="2"
                    d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
              </div>
              <h3 className="mt-2 text-base font-semibold text-gray-900">
                Транзакциялар топилмади
              </h3>
              <p className="mt-2 text-sm text-gray-500 max-w-sm mx-auto">
                Янги транзакция қўшиш учун юқоридаги "Янги қўшиш" тугмасини
                босинг ёки филтрларни текширинг
              </p>
              <div className="mt-6">
                <Button
                  onClick={handleAddNew}
                  className="bg-[#635bff] hover:bg-[#7200e0]"
                >
                  <Plus size={18} className="mr-2" />
                  Янги қўшиш
                </Button>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="overflow-auto" style={{ height: tableHeight }}>
              <DataTable
                data={allDisplayData}
                config={finalTableConfig}
                onCellEdit={handleCellEdit}
                modifiedRows={modifiedRows}
                storageKey="finance-table-widths"
                visibleColumns={
                  visibleColumns.length > 0 ? visibleColumns : undefined
                }
                columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
                onVisibleColumnsChange={onVisibleColumnsChange}
                onColumnOrderChange={onColumnOrderChange}
                currentSorts={sorts}
              />

              {hasMore && !loading && allDisplayData.length > 0 && (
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

            {/* Totals Footer + pastki statistika */}
            {(metadata?.other && metadata.other.length > 0) || totalCount > 0 ? (
              <div className="border-t border-gray-200 bg-white/80 backdrop-blur-sm px-4 py-3 space-y-2">
                {metadata?.other && metadata.other.length > 0 && (
                  <TotalsFooter totals={metadata.other} className="pt-0" />
                )}
                {totalCount > 0 && (
                  <div className="flex items-center justify-between text-sm text-gray-600">
                    <span>
                      Кўрсатилмоқда{" "}
                      <span className="font-semibold text-gray-900">
                        {transactions.length}
                      </span>{" "}
                      /{" "}
                      <span className="font-semibold text-gray-900">
                        {totalCount}
                      </span>{" "}
                      транзакция
                    </span>
                    {!hasMore && transactions.length > 0 && (
                      <span className="text-xs text-gray-500">
                        Барча маълумотлар кўрсатилди
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : null}
          </>
        )}
      </div>

      {/* Column Visibility Dialog */}
      {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={columnVisibilityDialogOpen}
          onOpenChange={setColumnVisibilityDialogOpen}
          columns={tableConfig.columns}
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey="finance-table-columns"
        />
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ишончингиз комилми?"
        description="Transaction o'chiriladi. Bu amalni qaytarib bo'lmaydi."
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />

      {/* Currency Conversion Dialog */}
      <CurrencyConversionDialog
        open={currencyConversionDialogOpen}
        onOpenChange={setCurrencyConversionDialogOpen}
        moneyTypes={moneyTypes}
        buildings={buildings}
        onSuccess={refetch}
      />

      <TransactionDialog
        open={dialogOpen}
        onOpenChange={setDialogOpen}
        buildings={buildings}
        responsiblePersons={employees}
        moneyTypes={moneyTypes}
        tagOptions={tagOptions}
        initialData={selectedTransaction}
        onSubmit={async (payload, isEdit) => {
          if (isEdit) {
            const result = await updateTransaction(
              selectedTransaction?.id!!,
              payload,
            );
            if (result.success) {
              toast.success("Muvaffaqiyatli", "Transaction yangilandi");
              if (refetchTags) {
                refetchTags();
              }
            }
          } else {
            const result = await createTransaction(payload);
            if (result.success) {
              toast.success("Muvaffaqiyatli", "Transaction qo'shildi");
              refetch();
            }
          }
        }}
        onSuccess={() => {
          refetch();
          setSelectedTransaction(null);
        }}
      />
    </div>
  );
};

export default FinancePage;
