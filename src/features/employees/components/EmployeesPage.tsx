/**
 * Xodimlar sahifasi – xodimlar ro'yxati, filterlar, jadval, yaratish modali.
 *
 * Struktura:
 * - EmployeeFilters: qidiruv, status, bino, rol, "Ustunlar", "Yangi xodim"
 * - DataTable: jadval (tahrirlash, o'chirish, ustunlar visibility)
 * - ColumnVisibilityDialog: ustunlarni yashirish/tartiblash
 * - EmployeeCreateModal: yangi xodim yaratish
 * - EmployeeDeleteConfirmDialog: o'chirish tasdiqlash
 */
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { DataTable } from "@/components/common/data-table";
import { useEmployees, useMoneyTypesQuery } from "../hooks/useEmployees";
import { useRoles } from "@/hooks/common/useRoles";
import { useEmployeeFilters } from "../hooks/useEmployeeFilters";
import { useEmployeeColumns } from "../hooks/useEmployeeColumns";
import { useEmployeeHandlers } from "../hooks/useEmployeeHandlers";
import { useEmployeesPageCreateModal } from "../hooks/useEmployeesPageCreateModal";
import { createEmployeesTableConfig } from "../config/employeesTableConfig";
import {
  getRoleLabelByRoleName,
  getBackendRoleName,
} from "../utils/employeeUtils";
import { EmployeeFilters } from "./EmployeeFilters";
import { EmployeeCreateModal } from "./EmployeeCreateModal";
import { EmployeesPageLoadingState } from "./EmployeesPageLoadingState";
import { EmployeesPageErrorState } from "./EmployeesPageErrorState";
import { EmployeeDeleteConfirmDialog } from "./EmployeeDeleteConfirmDialog";
import { ColumnVisibilityDialog } from "@/components/common/column-visibility-dialog";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import type { EmployeeItem } from "../types/index";
import { useUserBuildings } from "@/hooks/common/useBuildings";

/** Rol dropdown da ko'rsatilmaydigan rollar */
const EXCLUDED_ROLES = ["app_chief"];

const PAGE_SIZE = 20;

