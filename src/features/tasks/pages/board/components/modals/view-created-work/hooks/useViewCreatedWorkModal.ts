/**
 * ViewCreatedWorkModal uchun barcha state, effect va handlerlar.
 */
import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useAppToast } from "@/components/common/toast";
import { api } from "@/shared/lib/axios";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import {
  getCreatedWorkDetail,
  getRequiredResourcesForCreatedWork,
  getWorkOrderResourcesByRequiredWorkId,
  consumeResourcesToWorkOrder,
  getWorkReportByRequiredWorkId,
  uploadWorkOrderDocument,
  type CreatedWorkDetail,
  type RequiredResourceItem,
  type WorkOrderResourceHistoryItem,
  type Files,
} from "../api";
import type { BoardWorkItem } from "../types";

export interface UseViewCreatedWorkModalProps {
  open: boolean;
  work: BoardWorkItem | null;
}

export interface UseViewCreatedWorkModalReturn {
  fetching: boolean;
  workDetail: CreatedWorkDetail | null;
  buildingId: number | null;
  setBuildingId: (id: number | null) => void;
  buildingSectionId: number | null;
  setBuildingSectionId: (id: number | null) => void;

  detailsOpen: boolean;
  setDetailsOpen: (open: boolean) => void;
  resourcesOpen: boolean;
  setResourcesOpen: (open: boolean) => void;
  historyOpen: boolean;
  setHistoryOpen: (open: boolean) => void;
  filesOpen: boolean;
  setFilesOpen: (open: boolean) => void;

  resourcesTab: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
  setResourcesTab: (tab: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE") => void;
  resourcesSearch: string;
  setResourcesSearch: (value: string) => void;
  resourcesItems: RequiredResourceItem[];
  resourcesLoading: boolean;
  resourcesError: string | null;
  resourcesTotal: number;
  selectedResourceIds: number[];
  quantities: Record<number, number>;
  consumeLoading: boolean;
  summaryResourceItems: RequiredResourceItem[];
  canManageResources: boolean;

  toggleResourceSelect: (
    resourceTypeId: number,
    item: RequiredResourceItem,
  ) => void;
  updateResourceQuantity: (resourceTypeId: number, value: number) => void;
  handleConsumeResources: () => Promise<void>;

  historyTab: "all" | "material" | "instrument" | "technique";
  setHistoryTab: (tab: "all" | "material" | "instrument" | "technique") => void;
  historyItems: WorkOrderResourceHistoryItem[];
  historyLoading: boolean;
  historyError: string | null;

  files: Files[];
  filesLoading: boolean;
  filesError: string | null;
  fileUploading: boolean;
  handleFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => Promise<void>;
  handleRemoveFile: (path: string) => Promise<boolean>;
  /** Faylni shu brauzer oynasida yuklab olish (yangi tab ochilmaydi) */
  handleFileDownload: (url: string, name: string) => void | Promise<void>;
  imageModalOpen: boolean;
  setImageModalOpen: (open: boolean) => void;
  imagePreviewUrl: string;
  setImagePreviewUrl: (url: string) => void;
  reportOpen: boolean;
  setReportOpen: (open: boolean) => void;
  reportLoading: boolean;
  reportData: any | null;
  reportBossName: string;

  buildings: ReturnType<typeof useUserBuildings>["buildings"];
  buildingSection: ReturnType<typeof useBuildingSection>["buildingSection"];

  formatDate: (dateString: string | null | undefined) => string;
  formatNumber: (value: number | null | undefined) => string;
  formatNumberWithDecimals: (value: number | null | undefined) => string;
  formatFileSize: (bytes: number) => string;
}

export function useViewCreatedWorkModal({
  open,
  work,
}: UseViewCreatedWorkModalProps): UseViewCreatedWorkModalReturn {
  const [fetching, setFetching] = useState(false);
  const [workDetail, setWorkDetail] = useState<CreatedWorkDetail | null>(null);
  const [buildingId, setBuildingId] = useState<number | null>(null);
  const [buildingSectionId, setBuildingSectionId] = useState<number | null>(
    null,
  );

  const [detailsOpen, setDetailsOpen] = useState(true);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);

