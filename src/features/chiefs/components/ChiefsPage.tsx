import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useChiefs, useRoles, useChiefJobs } from "../hooks/useChiefs";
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
import { ChiefsPageErrorState } from "./ChiefsPageErrorState";
import { ChiefDeleteConfirmDialog } from "./ChiefDeleteConfirmDialog";
import { FullNameCell, PhoneCell } from "./ChiefCellRenderers";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { useAppToast } from "@/components/common/toast";
import SalariesTab from "./SalariesTab";

const fmt = (value: number | null | undefined) =>
  value
    ? value.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 3,
      })
    : "0";

type PageTab = "brigadiers" | "salaries";

const ChiefsPage = () => {
  const toast = useAppToast();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState<PageTab>("brigadiers");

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
    { minHeight: 400, topOffset: 0 },
  );

  // ── debounced search ──────────────────────────────────
  const [debouncedSearch, setDebouncedSearch] = useState(filters.searchText);
  useEffect(() => {
    const t = setTimeout(() => setDebouncedSearch(filters.searchText), 400);
    return () => clearTimeout(t);
  }, [filters.searchText]);

  const {
    chiefs,
    header,
    loading,
    error,
    createChief,
    updateChief,
    deleteChief,
    refetch,
  } = useChiefs({
    page,
    size,
    search: debouncedSearch.trim() || undefined,
    buildingId: filters.filterBuildingId,
    job: filters.filterJob.length > 0 ? filters.filterJob : undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
    start: filters.dateFrom || undefined,
    end: filters.dateTo || undefined,
  });

  const { buildings } = useUserBuildings();
  const { chiefRole } = useRoles();
  const { jobs: chiefJobs } = useChiefJobs();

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
          phoneNumber: row.phone,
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
        toast.success("Муваффақиятли", "Биргадор янгиланди");
        setEditingData({});
        setOriginalData(null);
        modal.closeModal();
      } else {
        toast.error("Хатолик", result.error || "Янгилашда хатолик");
      }
    } else {
      const success = await handlers.handleCreate(modal.modalData);
      if (success) modal.closeModal();
    }
  }, [modal, originalData, editingData, updateChief, handlers, toast]);

  // Loading and error states are handled within the content area to prevent full page jump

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
  const tdClass = "px-3 py-2 text-sm text-gray-800 border border-gray-200";

  return (
    <div className="w-full flex flex-col">
      {/* ── TAB BAR ─────────────────────────────────── */}
      <div className="sticky top-0 z-20 bg-white border-b border-gray-200 px-4 pt-3 pb-2">
        <div className="flex items-center gap-1 bg-gray-100 p-0.5 rounded-lg w-fit">
          <button
            onClick={() => setActiveTab("brigadiers")}
            className={`px-5 h-9 rounded-md text-sm font-medium transition-all ${
              activeTab === "brigadiers"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Бригадирлар
          </button>
          <button
            onClick={() => setActiveTab("salaries")}
            className={`px-5 h-9 rounded-md text-sm font-medium transition-all ${
              activeTab === "salaries"
                ? "bg-white text-gray-900 shadow-sm"
                : "text-gray-500 hover:text-gray-700"
            }`}
          >
            Маошлар
          </button>
        </div>
      </div>

      {/* ── TAB CONTENT ──────────────────────────────── */}
      {activeTab === "brigadiers" ? (
        <>
          <div ref={filtersRef} className="sticky top-[52px] z-10 pb-4 bg-white">
            <ChiefFilters
              filterTo={filters.dateTo}
              filterFrom={filters.dateFrom}
              onFilterFromChange={filters.setDateFrom}
              onFilterToChange={filters.setDateTo}
              searchText={filters.searchText}
              onSearchChange={filters.setSearchText}
              filterBuildingId={filters.filterBuildingId}
              onBuildingChange={filters.setFilterBuildingId}
              filterJob={filters.filterJob}
              onJobChange={filters.setFilterJob}
              jobOptions={chiefJobs}
              header={header}
              buildings={buildings}
              page={page}
              size={size}
              total={chiefs.length}
              onPageChange={setPage}
              onSizeChange={setSize}
              onAddNew={modal.openModal}
              onColumnSettingsClick={() => {}}
              onClearFilters={filters.clearFilters}
              hasActiveFilters={filters.hasActiveFilters}
            />
          </div>

          <div
            className="overflow-auto flex-shrink-0 relative"
            style={{ height: tableHeight }}
          >
            {error ? (
              <ChiefsPageErrorState error={error} onRetry={refetch} />
            ) : (
              <table className="w-full border-collapse">
                <thead className="sticky top-0 z-10 bg-white">
                  <tr>
                    <th className={`${thClass} w-10`}>#</th>
                    <th
                      className={`${thClass} cursor-pointer hover:bg-gray-100`}
                      onClick={() => handleSortChange("fullName")}
                    >
                      Бригадир {getSortIndicator("fullName")}
                    </th>
                    <th
                      className={`${thClass} cursor-pointer hover:bg-gray-100`}
                      onClick={() => handleSortChange("phoneNumber")}
                    >
                      Телефон {getSortIndicator("phoneNumber")}
                    </th>
                    <th
                      className={`${thClass} cursor-pointer hover:bg-gray-100`}
                      onClick={() => handleSortChange("jobTitle")}
                    >
                      Касб {getSortIndicator("job")}
                    </th>
                    <th className={`${thClass} hover:bg-gray-100`}>
                      Ишлар сони
                    </th>
                    <th className={`${thClass} hover:bg-gray-100`}>
                      Жами иш
                    </th>
                    <th className={`${thClass} hover:bg-gray-100`}>
                      Олинган аванслар
                    </th>
                    <th className={`${thClass} hover:bg-gray-100`}>
                      Қолган пул
                    </th>
                    <th className={thClass}>Изоҳ</th>
                  </tr>
                </thead>
                <tbody>
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="py-16 text-center">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-500" />
                      </td>
                    </tr>
                  ) : chiefs.length === 0 ? (
                    <tr>
                      <td
                        colSpan={9}
                        className="px-4 py-12 text-center text-gray-400 text-sm"
                      >
                        Маълумот топилмади
                      </td>
                    </tr>
                  ) : (
                    chiefs.map((row: ChiefDisplayItem, index: number) => (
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
                            value={row.phone}
                            row={row}
                            isEditing={editingRowId === row.id}
                            editingData={editingData}
                            onCellEdit={handlers.handleCellEdit}
                            copiedPhone={handlers.copiedPhone}
                            onCopyPhone={handlers.handleCopyPhone}
                          />
                        </td>
                        <td className={tdClass}>{row.job}</td>
                        <td className={`${tdClass} text-center`}>
                          {row.workCount ?? 0}
                        </td>
                        <td className={tdClass}>{fmt(row.total)}</td>
                        <td className={`${tdClass} text-green-600 font-medium`}>
                          {fmt(row.prePayment)}
                        </td>
                        <td className={`${tdClass} text-orange-500 font-medium`}>
                          {fmt(row.rest)}
                        </td>
                        <td
                          className={`${tdClass} text-gray-500 text-xs max-w-[150px] truncate`}
                        >
                          {row.comment ?? "—"}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            )}
          </div>
        </>
      ) : (
        <SalariesTab />
      )}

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
