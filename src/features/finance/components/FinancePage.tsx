/**
 * Moliya sahifasi: tranzaksiyalar jadvali, filtrlash, sahifalash (infinite scroll),
 * qator bo‘yicha tahrirlash, o‘chirish, TransactionDialog orqali yaratish/tahrirlash.
 * Yuklash/xatolik/bo‘sh holat va o‘chirish tasdiqlashi alohida komponentlarda.
 */
import { Trash2, Save, X, Loader2 } from "lucide-react";
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { DataTable } from "@/components/common/data-table";
import { useAppToast } from "@/components/common/toast";
import { useTags, useTransactionSources } from "../hooks/useFinance";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useMoneyTypesQuery } from "@/features/employees/hooks/useEmployees";
import { uploadDocument } from "../api/financeApi";
import type {
  TransactionItem,
  TransactionCreateRequest,
  TransactionUpdateRequest,
} from "../types/index";
import { FinanceFilters } from "./FinanceFilters";
import { TotalsFooter } from "./TotalsFooter";
import { CurrencyConversionDialog } from "./CurrencyConversionDialog";
import { FinancePageLoadingState } from "./FinancePageLoadingState";
import { FinancePageErrorState } from "./FinancePageErrorState";
import { FinanceEmptyState } from "./FinanceEmptyState";
import { FinanceDeleteConfirmDialog } from "./FinanceDeleteConfirmDialog";
import { FinanceImportExcelDialog } from "./FinanceImportExcelDialog";
import { useFinanceFilters } from "../hooks/useFinanceFilters";
import { useFinanceTransactions } from "../hooks/useFinanceTransactions";
import { useFinanceTableConfig } from "../config/financeTableConfig";
import { validateTransaction } from "../utils/transactionValidation";
import { processTagChange } from "../utils/tagUtils";
import type { DataTableAction } from "@/components/common/data-table/types";
import { ColumnVisibilityDialog } from "@/components/common/column-visibility-dialog";
import { useFinanceColumns } from "../hooks/useFinanceColumns";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { useEmployees } from "@/features/employees/hooks/useEmployees";
import { TransactionDialog } from "./CreateTransactionDialog";
import {
  transactionCreate,
  transactionUpdate,
  transactionDelete,
  transactionsExportExcel,
} from "../api/financeApi";