  const [resourcesTab, setResourcesTab] = useState<
    "MATERIAL" | "INSTRUMENT" | "TECHNIQUE"
  >("MATERIAL");
  const [resourcesSearch, setResourcesSearch] = useState("");
  const [resourcesItems, setResourcesItems] = useState<RequiredResourceItem[]>(
    [],
  );
  const [resourcesLoading, setResourcesLoading] = useState(false);
  const [resourcesError, setResourcesError] = useState<string | null>(null);
  const [resourcesTotal, setResourcesTotal] = useState(0);
  const [selectedResourceIds, setSelectedResourceIds] = useState<number[]>([]);
  const [quantities, setQuantities] = useState<Record<number, number>>({});
  const [consumeLoading, setConsumeLoading] = useState(false);

  const [historyTab, setHistoryTab] = useState<
    "all" | "material" | "instrument" | "technique"
  >("all");
  const [historyItems, setHistoryItems] = useState<
    WorkOrderResourceHistoryItem[]
  >([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [files, setFiles] = useState<Files[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [filesError, setFilesError] = useState<string | null>(null);
  const [fileUploading, setFileUploading] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const [reportOpen, setReportOpen] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<any | null>(null);
  const [reportBossName, setReportBossName] = useState<string>("");

  const toast = useAppToast();
  const { user } = useAuthStore();
  const roles = user?.roles ?? [];
  const isWarehouseman = roles.includes("WAREHOUSEMAN");
  const isAdmin = roles.includes("ADMIN");
  const canManageResources = isWarehouseman || isAdmin;

  const { buildings } = useUserBuildings();
  const { buildingSection } = useBuildingSection(buildingId);

  const workDetailFetchedRef = useRef<string>("");

  useEffect(() => {
    if (work?.files) {
      setFiles(work.files);
    }
    if (work?.images) {
      setFiles((prev) => [...prev, ...work.images]);
    }
  }, [work]);

  useEffect(() => {
    if (!work || !open || !work.id) {
      if (!open) workDetailFetchedRef.current = "";
      return;
    }
    const fetchKey = `view-${open}-${work.id}`;
    if (workDetailFetchedRef.current === fetchKey) return;
    workDetailFetchedRef.current = fetchKey;

    const fetchWorkDetail = async () => {
      setFetching(true);
      try {
        const detail = await getCreatedWorkDetail(work.id);
        if (workDetailFetchedRef.current !== fetchKey) return;
        setWorkDetail(detail);

        if (buildings.length > 0 && detail.buildingName) {
          const building = buildings.find(
            (b) => b.name === detail.buildingName,
          );
          if (building) {
            setBuildingId(building.id);
          }
        }
      } catch (error: any) {
        if (workDetailFetchedRef.current !== fetchKey) return;
        // eslint-disable-next-line no-console
        console.error("Error fetching created work detail:", error);

        const apiMessage = error?.response?.data?.message;
        const localMessage = error?.message;
        const fallback = "Маълумот юклашда хатолик";

        toast.error("Хатолик", apiMessage || localMessage || fallback);
      } finally {
        if (workDetailFetchedRef.current === fetchKey) setFetching(false);
      }
    };

    fetchWorkDetail();
  }, [work?.id, open]);

  useEffect(() => {
    if (
      workDetail &&
      buildings.length > 0 &&
      !buildingId &&
      workDetail.buildingName
    ) {
      const building = buildings.find(
        (b) => b.name === workDetail.buildingName,
      );
      if (building) {
        setBuildingId(building.id);
      }
    }
  }, [workDetail, buildings, buildingId]);

  useEffect(() => {
    if (
      workDetail &&
      buildingId &&
      buildingSection.length > 0 &&
      !buildingSectionId &&
      workDetail.buildingSectionName
    ) {
      const section = buildingSection.find(
        (s) => s.name === workDetail.buildingSectionName,
      );
      if (section) {
        setBuildingSectionId(section.id);
      }
    }
  }, [workDetail, buildingId, buildingSection, buildingSectionId]);

  const refetchResourcesView = useCallback(async () => {
    if (!work?.id) return;
    try {
      setResourcesLoading(true);
      setResourcesError(null);
      const response = await getRequiredResourcesForCreatedWork(work.id, {
        type: resourcesTab,
        page: 0,
        size: 100,
        search: resourcesSearch.trim() || undefined,
      });
      setResourcesItems(response.data.items || []);
      setResourcesTotal(response.metadata?.total || 0);
    } catch (error: any) {
      // eslint-disable-next-line no-console
      console.error("Error fetching required resources:", error);
      setResourcesItems([]);
      setResourcesError(
        error?.response?.data?.message ||
          error?.message ||
          "Ресурслар юклашда хатолик",
      );
    } finally {
      setResourcesLoading(false);
    }
  }, [work?.id, resourcesTab, resourcesSearch]);

  useEffect(() => {
    if (!resourcesOpen || !work?.id) return;
    refetchResourcesView();
  }, [resourcesOpen, work?.id, refetchResourcesView]);

  useEffect(() => {
    if (!historyOpen || !work?.id) return;

    const fetchHistory = async () => {
      try {
        setHistoryLoading(true);
        setHistoryError(null);
        const data = await getWorkOrderResourcesByRequiredWorkId(work.id);
        setHistoryItems(data || []);
      } catch (error: any) {
        // eslint-disable-next-line no-console
        console.error("Error fetching work order resources history:", error);
        setHistoryItems([]);
        setHistoryError(
          error?.response?.data?.message ||
            error?.message ||
            "Ресурслар тарихи юклашда хатолик",
        );
      } finally {
        setHistoryLoading(false);
      }
    };

    fetchHistory();
  }, [historyOpen, work?.id]);

  useEffect(() => {
    if (!filesOpen || !work?.id) return;

    const requiredWorkId = work.requiredWorkId ?? work.id;

    const fetchReport = async () => {
      try {
        setFilesLoading(true);
        setFilesError(null);
        setReportLoading(true);

        const res = await getWorkReportByRequiredWorkId(requiredWorkId);
        const data = res.data;
        setReportData(data?.report ?? data ?? null);
        if (work?.bossName) {
          setReportBossName(work.bossName);
        }
      } catch (error: any) {
        // eslint-disable-next-line no-console
        console.error("Error fetching files and report:", error);
        setFiles([]);
        setFilesError(
          error?.response?.data?.message ||
            error?.message ||
            "Файллар юклашда хатолик",
        );
      } finally {
        setFilesLoading(false);
        setReportLoading(false);
      }
    };

    fetchReport();
  }, [filesOpen, work?.id, work?.requiredWorkId, work?.bossName]);

  useEffect(() => {
    if (!open) {
      setWorkDetail(null);
      setBuildingId(null);
      setBuildingSectionId(null);
      setResourcesOpen(false);
      setHistoryOpen(false);
      setFilesOpen(false);
      setResourcesTab("MATERIAL");
      setResourcesSearch("");
      setResourcesItems([]);
      setResourcesError(null);
      setResourcesTotal(0);
      setSelectedResourceIds([]);
      setQuantities({});
      setHistoryTab("all");
      setHistoryItems([]);
      setHistoryError(null);
      setFiles([]);
      setFilesError(null);
      setReportData(null);
    }
  }, [open]);

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toISOString().split("T")[0];
  };

  const formatNumber = useCallback(
    (value: number | null | undefined): string => {
      if (value === null || value === undefined || Number.isNaN(value)) {
        return "0";
      }
      const num = Number(value);
      return num.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 4,
      });
    },
    [],
  );