const EmployeesPage = () => {
  // ========== Filterlar (localStorage bilan) ==========
  const filters = useEmployeeFilters();

  // ========== Sort ==========
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: "asc" | "desc" }>
  >([]);

  // ========== Jadval tahrirlash state ==========
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<EmployeeItem>>
  >({});

  // ========== Ustunlar dialog ==========
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  // ========== Layout ==========
  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    },
  );

  // ========== Ma'lumotlar (infinite scroll) ==========
  const {
    employees,
    loading,
    loadingMore,
    hasMore,
    fetchNextPage,
    error,
    metadata,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    refetch,
  } = useEmployees({
    size: PAGE_SIZE,
    search: filters.searchText.trim() || undefined,
    status: filters.filterStatus as "ACTIVE" | "DISABLED" | "DELETED" | null,
    buildingId: filters.filterBuildingId,
    role: filters.filterRole,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

  // ========== Infinite scroll observer ==========
  const observerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = observerRef.current;
    if (!el || !hasMore || loading || loadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !loadingMore) {
          fetchNextPage();
        }
      },
      { threshold: 0.1 },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, loading, loadingMore, fetchNextPage]);

  const { buildings } = useUserBuildings();
  const { data: moneyTypes = [] } = useMoneyTypesQuery();
  const { roles } = useRoles();

  // ========== Create modal ==========
  const createModal = useEmployeesPageCreateModal({
    createEmployee,
    updateEmployee,
    refetch,
  });

  // ========== Derived: chief rol, filtrlangan rollar va xodimlar ==========
  const chiefRole = useMemo(
    () => roles.find((r) => r.name?.toLowerCase() === "app_chief"),
    [roles],
  );

  const filteredRoles = useMemo(
    () =>
      roles.filter((r) => {
        const name = r.name?.toLowerCase();
        return (
          name !== "app_chief" &&
          name !== "offline_access" &&
          name !== "default-roles-prodrealm"
        );
      }),
    [roles],
  );

  const filteredEmployees = useMemo(
    () =>
      employees.filter((emp: EmployeeItem) => {
        if (!chiefRole) return true;
        return !emp.roles?.some((r) => String(r.id) === String(chiefRole.id));
      }),
    [employees, chiefRole],
  );

  // ========== Dropdown options ==========
  const moneyTypeOptions = useMemo(
    () =>
      moneyTypes.map((m) => ({
        label: m.code,
        value: String(m.id),
      })),
    [moneyTypes],
  );

  const buildingOptions = useMemo(
    () => buildings.map((b) => ({ label: b.name, value: String(b.id) })),
    [buildings],
  );

  const roleOptions = useMemo(
    () =>
      filteredRoles
        .filter((r) => !EXCLUDED_ROLES.includes(r.name))
        .map((r) => ({
          label: getRoleLabelByRoleName(r.name),
          value: String(r.id),
          name: getBackendRoleName(r.name),
        })),
    [filteredRoles],
  );

  // ========== Jadval handlerlar ==========
  const handlers = useEmployeeHandlers({
    employees,
    editingData,
    modifiedRows,
    roles: filteredRoles,
    setEditingData,
    setModifiedRows,
    createEmployee,
    updateEmployee,
    deleteEmployee,
    refetch,
  });

  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: "asc" | "desc" }>) => {
      setSorts(newSorts);
    },
    [],
  );

  // ========== Jadval konfiguratsiyasi ==========
  const tableConfig = useMemo(
    () =>
      createEmployeesTableConfig({
        modifiedRows,
        editingData,
        visiblePasswords: handlers.visiblePasswords,
        copiedPhone: handlers.copiedPhone,
        moneyTypeOptions,
        moneyTypes,
        buildings,
        roles: filteredRoles,
        onCellEdit: handlers.handleCellEdit,
        onCopyPhone: handlers.handleCopyPhone,
        onTogglePasswordVisibility: handlers.togglePasswordVisibility,
        onRoleChange: handlers.handleRoleChange,
        onRowClick: createModal.openEditModal,
        onSortChange: handleSortChange,
      }),
    [
      modifiedRows,
      editingData,
      handlers.visiblePasswords,
      handlers.copiedPhone,
      handlers.handleCellEdit,
      handlers.handleCopyPhone,
      handlers.togglePasswordVisibility,
      handlers.handleRoleChange,
      createModal.openEditModal,
      moneyTypeOptions,
      moneyTypes,
      buildings,
      filteredRoles,
      handleSortChange,
    ],
  );

  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useEmployeeColumns(tableConfig.columns);

  // ========== Jadvalga chiqadigan ma'lumot (tahrirlangan + yangi qatorlar) ==========
  const displayData = useMemo(
    () =>
      filteredEmployees.map((emp: EmployeeItem) => {
        const edited = editingData[emp.id];
        return edited ? { ...emp, ...edited } : emp;
      }),
    [filteredEmployees, editingData],
  );

  const newRows = useMemo(
    () =>
      Object.entries(editingData)
        .filter(([id]) => Number(id) < 0)
        .map(([id, data]) => ({ id: Number(id), ...data }) as EmployeeItem),
    [editingData],
  );

  const allDisplayData = useMemo(
    () => [...newRows, ...displayData],
    [newRows, displayData],
  );

  // ========== Asosiy render ==========
  return (
    <div className="w-full flex flex-col">
      <div
        ref={filtersRef}
        className="flex-shrink-0 flex items-center w-full sticky top-0 z-10 pb-4 bg-white"
      >
        <EmployeeFilters
          searchText={filters.searchText}
          onSearchChange={filters.setSearchText}
          filterStatus={filters.filterStatus}
          onStatusChange={filters.setFilterStatus}
          filterBuildingId={filters.filterBuildingId}
          onBuildingChange={filters.setFilterBuildingId}
          filterRole={filters.filterRole}
          onRoleChange={filters.setFilterRole}
          buildings={buildings}
          roles={filteredRoles}
          page={0}
          size={PAGE_SIZE}
          total={metadata.total}
          onPageChange={() => {}}
          onSizeChange={() => {}}
          onAddNew={createModal.openModal}
          onColumnSettingsClick={() => setColumnVisibilityDialogOpen(true)}
          onClearFilters={filters.clearFilters}
          hasActiveFilters={filters.hasActiveFilters}
        />
      </div>

      <div
        className="overflow-y-auto overflow-x-auto flex-shrink-0 relative"
        style={{ height: tableHeight }}
      >
        {error ? (
          <EmployeesPageErrorState error={error} onRetry={refetch} />
        ) : loading && allDisplayData.length === 0 ? (
          <EmployeesPageLoadingState />
        ) : (
          <>
            <DataTable
              data={allDisplayData}
              config={tableConfig}
              onCellEdit={handlers.handleCellEdit}
              modifiedRows={modifiedRows}
              storageKey="employees-table-widths"
              visibleColumns={
                visibleColumns.length > 0 ? visibleColumns : undefined
              }
              columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              currentSorts={sorts}
              stickyHeader={true}
            />
            {/* Infinite scroll trigger */}
            <div ref={observerRef} className="h-4" />
            {loadingMore && (
              <div className="flex justify-center py-4">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#635bff]" />
              </div>
            )}
          </>
        )}
      </div>

      {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={columnVisibilityDialogOpen}
          onOpenChange={setColumnVisibilityDialogOpen}
          columns={tableConfig.columns}
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey="employees-table-columns"
        />
      )}

      <EmployeeCreateModal
        open={createModal.open}
        onOpenChange={createModal.setOpen}
        modalData={createModal.modalData}
        onModalDataChange={createModal.setModalData}
        buildingOptions={buildingOptions}
        roleOptions={roleOptions}
        onCreate={createModal.submitCreate}
        onEdit={createModal.submitEdit}
        isEditMode={createModal.isEditMode}
        onClose={createModal.closeModal}
        onDelete={() => {
          if (createModal.editingEmployeeId !== null) {
            createModal.closeModal();
            handlers.handleDeleteClick(createModal.editingEmployeeId);
          }
        }}
      />

      <EmployeeDeleteConfirmDialog
        open={handlers.deleteDialog.open}
        onOpenChange={(open) =>
          handlers.setDeleteDialog({ ...handlers.deleteDialog, open })
        }
        onConfirm={handlers.confirmDelete}
        employeeName={handlers.deleteDialog.fullName}
      />
    </div>
  );
};

export default EmployeesPage;
