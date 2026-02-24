/**
 * Brigadirlar sahifasi – oddiy table, qator bosilsa → /chiefs/:id
 */
import { useState, useMemo, useCallback, useRef } from "react";
import { useNavigate } from "react-router-dom";
import { useChiefs, useRoles } from "../hooks/useChiefs";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useChiefsPageFilters } from "../hooks/useChiefsPageFilters";
import { useChiefsPageModal } from "../hooks/useChiefsPageModal";
import { useChiefHandlers } from "../hooks/useChiefHandlers";
import type {
  ChiefItem,
  ChiefDisplayItem,
  ChiefUpdateRequest,
} from "../types/index";
import { ChiefFilters } from "./ChiefFilters";
import { ChiefCreateModal } from "./ChiefCreateModal";
import { ChiefsPageLoadingState } from "./ChiefsPageLoadingState";
import { ChiefsPageErrorState } from "./ChiefsPageErrorState";
import { ChiefDeleteConfirmDialog } from "./ChiefDeleteConfirmDialog";
import { FullNameCell, PhoneCell } from "./ChiefCellRenderers";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { useAppToast } from "@/components/common/Toast";

const fmt = (value: number) =>
  value
    ? value.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 3,
      })
    : "0";

const ChiefsPage = () => {
  const toast = useAppToast();
  const navigate = useNavigate();

  const filters = useChiefsPageFilters();

  const [page, setPage] = useState(0);
  const [size, setSize] = useState(100);
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: "asc" | "desc" }>
  >([]);

  const [editingRowId, setEditingRowId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<Partial<ChiefItem>>({});
  const [originalData, setOriginalData] = useState<ChiefItem | null>(null);
  const [_showPasswordEdit, setShowPasswordEdit] = useState(false);

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    },
  );

  const {
    chiefs,
    loading,
    error,
    metadata,
    createChief,
    updateChief,
    deleteChief,
    refetch,
  } = useChiefs({
    page,
    size,
    search: filters.searchText.trim() || undefined,
    status: filters.filterStatus as "ACTIVE" | "INACTIVE" | null,
    buildingId: filters.filterBuildingId,
    sorts: sorts.length > 0 ? sorts : undefined,
    start: filters.dateFrom,
    end: filters.dateTo,
  });

  const { buildings } = useUserBuildings();
  const { chiefRole } = useRoles();

  const modal = useChiefsPageModal({
    buildings,
    setOriginalData,
    setEditingData,
  });

  const handlers = useChiefHandlers({
    editingRowId,
    editingData,
    originalData,
    chiefRole,
    setEditingRowId,
    setEditingData,
    setOriginalData,
    setShowPasswordEdit,
    createChief,
    updateChief,
    deleteChief,
  });

  const handleRowClick = useCallback(
    (row: ChiefDisplayItem) => {
      navigate(`/chiefs/${row.id}`, {
        state: {
          fullName: row.fullName,
          job: row.job,
          phoneNumber: row.phoneNumber,
        },
      });
    },
    [navigate],
  );

  const handleSortChange = useCallback((field: string) => {
    setSorts((prev) => {
      const existing = prev.find((s) => s.field === field);
      if (!existing) return [{ field, direction: "asc" }];
      if (existing.direction === "asc") return [{ field, direction: "desc" }];
      return [];
    });
    setPage(0);
  }, []);

  const buildingOptions = useMemo(
    () => buildings.map((b) => ({ label: b.name, value: String(b.id) })),
    [buildings],
  );

  const handleCreateSubmit = useCallback(async () => {
    if (modal.isEditing) {
      const updateData: ChiefUpdateRequest = {
        fullName: modal.modalData.fullName,
        phoneNumber: modal.modalData.phoneNumber,
        password: originalData!.password,
        buildingIds: modal.modalData.buildingIds,
        salary: originalData!.salary,
        moneyTypeId: originalData!.moneyTypeId,
        jobTitle: editingData.jobTitle || "",
        roles: originalData!.roles || [],
        comment: editingData.comment || "",
        status:
          modal.modalData.status !== undefined
            ? modal.modalData.status
            : originalData!.status,
      };
      const result = await updateChief(editingData.id!, updateData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Birgador yangilandi");
        setEditingData({});
        setOriginalData(null);
        modal.closeModal();
      } else {
        toast.error("Xatolik", result.error || "Yangilashda xatolik");
      }
    } else {
      const success = await handlers.handleCreate(modal.modalData);
      if (success) modal.closeModal();
    }
  }, [modal, originalData, editingData, updateChief, handlers, toast]);

  if (loading && chiefs.length === 0) return <ChiefsPageLoadingState />;
  if (error) return <ChiefsPageErrorState error={error} onRetry={refetch} />;

  const getSortIndicator = (field: string) => {
    const s = sorts.find((s) => s.field === field);
    if (!s) return <span className="text-gray-300 ml-1">↕</span>;
    return (
      <span className="text-blue-500 ml-1">
        {s.direction === "asc" ? "↑" : "↓"}
      </span>
    );
  };

  const thClass =
    "px-3 py-2 text-left text-xs font-semibold text-gray-600 uppercase tracking-wide bg-gray-50 border border-gray-200 whitespace-nowrap";
  const tdClass =
    "px-3 py-2 text-sm text-gray-800 border border-gray-200";

  return (
    <div className="w-full flex flex-col">
      <div ref={filtersRef} className="sticky top-0 z-10 pb-4 bg-white">
        <ChiefFilters
          filterTo={filters.dateTo}
          filterFrom={filters.dateFrom}
          onFilterFromChange={filters.setDateFrom}
          onFilterToChange={filters.setDateTo}
          searchText={filters.searchText}
          onSearchChange={filters.setSearchText}
          filterStatus={filters.filterStatus}
          onStatusChange={filters.setFilterStatus}
          filterBuildingId={filters.filterBuildingId}
          onBuildingChange={filters.setFilterBuildingId}
          buildings={buildings}
          page={page}
          size={size}
          total={metadata.total}
          onPageChange={setPage}
          onSizeChange={setSize}
          onAddNew={modal.openModal}
          onColumnSettingsClick={() => {}}
          onClearFilters={filters.clearFilters}
          hasActiveFilters={filters.hasActiveFilters}
        />
      </div>

      <div
        className="overflow-auto flex-shrink-0"
        style={{ height: tableHeight }}
      >
        <table className="w-full border-collapse">
          <thead className="sticky top-0 z-10">
            <tr>
              <th className={`${thClass} w-10`}>#</th>
              <th
                className={`${thClass} cursor-pointer hover:bg-gray-100`}
                onClick={() => handleSortChange("fullName")}
              >
                Ф.И.Ш {getSortIndicator("fullName")}
              </th>
              <th
                className={`${thClass} cursor-pointer hover:bg-gray-100`}
                onClick={() => handleSortChange("phoneNumber")}
              >
                Телефон {getSortIndicator("phoneNumber")}
              </th>
              <th
                className={`${thClass} cursor-pointer hover:bg-gray-100`}
                onClick={() => handleSortChange("job")}
              >
                Касби {getSortIndicator("job")}
              </th>
              <th className={thClass}>Жами сумма</th>
              <th
                className={`${thClass} cursor-pointer hover:bg-gray-100`}
                onClick={() => handleSortChange("made")}
              >
                Олган сумма {getSortIndicator("made")}
              </th>
              <th
                className={`${thClass} cursor-pointer hover:bg-gray-100`}
                onClick={() => handleSortChange("rest")}
              >
                Қолган сумма {getSortIndicator("rest")}
              </th>
            </tr>
          </thead>
          <tbody>
            {chiefs.length === 0 ? (
              <tr>
                <td
                  colSpan={7}
                  className="px-4 py-12 text-center text-gray-400 text-sm"
                >
                  Маълумот топилмади
                </td>
              </tr>
            ) : (
              chiefs.map((row, index) => (
                <tr
                  key={row.id}
                  onClick={() => handleRowClick(row)}
                  className="hover:bg-gray-100 bg-white cursor-pointer transition-colors"
                >
                  <td className={`${tdClass} text-gray-400 text-center`}>
                    {page * size + index + 1}
                  </td>
                  <td className={tdClass}>
                    <FullNameCell
                      value={row.fullName}
                      row={row}
                      isEditing={editingRowId === row.id}
                      editingData={editingData}
                      onCellEdit={handlers.handleCellEdit}
                    />
                  </td>
                  <td className={tdClass}>
                    <PhoneCell
                      value={row.phoneNumber}
                      row={row}
                      isEditing={editingRowId === row.id}
                      editingData={editingData}
                      onCellEdit={handlers.handleCellEdit}
                      copiedPhone={handlers.copiedPhone}
                      onCopyPhone={handlers.handleCopyPhone}
                    />
                  </td>
                  <td className={tdClass}>{row.job}</td>
                  <td className={tdClass}>{fmt(row.total || 0)}</td>
                  <td className={`${tdClass} text-green-600 font-medium`}>
                    {fmt(row.made || 0)}
                  </td>
                  <td className={`${tdClass} text-orange-500 font-medium`}>
                    {fmt(row.rest || 0)}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <ChiefCreateModal
        isEditing={modal.isEditing}
        open={modal.open}
        onOpenChange={modal.setOpen}
        modalData={modal.modalData}
        onModalDataChange={modal.setModalData}
        buildingOptions={buildingOptions}
        onCreate={handleCreateSubmit}
        onClose={modal.closeModal}
      />

      <ChiefDeleteConfirmDialog
        open={handlers.deleteDialog.open}
        onOpenChange={(open) =>
          handlers.setDeleteDialog({ ...handlers.deleteDialog, open })
        }
        onConfirm={handlers.confirmDelete}
      />
    </div>
  );
};

export default ChiefsPage;