  const formatNumberWithDecimals = useCallback(
    (value: number | null | undefined): string => {
      if (value === null || value === undefined || Number.isNaN(value)) {
        return "0";
      }
      return Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 4,
      });
    },
    [],
  );

  const toggleResourceSelect = useCallback(
    (resourceTypeId: number, _item: RequiredResourceItem) => {
      setSelectedResourceIds((prev) =>
        prev.includes(resourceTypeId)
          ? prev.filter((id) => id !== resourceTypeId)
          : [...prev, resourceTypeId],
      );
    },
    [],
  );

  const updateResourceQuantity = useCallback(
    (resourceTypeId: number, value: number) => {
      setQuantities((prev) => ({
        ...prev,
        [resourceTypeId]: value,
      }));
    },
    [],
  );

  const summaryResourceItems = useMemo(
    () =>
      resourcesItems.filter(
        (item) =>
          selectedResourceIds.includes(item.resourceTypeId) &&
          (quantities[item.resourceTypeId] ?? 0) > 0,
      ),
    [resourcesItems, selectedResourceIds, quantities],
  );

  const handleConsumeResources = useCallback(async () => {
    if (!work?.id || summaryResourceItems.length === 0) return;

    setConsumeLoading(true);
    try {
      const payload = summaryResourceItems.map((item) => ({
        resourceTypeId: item.resourceTypeId,
        unitPrice: item.price ?? 0,
        amount: quantities[item.resourceTypeId] ?? 0,
        moneyTypeId: 1,
        workOrderId: work.id,
      }));

      await consumeResourcesToWorkOrder(payload);

      toast.success("Муваффақиятли", "Ресурслар сарфланди");
      summaryResourceItems.forEach((item) => {
        toggleResourceSelect(item.resourceTypeId, item);
        updateResourceQuantity(item.resourceTypeId, 0);
      });
      await refetchResourcesView();
    } catch (error: any) {
      // eslint-disable-next-line no-console
      console.error("Error consuming resources:", error);
      toast.error(
        "Хатолик",
        error?.response?.data?.message || "Ресурсларни сарфлашда хатолик",
      );
    } finally {
      setConsumeLoading(false);
    }
  }, [
    work?.id,
    summaryResourceItems,
    quantities,
    toast,
    toggleResourceSelect,
    updateResourceQuantity,
    refetchResourcesView,
  ]);

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
  };

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      e.target.value = "";
      if (!file || !work?.id) return;
      if (file.size > 10 * 1024 * 1024) {
        toast.error("Хатолик", "Файл ҳажми 10MB дан катта бўлмаслиги керак");
        return;
      }
      setFileUploading(true);
      try {
        const uploaded = await uploadWorkOrderDocument(
          work!.id,
          file,
          work!.status,
          isWarehouseman ? "WORK_ORDER" : undefined,
        );
        setFiles((prev) => [...prev, uploaded]);
        toast.success("Муваффақиятли", "Файл юкланди");
      } catch (error: any) {
        toast.error(
          "Хатолик",
          error?.response?.data?.message || "Файл юклашда хатолик",
        );
      } finally {
        setFileUploading(false);
      }
    },
    [work?.id, toast],
  );

  const handleRemoveFile = useCallback(
    async (path: string): Promise<boolean> => {
      try {
        await api.delete(`/files`, { params: { path } });
        setFiles((prev) => prev.filter((f) => f.filePath !== path));
        toast.success("Муваффақиятли", "Файл ўчирилди");
        return true;
      } catch (error: any) {
        toast.error(
          "Хатолик",
          error?.response?.data?.message || "Файл ўчиришда хатолик",
        );
        return false;
      }
    },
    [toast],
  );

  const handleFileDownload = useCallback(
    async (url: string, name: string) => {
      if (!url) return;
      try {
        const res = await api.get<Blob>(url, { responseType: "blob" });
        const blob = res.data instanceof Blob ? res.data : new Blob([res.data]);
        const objectUrl = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = objectUrl;
        a.download = name || "file";
        a.style.display = "none";
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(objectUrl);
      } catch (err: any) {
        toast.error(
          "Хатолик",
          err?.response?.data?.message || "Файлни юклаб олишда хатолик",
        );
      }
    },
    [toast],
  );

  return {
    fetching,
    workDetail,
    buildingId,
    setBuildingId,
    buildingSectionId,
    setBuildingSectionId,
    detailsOpen,
    setDetailsOpen,
    resourcesOpen,
    setResourcesOpen,
    historyOpen,
    setHistoryOpen,
    filesOpen,
    setFilesOpen,
    resourcesTab,
    setResourcesTab,
    resourcesSearch,
    setResourcesSearch,
    resourcesItems,
    resourcesLoading,
    resourcesError,
    resourcesTotal,
    selectedResourceIds,
    quantities,
    consumeLoading,
    summaryResourceItems,
    canManageResources,
    toggleResourceSelect,
    updateResourceQuantity,
    handleConsumeResources,
    historyTab,
    setHistoryTab,
    historyItems,
    historyLoading,
    historyError,
    files,
    filesLoading,
    filesError,
    fileUploading,
    handleFileSelect,
    handleRemoveFile,
    handleFileDownload,
    imageModalOpen,
    setImageModalOpen,
    imagePreviewUrl,
    setImagePreviewUrl,
    reportOpen,
    setReportOpen,
    reportLoading,
    reportData,
    reportBossName,
    buildings,
    buildingSection,
    formatDate,
    formatNumber,
    formatNumberWithDecimals,
    formatFileSize,
  };
}
