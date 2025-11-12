import { useState, useMemo, useCallback, useEffect } from "react";
import { useWorks } from "../hooks/useWorks";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import { useAppToast } from "@/components/common/Toast";
import { DataTable } from "@/components/common/DataTable";
import type { WorkItem } from "../types/works";
import { createMoneyRequest } from "../api/moneyRequestApi";
import { uploadWorkImage, attachResourcesToWork } from "../api/worksApi";
import WorkOrderResourcePooling from "./WorkOrderResourcePooling";
import type { WorkOrderResourceItem } from "../types/works";
import { api } from "@/shared/lib/axios";
import { validateWorkItem } from "../utils/workValidation";
import { WorksNavigation } from "./WorksNavigation";
import { WorksFilters } from "./WorksFilters";
import { LoadingSpinner } from "./LoadingSpinner";
import { ErrorDisplay } from "./ErrorDisplay";
import { MoneyRequestDialog } from "./MoneyRequestDialog";
import { WorkReportDialog } from "./WorkReportDialog";
import { useWorkColumns } from "../config/worksTableConfig";
import { useWorkActions } from "../config/worksTableConfig";

const WorksPage = () => {
  const toast = useAppToast();
  
  // Filter States
  // localStorage dan filterlarni yuklash (faqat bir marta component mount bo'lganda)
  const getInitialFilters = (): {
    search: string;
    selectedBoss: string;
    selectedBuilding: string;
    selectedStatus: string;
  } => {
    try {
      const saved = localStorage.getItem("works-page-filters");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          search: parsed.search || "",
          selectedBoss: parsed.selectedBoss || "",
          selectedBuilding: parsed.selectedBuilding || "",
          selectedStatus: parsed.selectedStatus || "",
        };
      }
    } catch (error) {
      console.error("Filterlarni yuklashda xatolik:", error);
    }
    return {
      search: "",
      selectedBoss: "",
      selectedBuilding: "",
      selectedStatus: "",
    };
  };

  // Bir marta localStorage dan yuklash
  const initialFilters = getInitialFilters();
  const [search, setSearch] = useState(initialFilters.search);
  const [selectedBoss, setSelectedBoss] = useState<string>(initialFilters.selectedBoss);
  const [selectedBuilding, setSelectedBuilding] = useState<string>(initialFilters.selectedBuilding);
  const [selectedStatus, setSelectedStatus] = useState<string>(initialFilters.selectedStatus);

  // Filterlarni localStorage ga saqlash
  useEffect(() => {
    try {
      const filtersToSave = {
        search,
        selectedBoss,
        selectedBuilding,
        selectedStatus,
      };
      localStorage.setItem("works-page-filters", JSON.stringify(filtersToSave));
    } catch (error) {
      console.error("Filterlarni saqlashda xatolik:", error);
    }
  }, [search, selectedBoss, selectedBuilding, selectedStatus]);
  
  const [moneyDialogOpen, setMoneyDialogOpen] = useState(false);
  const [moneyRequestWork, setMoneyRequestWork] = useState<WorkItem | null>(null);
  
  const [resourceDialogOpen, setResourceDialogOpen] = useState(false);
  const [resourceDialogKey, setResourceDialogKey] = useState(0);
  const [selectedWorkForResource, setSelectedWorkForResource] = useState<WorkItem | null>(null);

  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<Record<number, Partial<WorkItem>>>({});

  const [reportOpen, setReportOpen] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<any | null>(null);
  const [reportWorkOrderId, setReportWorkOrderId] = useState<number | null>(null);
  const [reportBossInfo, setReportBossInfo] = useState<WorkItem | null>(null);

  const { works, loading, error, updateWorkItem, deleteWorkItem, refetch } = useWorks({
    page: 0,
    size: 1000,
    search: search || undefined,
    bossId: selectedBoss && selectedBoss !== "all" ? parseInt(selectedBoss) : undefined,
    buildingId: selectedBuilding && selectedBuilding !== "all" ? parseInt(selectedBuilding) : undefined,
    status: selectedStatus && selectedStatus !== "all" ? selectedStatus : undefined,
  });

  const { buildings } = useBuildings();
  const { unit: units } = useUnits();

  const uniqueBosses = useMemo(
    () =>
      Array.from(
        new Map(
          works.map((work) => [work.boosId, { id: work.boosId, name: work.bossName }])
        ).values()
      ),
    [works]
  );

  const handleCellEdit = useCallback(
    (id: number | string, field: keyof WorkItem, value: any) => {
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
    [modifiedRows]
  );

  const handleRowClick = useCallback(
    (row: WorkItem) => {
      if (modifiedRows.includes(row.id)) {
        return;
      }

      setEditingData((prev) => ({
        ...prev,
        [row.id]: { ...row },
      }));
      setModifiedRows((prev) => [...prev, row.id]);
    },
    [modifiedRows]
  );

  const handleSaveRow = useCallback(
    async (id: number) => {
      const editedData = editingData[id];
      const originalWork = works.find((w) => w.id === id);

      if (!editedData || !originalWork) {
        toast.error("Хатолик", "Ўзгаришлар топилмади");
        return;
      }

      const mergedData = { ...originalWork, ...editedData };
      const validation = validateWorkItem(mergedData, originalWork);

      if (!validation.isValid) {
        toast.error("Хатолик", validation.error || "Валидация хатолиги");
        return;
      }

      const updateData = {
        workTypeId: mergedData.workTypeId,
        bossName: mergedData.bossName,
        boosId: mergedData.boosId,
        unitId: mergedData.unitId,
        amount: mergedData.amount,
        unitPrice: mergedData.unitPrice,
        status: mergedData.status,
        requisitionStatus: originalWork.requisitionStatus,
        moneyTypeId: mergedData.moneyTypeId,
        requiredWorkId: originalWork.requiredWorkId,
        requisitionId: originalWork.requisitionId,
        start: mergedData.start,
        end: mergedData.end,
        comment: mergedData.comment,
      };

      const result = await updateWorkItem(id, updateData);

      if (result.success) {
        toast.success("Муффақиятли", "Иш янгиланди");
        setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
        setEditingData((prev) => {
          const newData = { ...prev };
          delete newData[id];
          return newData;
        });
      } else {
        toast.error("Xatolik", result.error || "Yangilashda xatolik");
      }
    },
    [editingData, works, updateWorkItem, toast]
  );

  const handleCancelEdit = useCallback((id: number) => {
    setEditingData((prev) => {
      const newData = { ...prev };
      delete newData[id];
      return newData;
    });
    setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
  }, []);

  const handleRequestMoney = useCallback((work: WorkItem) => {
    setMoneyRequestWork(work);
    setMoneyDialogOpen(true);
  }, []);

  const handleSubmitMoneyRequest = useCallback(
    async (amount: number) => {
      if (!moneyRequestWork) return;

      try {
        await createMoneyRequest(moneyRequestWork.requisitionId, moneyRequestWork.id, {
          amount,
          moneyTypeId: moneyRequestWork.moneyTypeId || 1,
        });
        toast.success("Муваффақиятли", "Пул сўрови юборилди");
        await refetch();
      } catch (e: any) {
        const msg = e?.response?.data?.message || e.message || "Сўров юборишда хатолик";
        toast.error("Хатолик", msg);
        throw e;
      }
    },
    [moneyRequestWork, refetch, toast]
  );

  const handleAttachResource = useCallback((work: WorkItem) => {
    setSelectedWorkForResource(work);
    setResourceDialogKey((k) => k + 1);
    setResourceDialogOpen(true);
  }, []);

  const handleSaveResources = useCallback(
    async (payload: {
      materials: WorkOrderResourceItem[];
      instruments: WorkOrderResourceItem[];
      techniques: WorkOrderResourceItem[];
    }) => {
      if (!selectedWorkForResource) return;

      try {
        const allResources = [
          ...payload.materials,
          ...payload.instruments,
          ...payload.techniques,
        ];

        const resourcesToSend = allResources
          .filter((item) => (item.amount || 0) > 0)
          .map((item) => ({
            resourceTypeId: item.resourceTypeId,
            unitPrice: item.price || 0,
            amount: item.amount || 0,
            moneyTypeId: item.moneyTypeId,
            workOrderId: selectedWorkForResource.id,
          }));

        if (resourcesToSend.length === 0) {
          toast.error(
            "Хатолик",
            "Камида битта ресурс танлаш ва миқдорни киритиш керак"
          );
          return;
        }

        await attachResourcesToWork(resourcesToSend);
        toast.success("Муваффақиятли", "Ресурслар бириктирилди");
        await refetch();
        setResourceDialogOpen(false);
        setSelectedWorkForResource(null);
      } catch (error: any) {
        console.error("Resurs biriktirish xatosi:", error);
        const errorMessage =
          error?.response?.data?.message ||
          error.message ||
          "Ресурсларни бириктиришда хатолик юз берди";
        toast.error("Хатолик", errorMessage);
      }
    },
    [selectedWorkForResource, refetch, toast]
  );

  const handleUploadImage = useCallback(
    async (work: WorkItem) => {
      const input = document.createElement("input");
      input.type = "file";
      input.accept = "image/*";
      input.style.display = "none";

      input.onchange = async (e: Event) => {
        const target = e.target as HTMLInputElement;
        const file = target.files?.[0];

        if (file) {
          try {
            await uploadWorkImage(work.id, file);
            toast.success("Муваффақиятли", "Расм юкланди!");
            await refetch();
          } catch (error: any) {
            console.error("Rasm yuklash xatosi:", error);
            const errorMessage =
              error?.response?.data?.message ||
              error.message ||
              "Расм юклашда хатолик юз берди";
            toast.error("Хатолик", errorMessage);
          }
        }

        document.body.removeChild(input);
      };

      document.body.appendChild(input);
      input.click();
    },
    [refetch, toast]
  );

  const handleDelete = useCallback(
    async (work: WorkItem) => {
      if (window.confirm("Ишни ўчиришни хоҳлайсизми?")) {
        const result = await deleteWorkItem(work.id);
        if (result.success) {
          toast.success("Муваффақиятли", "Иш муваффақиятли ўчирилди");
        } else {
          toast.error("Xatolik", result.error || "Ўчиришда хатолик");
        }
      }
    },
    [deleteWorkItem, toast]
  );

  const handleViewReport = useCallback(
    async (row: WorkItem) => {
      try {
        setReportLoading(true);
        setReportOpen(true);
        setReportWorkOrderId(row.id);
        setReportBossInfo(row);
        const res = await api.get(`/reports/works/chiefs/${row.boosId}`, {
          params: { workOrderId: row.id },
        });
        setReportData(res.data?.data || null);
      } catch (e) {
        setReportData(null);
        toast.error("Xatolik", "Hisobot yuklashda xatolik");
      } finally {
        setReportLoading(false);
      }
    },
    [toast]
  );

  const displayData = useMemo(
    () =>
      works.map((work) => {
        const edited = editingData[work.id];
        return edited ? { ...work, ...edited } : work;
      }),
    [works, editingData]
  );

  const columns = useWorkColumns(modifiedRows, editingData, units, handleCellEdit);
  const actions = useWorkActions(
    modifiedRows,
    handleSaveRow,
    handleCancelEdit,
    handleRequestMoney,
    handleAttachResource,
    handleViewReport,
    handleUploadImage,
    handleDelete
  );

  return (
    <div className="">
      <div className="bg-white rounded-lg shadow-sm">
        <WorksNavigation />
        <WorksFilters
          search={search}
          onSearchChange={setSearch}
          selectedBoss={selectedBoss}
          onBossChange={setSelectedBoss}
          selectedBuilding={selectedBuilding}
          onBuildingChange={setSelectedBuilding}
          selectedStatus={selectedStatus}
          onStatusChange={setSelectedStatus}
          bosses={uniqueBosses}
          buildings={buildings}
        />

        <div className="p-4">
          {loading ? (
            <LoadingSpinner />
          ) : error ? (
            <ErrorDisplay message={error} />
          ) : (
            <>
              <DataTable
                data={displayData}
                config={{
                  columns,
                  actions,
                  enablePagination: false,
                  emptyMessage: "Маълумот топилмади",
                  onRowClick: handleRowClick,
                }}
                onCellEdit={handleCellEdit}
                modifiedRows={modifiedRows}
                storageKey="works-table-widths"
              />
              {works.length > 0 && (
                <div className="mt-4 px-2">
                  <p className="text-sm text-gray-600">
                    Жами: <span className="font-semibold">{works.length}</span> та иш
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <MoneyRequestDialog
        open={moneyDialogOpen}
        onOpenChange={setMoneyDialogOpen}
        work={moneyRequestWork}
        onSubmit={handleSubmitMoneyRequest}
      />

      <WorkReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        workOrderId={reportWorkOrderId}
        reportData={reportData}
        reportLoading={reportLoading}
        bossInfo={reportBossInfo}
      />

      <WorkOrderResourcePooling
        key={resourceDialogKey}
        open={resourceDialogOpen}
        onOpenChange={setResourceDialogOpen}
        onSave={handleSaveResources}
        requiredWorkId={selectedWorkForResource?.requiredWorkId}
      />
    </div>
  );
};

export default WorksPage;