const FinancePage = () => {
  const toast = useAppToast();

  // ========== Refs & layout ==========
  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    { minHeight: 400, topOffset: 30 },
  );

  // ========== Dialog & edit state ==========
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedTransaction, setSelectedTransaction] =
    useState<TransactionItem | null>(null);
  const handleEdit = useCallback((transaction: TransactionItem) => {
    setSelectedTransaction(transaction);
    setDialogOpen(true);
  }, []);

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
  const [importExcelDialogOpen, setImportExcelDialogOpen] = useState(false);
  const [conversionInitialData, setConversionInitialData] = useState<{
    buildingId?: number | null;
    moneyTypeId?: number | null;
    amount?: string;
  } | null>(null);

  // ========== Stale-while-loading for totals ==========
  const [lastValidMetadata, setLastValidMetadata] = useState<any>(null);
  const [lastValidTotalCount, setLastValidTotalCount] = useState<number>(0);
  const [lastValidDisplayedCount, setLastValidDisplayedCount] =
    useState<number>(0);

  // ========== Filters & transactions ==========
  const filters = useFinanceFilters();
  const filterValues = useMemo(
    () => ({
      search: filters.search,
      filterType: filters.filterType,
      filterMoneyTypeIds: filters.filterMoneyTypeIds,
      filterBuildingIds: filters.filterBuildingIds,
      filterStatus: filters.filterStatus,
      filterFrom: filters.filterFrom,
      filterTo: filters.filterTo,
      filterTagIds: filters.filterTagIds,
    }),
    [
      filters.search,
      filters.filterType,
      filters.filterMoneyTypeIds,
      filters.filterBuildingIds,
      filters.filterStatus,
      filters.filterFrom,
      filters.filterTo,
      filters.filterTagIds,
    ],
  );
  const {
    transactions,
    loading,
    loadingMore,
    hasMore,
    error,
    metadata,
    totalCount,
    refetch,
    observerRef,
  } = useFinanceTransactions(filterValues, sorts);

  useEffect(() => {
    refetch();
  }, []);

  // Update last valid totals when loading finishes
  useEffect(() => {
    if (!loading && transactions.length >= 0) {
      setLastValidMetadata(metadata);
      setLastValidTotalCount(totalCount);
      setLastValidDisplayedCount(transactions.length);
    }
  }, [loading, metadata, totalCount, transactions.length]);

  const { buildings } = useUserBuildings();
  const { data: moneyTypes = [] } = useMoneyTypesQuery();
  const { employees } = useEmployees({ page: 0, size: 1000 });
  const { tags, refetch: refetchTags } = useTags();
  const { sources, refetch: refetchSources } = useTransactionSources();

  const tagOptions = useMemo(() => {
    if (!tags || tags.length === 0) return [];

    return tags.map((tag) => ({
      label: tag.name,
      value: tag.name, // yoki tag.id.toString() ishlatishingiz mumkin
    }));
  }, [tags]);

  const sourceOptions = useMemo(() => {
    if (!sources || sources.length === 0) return [];

    return sources.map((source) => ({
      label: source,
      value: source,
    }));
  }, [sources]);

  // ========== CRUD & file/tag handlers ==========
  const createTransaction = useCallback(
    async (data: TransactionCreateRequest) => {
      try {
        await transactionCreate(data);
        refetch();
        return { success: true };
      } catch (err: any) {
        console.error("Create Error:", err);
        const errorMessage =
          err?.response?.data?.message ||
          err.message ||
          "Транзакция қўшишда хатолик";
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
          err?.response?.data?.message ||
          err.message ||
          "Транзакция янгилашда хатолик";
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
          err?.response?.data?.message ||
          err.message ||
          "Транзакция ўчиришда хатолик";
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
        toast.error("Хатолик", validation.error || "Валидация хатолиги");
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
          toast.success("Муваффақиятли", "Транзакция қўшилди");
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
        };

        const result = await updateTransaction(id, updateData);
        if (result.success) {
          toast.success("Муваффақиятли", "Транзакция янгиланди");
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
          toast.error("Хатолик", result.error || "Янгилашда хатолик");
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
        toast.success("Ўчирилди", "Янги қатор бекор қилинди");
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
        toast.success("Муваффақиятли", "Транзакция ўчирилди");
      } else {
        toast.error("Хатолик", result.error || "Ўчиришда хатолик");
      }
    }
    setDeleteDialog({ open: false });
  }, [deleteDialog, deleteTransaction, toast]);

  const handleExportExcel = useCallback(async () => {
    try {
      await transactionsExportExcel({
        search: filters.search,
        type: filters.filterType as "INCOME" | "EXPENSE" | null,
        moneyTypeIds: filters.filterMoneyTypeIds,
        buildingIds: filters.filterBuildingIds,
        status: filters.filterStatus as
          | "ACCEPTED"
          | "PENDING"
          | "REJECTED"
          | null,
        from: filters.filterFrom || null,
        to: filters.filterTo || null,
        tagIds: filters.filterTagIds,
        sorts: sorts.length > 0 ? sorts : undefined,
      });
      toast.success("Муваффақиятли", "Excel файл юклаб олинди");
    } catch (err: any) {
      console.error("Export Error:", err);
      toast.error("Хатолик", "Excel экспортда хатолик юз берди");
    }
  }, [filters, sorts, toast]);

  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: "asc" | "desc" }>) => {
      setSorts(newSorts);
    },
    [],
  );

  // Handle filter changes - reset page
  const handleFilterChange = useCallback(() => {
    refetch();
  }, [refetch]);

  // ========== Display data (merged with inline edits) ==========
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

  // ========== Table config & column visibility ==========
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

  const actions: DataTableAction<TransactionItem>[] = useMemo(
    () => [
      {
        label: "Сақлаш",
        icon: <Save size={16} className="text-green-600" />,
        variant: "default",
        onClick: (row) => handleSaveRow(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "Бекор қилиш",
        icon: <X size={16} className="text-red-600" />,
        variant: "outline",
        onClick: (row) => handleCancelEdit(row.id),
        show: (row) => modifiedRows.includes(row.id),
      },
      {
        label: "Ўчириш",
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
      actions: [],
      onRowClick: handleEdit,
    }),
    [tableConfig, actions, handleEdit],
  );

  return (
    <div className="w-full flex flex-col bg-gray-50">
      <div className="bg-white px-4 border-b">
        <TotalsFooter
          totals={
            (loading ? lastValidMetadata : metadata)?.other ||
            lastValidMetadata?.other ||
            []
          }
          totalCount={loading ? lastValidTotalCount : totalCount}
          displayedCount={
            loading ? lastValidDisplayedCount : transactions.length
          }
        />
      </div>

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
          filterMoneyTypeIds={filters.filterMoneyTypeIds}
          onFilterMoneyTypeIdsChange={(value) => {
            filters.setFilterMoneyTypeIds(value);
            handleFilterChange();
          }}
          filterBuildingIds={filters.filterBuildingIds}
          onFilterBuildingIdsChange={(value) => {
            filters.setFilterBuildingIds(value);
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
          filterTagIds={filters.filterTagIds}
          onFilterTagIdsChange={(value) => {
            filters.setFilterTagIds(value);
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
          onImportExcelClick={() => setImportExcelDialogOpen(true)}
          onExportExcelClick={handleExportExcel}
        />
      </div>

      {/* Table Container */}
      <div className="flex-1 overflow-y-auto bg-white relative">
        {error ? (
          <FinancePageErrorState error={error} onRetry={refetch} />
        ) : loading && allDisplayData.length === 0 ? (
          <FinancePageLoadingState />
        ) : allDisplayData.length === 0 && !loading ? (
          <FinanceEmptyState onAddNew={handleAddNew} />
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
                stickyHeader={true}
              />

              {hasMore && !loading && allDisplayData.length > 0 && (
                <div
                  ref={observerRef}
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

      <FinanceDeleteConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog((prev) => ({ ...prev, open }))}
        onConfirm={confirmDelete}
      />

      <FinanceImportExcelDialog
        open={importExcelDialogOpen}
        onOpenChange={setImportExcelDialogOpen}
        buildings={buildings}
        defaultBuildingId={
          filters.filterBuildingIds.length > 0
            ? filters.filterBuildingIds[0]
            : buildings.length > 0
              ? buildings[0].id
              : null
        }
        onSuccess={() => {
          refetch();
          refetchTags();
          refetchSources();
        }}
      />

      {/* Currency Conversion Dialog */}
      <CurrencyConversionDialog
        open={currencyConversionDialogOpen}
        onOpenChange={(open) => {
          setCurrencyConversionDialogOpen(open);
          if (!open) {
            setConversionInitialData(null);
          }
        }}
        moneyTypes={moneyTypes}
        buildings={buildings}
        onSuccess={refetch}
        initialData={conversionInitialData}
      />

      <TransactionDialog
        open={dialogOpen}
        onOpenChange={(open) => {
          setDialogOpen(open);
          if (!open) {
            setSelectedTransaction(null);
          }
        }}
        onDelete={async (id) => {
          const result = await deleteTransaction(id);
          if (result.success) {
            toast.success("Муваффақиятли", "Транзакция ўчирилди");
          } else {
            toast.error("Хатолик", result.error || "Ўчиришda хатолик юз берди");
          }
          refetch();
        }}
        buildings={buildings}
        responsiblePersons={employees}
        moneyTypes={moneyTypes}
        tagOptions={tagOptions}
        sourceOptions={sourceOptions}
        initialData={selectedTransaction}
        onConvert={(buildingId, moneyTypeId, amount) => {
          setConversionInitialData({ buildingId, moneyTypeId, amount });
          setCurrencyConversionDialogOpen(true);
        }}
        onSubmit={async (payload, isEdit) => {
          if (isEdit) {
            const result = await updateTransaction(
              selectedTransaction?.id!!,
              payload,
            );
            if (result.success) {
              toast.success("Муваффақиятли", "Транзакция янгиланди");
              if (refetchTags) {
                refetchTags();
              }
            } else {
              toast.error(
                "Хатолик",
                result.error || "Янгиlashda xatolik yuz berdi",
              );
            }
          } else {
            const result = await createTransaction(payload);
            if (result.success) {
              toast.success("Муваффақиятли", "Транзакция қўшилди");
              refetch();
              refetchTags();
              refetchSources();
            } else {
              toast.error(
                "Хатолик",
                result.error || "Qo'shishda xatolik yuz berdi",
              );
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
