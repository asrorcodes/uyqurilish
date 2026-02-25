import { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Package,
  ChevronDown,
  ChevronUp,
  Calendar,
  Paperclip,
  Wrench,
  Truck,
  X,
  Eye,
} from "lucide-react";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import {
  getCreatedWorkDetail,
  getRequiredResourcesForCreatedWork,
  getWorkOrderResourcesByRequiredWorkId,
  consumeResourcesToWorkOrder,
  type CreatedWorkDetail,
  type RequiredResourceItem,
  type WorkOrderResourceHistoryItem,
  type Files,
} from "../../api/boardApi";
import type { BoardWorkItem } from "../../types";
import { useAppToast } from "@/components/common/Toast";
import { ImagePreviewDialog } from "@/features/resources/components/ImagePreviewDialog";
import { WorkReportDialog } from "../../../works/components/WorkReportDialog";
import { api } from "@/shared/lib/axios";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { useUserBuildings } from "@/hooks/common/useBuildings";

interface ViewCreatedWorkModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: BoardWorkItem | null;
}

export const ViewCreatedWorkModal = ({
  open,
  onOpenChange,
  work,
}: ViewCreatedWorkModalProps) => {
  const [fetching, setFetching] = useState(false);
  const [workDetail, setWorkDetail] = useState<CreatedWorkDetail | null>(null);
  const [buildingId, setBuildingId] = useState<number | null>(null);
  const [buildingSectionId, setBuildingSectionId] = useState<number | null>(
    null,
  );

  // Dropdown states
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);

  // Resources state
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

  // Resource usage history state
  const [historyTab, setHistoryTab] = useState<
    "all" | "material" | "instrument" | "technique"
  >("all");
  const [historyItems, setHistoryItems] = useState<
    WorkOrderResourceHistoryItem[]
  >([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  // Files and report state
  const [files, setFiles] = useState<Files[]>([]);
  const [filesLoading, setFilesLoading] = useState(false);
  const [filesError, setFilesError] = useState<string | null>(null);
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

  // Hooks for dropdowns
  const { buildings } = useUserBuildings();
  const { buildingSection } = useBuildingSection(buildingId);

  // Fetch work detail when modal opens
  useEffect(() => {
    if (work && open && work.id) {
      const fetchWorkDetail = async () => {
        setFetching(true);
        try {
          const detail = await getCreatedWorkDetail(work.id);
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
          console.error("Error fetching created work detail:", error);
          toast.error(
            "Xatolik",
            error?.response?.data?.message || "Ma'lumot yuklashda xatolik",
          );
        } finally {
          setFetching(false);
        }
      };

      fetchWorkDetail();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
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

  // Fetch resources when dropdown opens
  useEffect(() => {
    if (!resourcesOpen || !work?.id) return;
    refetchResourcesView();
  }, [resourcesOpen, work?.id, refetchResourcesView]);

  // Fetch resource usage history when dropdown opens
  useEffect(() => {
    if (!historyOpen || !work?.id) return;

    const fetchHistory = async () => {
      try {
        setHistoryLoading(true);
        setHistoryError(null);
        const data = await getWorkOrderResourcesByRequiredWorkId(work.id);
        setHistoryItems(data || []);
      } catch (error: any) {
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

  // Fetch files and report when dropdown opens
  useEffect(() => {
    if (!filesOpen || !work?.id) return;

    const fetchReport = async () => {
      try {
        setFilesLoading(true);
        setFilesError(null);
        setReportLoading(true);

        const res = await api.get(`/reports/works`, {
          params: { requiredWorkId: work.requiredWorkId },
        });

        if (res.status < 400) {
          setReportData(res.data.data);
          if (work?.bossName) {
            setReportBossName(work.bossName);
          }
        }
      } catch (error: any) {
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
  }, [filesOpen, work?.id, work?.bossName]);

  // Reset when modal closes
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
      if (value === null || value === undefined || isNaN(value)) {
        return "0";
      }
      const num = Number(value);
      const rounded = Math.round(num * 1000) / 1000;
      return rounded.toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 3,
      });
    },
    [],
  );

  const formatNumberWithDecimals = useCallback(
    (value: number | null | undefined): string => {
      if (value === null || value === undefined || isNaN(value)) return "0";
      return Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 3,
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

  const summaryResourceItems = resourcesItems.filter(
    (item) =>
      selectedResourceIds.includes(item.resourceTypeId) &&
      (quantities[item.resourceTypeId] ?? 0) > 0,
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

      toast.success("Muvaffaqiyatli", "Ресурслар сарфланди");
      summaryResourceItems.forEach((item) => {
        toggleResourceSelect(item.resourceTypeId, item);
        updateResourceQuantity(item.resourceTypeId, 0);
      });
      await refetchResourcesView();
    } catch (error: any) {
      console.error("Error consuming resources:", error);
      toast.error(
        "Xatolik",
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

  if (!work) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined} className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-xl">
              <div className="flex items-center gap-2 flex-wrap">
                {workDetail?.workCode && (
                  <span className="font-semibold text-gray-900">
                    {workDetail.workCode}
                  </span>
                )}
                {workDetail?.workType && (
                  <span
                    className="text-gray-700 truncate"
                    title={workDetail.workType}
                  >
                    {workDetail.workType}
                  </span>
                )}
                {workDetail?.unit && (
                  <span className="text-gray-500">({workDetail.unit})</span>
                )}
                {workDetail?.status && (
                  <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-700">
                    Яратилди
                  </span>
                )}
              </div>
            </DialogTitle>
          </DialogHeader>

          {work && (
            <>
              <div className="flex-1 overflow-y-auto flex gap-4">
                {/* Main Content */}
                <div className="flex-1 space-y-4">
                  {/* Resources Section */}
                  <div className="border rounded-lg overflow-hidden">
                    <button
                      onClick={() => setResourcesOpen(!resourcesOpen)}
                      className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Package size={18} className="text-gray-600" />
                        <span className="font-medium text-gray-900">
                          Ресурслар
                        </span>
                      </div>
                      {resourcesOpen ? (
                        <ChevronUp size={20} className="text-gray-500" />
                      ) : (
                        <ChevronDown size={20} className="text-gray-500" />
                      )}
                    </button>

                    {resourcesOpen && (
                      <div className="p-4">
                        {/* Tabs */}
                        <div className="flex items-center gap-3 mb-3">
                          <div className="flex gap-2 bg-gray-100 rounded-full p-1">
                            <button
                              className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                                resourcesTab === "MATERIAL"
                                  ? "bg-white shadow border"
                                  : "text-gray-600"
                              }`}
                              onClick={() => setResourcesTab("MATERIAL")}
                            >
                              <Package size={16} /> Материал
                            </button>
                            <button
                              className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                                resourcesTab === "INSTRUMENT"
                                  ? "bg-white shadow border"
                                  : "text-gray-600"
                              }`}
                              onClick={() => setResourcesTab("INSTRUMENT")}
                            >
                              <Wrench size={16} /> Инструмент
                            </button>
                            {/* Техника — hozircha kerak emas, keyinroq qayta ko'rib chiqamiz
                            <button
                              className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                                resourcesTab === "TECHNIQUE"
                                  ? "bg-white shadow border"
                                  : "text-gray-600"
                              }`}
                              onClick={() => setResourcesTab("TECHNIQUE")}
                            >
                              <Truck size={16} /> Техника
                            </button>
                            */}
                          </div>
                        </div>

                        {/* Table */}
                        <div className="border rounded-xl overflow-hidden">
                          <div className="flex items-center justify-end px-4 py-2 bg-gray-50 border-b">
                            <div className="text-sm text-gray-600">
                              Жами: {resourcesTotal}
                            </div>
                          </div>

                          <div className="max-h-[380px] overflow-auto">
                            <table className="w-full border-collapse text-sm">
                              <thead className="sticky top-0 bg-gray-100 border-b z-10">
                                <tr>
                                  <th className="text-left py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                                    Номи
                                  </th>
                                  <th className="text-left py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                                    Код
                                  </th>
                                  <th className="text-left py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                                    Бирлик
                                  </th>
                                  {resourcesTab !== "TECHNIQUE" ? (
                                    <>
                                      <th className="text-right py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                                        Омборда
                                      </th>
                                      <th className="text-right py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                                        Режада
                                      </th>
                                      <th className="text-right py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                                        Ишлатилган
                                      </th>
                                      <th className="text-right py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                                        Қолган
                                      </th>
                                    </>
                                  ) : (
                                    <th className="text-right py-2 px-3 font-medium text-gray-700 whitespace-nowrap">
                                      Бирлик нарх
                                    </th>
                                  )}
                                </tr>
                              </thead>
                              <tbody>
                                {resourcesLoading && (
                                  <tr>
                                    <td
                                      colSpan={10}
                                      className="px-4 py-8 text-center text-gray-500 text-sm"
                                    >
                                      Юкланмоқда...
                                    </td>
                                  </tr>
                                )}
                                {!resourcesLoading && resourcesError && (
                                  <tr>
                                    <td
                                      colSpan={10}
                                      className="px-4 py-8 text-center text-red-600 text-sm"
                                    >
                                      {resourcesError}
                                    </td>
                                  </tr>
                                )}
                                {!resourcesLoading &&
                                  !resourcesError &&
                                  resourcesItems.length === 0 && (
                                    <tr>
                                      <td
                                        colSpan={10}
                                        className="px-4 py-8 text-center text-gray-500 text-sm"
                                      >
                                        Маълумот топилмади
                                      </td>
                                    </tr>
                                  )}
                                {!resourcesLoading &&
                                  !resourcesError &&
                                  resourcesItems.length > 0 &&
                                  resourcesItems.map((item) => {
                                      const checked =
                                        selectedResourceIds.includes(
                                          item.resourceTypeId,
                                        );
                                      const isDisabled =
                                        resourcesTab === "TECHNIQUE"
                                          ? false
                                          : item.amount === 0;

                                      const remaining =
                                        (Number(item?.availableAmount) ?? 0) -
                                        (Number(item?.usedAmount) ?? 0);

                                      return (
                                        <tr
                                          key={`${item.resourceTypeId}-${item.code}`}
                                          className={`border-b border-gray-100 ${
                                            checked
                                              ? "bg-blue-50/40"
                                              : isDisabled
                                                ? "bg-gray-50 opacity-60"
                                                : "hover:bg-gray-50/50"
                                          }`}
                                        >
                                          {/* Номи */}
                                          <td
                                            className="py-2 px-3 text-gray-900 whitespace-nowrap max-w-[160px]"
                                            title={item.name}
                                          >
                                            <div className="flex items-center gap-2">
                                              {item.url ? (
                                                <img
                                                  src={item.url}
                                                  alt={item.name}
                                                  className="w-7 h-7 rounded object-cover border flex-shrink-0"
                                                  onError={(e) => {
                                                    e.currentTarget.style.display =
                                                      "none";
                                                  }}
                                                />
                                              ) : (
                                                <div className="w-7 h-7 rounded bg-gray-100 border flex items-center justify-center text-xs text-gray-400 flex-shrink-0">
                                                  {item.name?.[0] || "—"}
                                                </div>
                                              )}
                                              <span className="truncate max-w-[110px]">
                                                {item.name || "—"}
                                              </span>
                                            </div>
                                          </td>

                                          {/* Код */}
                                          <td className="py-2 px-3 text-gray-500 whitespace-nowrap">
                                            {item.code || "—"}
                                          </td>

                                          {/* Бирлик */}
                                          <td className="py-2 px-3 text-gray-600 whitespace-nowrap">
                                            {item.unit || "—"}
                                          </td>

                                          {resourcesTab !== "TECHNIQUE" ? (
                                            <>
                                              {/* Омборда */}
                                              <td className="py-2 px-3 text-right whitespace-nowrap text-gray-700">
                                                {formatNumber(item?.amount)}
                                              </td>

                                              {/* Режада */}
                                              <td className="py-2 px-3 text-right whitespace-nowrap text-blue-600 font-medium">
                                                {formatNumber(item?.availableAmount)}
                                              </td>

                                              {/* Ишлатилган */}
                                              <td className="py-2 px-3 text-right whitespace-nowrap text-gray-700">
                                                {formatNumber(
                                                  item?.usedAmount ?? 0,
                                                )}
                                              </td>

                                              {/* Қолган */}
                                              <td
                                                className={`py-2 px-3 text-right whitespace-nowrap font-medium ${
                                                  remaining < 0
                                                    ? "text-red-600"
                                                    : remaining === 0
                                                      ? "text-gray-400"
                                                      : "text-green-600"
                                                }`}
                                              >
                                                {formatNumber(remaining)}
                                              </td>
                                            </>
                                          ) : (
                                            /* Техника: Бирлик нарх */
                                            <td className="py-2 px-3 text-right whitespace-nowrap text-gray-700">
                                              {formatNumber(item?.price)}
                                            </td>
                                          )}
                                        </tr>
                                      );
                                    })}
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* Selected Resources Summary */}
                        {canManageResources &&
                          summaryResourceItems.length > 0 && (
                            <div className="border rounded-xl bg-gray-50 p-4 mt-4">
                              <div className="flex items-center justify-between mb-3">
                                <div className="flex items-center gap-2">
                                  <span className="text-sm font-semibold text-gray-700">
                                    Танланган ресурслар
                                  </span>
                                  <span className="text-xs text-gray-500">
                                    {summaryResourceItems.length} та
                                  </span>
                                </div>
                              </div>
                              <div className="space-y-2 max-h-[120px] overflow-y-auto">
                                {summaryResourceItems.map((item) => {
                                  const qty =
                                    quantities[item.resourceTypeId] ?? 0;
                                  return (
                                    <div
                                      key={item.resourceTypeId}
                                      className="flex items-center justify-between text-sm bg-white px-3 py-2 rounded border group"
                                    >
                                      <div className="flex items-center gap-2 flex-1">
                                        <span className="font-medium truncate max-w-[200px]">
                                          {item.name}
                                        </span>
                                        <span className="text-gray-500">
                                          {formatNumberWithDecimals(qty)}
                                        </span>
                                        <span className="text-gray-500">
                                          {item.unit || "дона"}
                                        </span>
                                      </div>
                                      <button
                                        onClick={() => {
                                          toggleResourceSelect(
                                            item.resourceTypeId,
                                            item,
                                          );
                                          updateResourceQuantity(
                                            item.resourceTypeId,
                                            0,
                                          );
                                        }}
                                        className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700"
                                        title="Ўчириш"
                                      >
                                        <X size={16} />
                                      </button>
                                    </div>
                                  );
                                })}
                              </div>
                              <div className="mt-4 flex items-center justify-end gap-2 pt-3 border-t">
                                <Button
                                  variant="outline"
                                  onClick={() => {
                                    summaryResourceItems.forEach((item) => {
                                      toggleResourceSelect(
                                        item.resourceTypeId,
                                        item,
                                      );
                                      updateResourceQuantity(
                                        item.resourceTypeId,
                                        0,
                                      );
                                    });
                                  }}
                                  className="h-9 px-4"
                                >
                                  Бекор қилиш
                                </Button>
                                <Button
                                  onClick={handleConsumeResources}
                                  disabled={consumeLoading}
                                  className="bg-[#635bff] hover:bg-[#5548d9] text-white h-9 px-4"
                                >
                                  {consumeLoading
                                    ? "Юкланмоқда..."
                                    : "Ресурсни сарфлаш"}
                                </Button>
                              </div>
                            </div>
                          )}
                      </div>
                    )}
                  </div>

                  {/* Resource Usage History Dropdown */}
                  <div className="border rounded-lg overflow-hidden">
                    <button
                      onClick={() => setHistoryOpen(!historyOpen)}
                      className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Calendar size={18} className="text-gray-600" />
                        <span className="font-medium text-gray-900">
                          Ресурслар ишлатиш тарихи
                        </span>
                      </div>
                      {historyOpen ? (
                        <ChevronUp size={20} className="text-gray-500" />
                      ) : (
                        <ChevronDown size={20} className="text-gray-500" />
                      )}
                    </button>

                    {historyOpen && (
                      <div className="p-4">
                        {/* Filter Tabs */}
                        <div className="flex gap-2 mb-4 border-b pb-2">
                          <button
                            onClick={() => setHistoryTab("all")}
                            className={`px-4 py-2 text-sm font-medium transition-colors ${
                              historyTab === "all"
                                ? "text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]"
                                : "text-gray-600 hover:text-gray-900"
                            }`}
                          >
                            Ҳаммаси (
                            {historyItems
                              .reduce(
                                (sum, item) =>
                                  sum + (item.price || 0) * (item.amount || 0),
                                0,
                              )
                              .toLocaleString()}
                            )
                          </button>
                          <button
                            onClick={() => setHistoryTab("material")}
                            className={`px-4 py-2 text-sm font-medium transition-colors ${
                              historyTab === "material"
                                ? "text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]"
                                : "text-gray-600 hover:text-gray-900"
                            }`}
                          >
                            Материал (
                            {historyItems
                              .filter((i) => i.type === "MATERIAL")
                              .reduce(
                                (sum, item) =>
                                  sum + (item.price || 0) * (item.amount || 0),
                                0,
                              )
                              .toLocaleString()}
                            )
                          </button>
                          <button
                            onClick={() => setHistoryTab("instrument")}
                            className={`px-4 py-2 text-sm font-medium transition-colors ${
                              historyTab === "instrument"
                                ? "text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]"
                                : "text-gray-600 hover:text-gray-900"
                            }`}
                          >
                            Инструмент (
                            {historyItems
                              .filter((i) => i.type === "INSTRUMENT")
                              .reduce(
                                (sum, item) =>
                                  sum + (item.price || 0) * (item.amount || 0),
                                0,
                              )
                              .toLocaleString()}
                            )
                          </button>
                          <button
                            onClick={() => setHistoryTab("technique")}
                            className={`px-4 py-2 text-sm font-medium transition-colors ${
                              historyTab === "technique"
                                ? "text-[#635bff] border-b-2 border-[#635bff] pb-2 -mb-[2px]"
                                : "text-gray-600 hover:text-gray-900"
                            }`}
                          >
                            Техника (
                            {historyItems
                              .filter((i) => i.type === "TECHNIQUE")
                              .reduce(
                                (sum, item) =>
                                  sum + (item.price || 0) * (item.amount || 0),
                                0,
                              )
                              .toLocaleString()}
                            )
                          </button>
                        </div>

                        {/* Table */}
                        <div className="border rounded-lg overflow-hidden">
                          <table className="w-full">
                            <thead className="bg-gray-50">
                              <tr>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">
                                  Тур
                                </th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">
                                  Сана
                                </th>
                                <th className="px-4 py-2 text-left text-xs font-medium text-gray-600">
                                  Маълумот
                                </th>
                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">
                                  Миқдор
                                </th>
                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">
                                  Нарх
                                </th>
                                <th className="px-4 py-2 text-right text-xs font-medium text-gray-600">
                                  Жами сумма
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y">
                              {historyLoading && (
                                <tr>
                                  <td
                                    colSpan={6}
                                    className="px-4 py-4 text-center text-sm text-gray-500"
                                  >
                                    Маълумот юкланмоқда...
                                  </td>
                                </tr>
                              )}
                              {historyError && !historyLoading && (
                                <tr>
                                  <td
                                    colSpan={6}
                                    className="px-4 py-4 text-center text-sm text-red-600"
                                  >
                                    {historyError}
                                  </td>
                                </tr>
                              )}
                              {!historyLoading &&
                                !historyError &&
                                historyItems.length === 0 && (
                                  <tr>
                                    <td
                                      colSpan={6}
                                      className="px-4 py-4 text-center text-sm text-gray-500"
                                    >
                                      Ресурслар тарихи топилмади
                                    </td>
                                  </tr>
                                )}
                              {!historyLoading &&
                                !historyError &&
                                historyItems.length > 0 &&
                                historyItems
                                  .filter((item) => {
                                    if (historyTab === "all") return true;
                                    if (historyTab === "material")
                                      return item.type === "MATERIAL";
                                    if (historyTab === "instrument")
                                      return item.type === "INSTRUMENT";
                                    if (historyTab === "technique")
                                      return item.type === "TECHNIQUE";
                                    return true;
                                  })
                                  .map((item) => {
                                    const getTypeBadge = () => {
                                      const configs = {
                                        material: {
                                          bg: "bg-blue-100",
                                          text: "text-blue-700",
                                          border: "border-blue-200",
                                          icon: Package,
                                          label: "Material",
                                        },
                                        advance: {
                                          bg: "bg-purple-100",
                                          text: "text-purple-700",
                                          border: "border-purple-200",
                                          icon: X,
                                          label: "Avans",
                                        },
                                        instrument: {
                                          bg: "bg-green-100",
                                          text: "text-green-700",
                                          border: "border-green-200",
                                          icon: Wrench,
                                          label: "Instrument",
                                        },
                                        technique: {
                                          bg: "bg-orange-100",
                                          text: "text-orange-700",
                                          border: "border-orange-200",
                                          icon: Truck,
                                          label: "Texnika",
                                        },
                                      };

                                      const typeKey =
                                        item.type === "MATERIAL"
                                          ? "material"
                                          : item.type === "INSTRUMENT"
                                            ? "instrument"
                                            : item.type === "TECHNIQUE"
                                              ? "technique"
                                              : "material";

                                      const config = configs[typeKey];
                                      const Icon = config.icon;
                                      return (
                                        <span
                                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${config.bg} ${config.text} ${config.border}`}
                                        >
                                          <Icon size={12} />
                                          {config.label}
                                        </span>
                                      );
                                    };

                                    const formatDateTime = (
                                      timestep: string,
                                    ): string => {
                                      const date = new Date(timestep);
                                      const DD = date
                                        .getDate()
                                        .toString()
                                        .padStart(2, "0");
                                      const MM = (date.getMonth() + 1)
                                        .toString()
                                        .padStart(2, "0");
                                      const YYYY = date
                                        .getFullYear()
                                        .toString();
                                      return `${DD}.${MM}.${YYYY}`;
                                    };

                                    const total =
                                      (item.price || 0) * (item.amount || 0);

                                    return (
                                      <tr
                                        key={item.id}
                                        className="hover:bg-gray-50 transition-colors"
                                      >
                                        <td className="px-4 py-3">
                                          {getTypeBadge()}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                          {formatDateTime(item.usedDate)}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700">
                                          {item.resourceTypeName}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700 text-right">
                                          {item.amount.toLocaleString("en-US", {
                                            minimumFractionDigits: 0,
                                            maximumFractionDigits: 3,
                                          })}{" "}
                                          {item.unit}
                                        </td>
                                        <td className="px-4 py-3 text-sm text-gray-700 text-right">
                                          {(item.price || 0).toLocaleString(
                                            "en-US",
                                            {
                                              minimumFractionDigits: 0,
                                              maximumFractionDigits: 3,
                                            },
                                          )}
                                        </td>
                                        <td className="px-4 py-3 text-sm font-medium text-gray-900 text-right">
                                          {total.toLocaleString("en-US", {
                                            minimumFractionDigits: 0,
                                            maximumFractionDigits: 3,
                                          })}
                                        </td>
                                      </tr>
                                    );
                                  })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Files Dropdown */}
                  <div className="border rounded-lg overflow-hidden">
                    <button
                      onClick={() => setFilesOpen(!filesOpen)}
                      className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <Paperclip size={18} className="text-gray-600" />
                        <span className="font-medium text-gray-900">
                          Файллар
                        </span>
                      </div>
                      {filesOpen ? (
                        <ChevronUp size={20} className="text-gray-500" />
                      ) : (
                        <ChevronDown size={20} className="text-gray-500" />
                      )}
                    </button>

                    {filesOpen && (
                      <div className="p-4 space-y-4">
                        {filesLoading && (
                          <div className="p-10 text-center text-gray-500">
                            Маълумот юкланмоқда...
                          </div>
                        )}
                        {filesError && !filesLoading && (
                          <div className="p-10 text-center text-red-600">
                            {filesError}
                          </div>
                        )}
                        {!filesLoading && !filesError && files.length === 0 && (
                          <div className="text-center text-gray-500 py-10">
                            Файллар мавжуд эмас
                          </div>
                        )}

                        {!filesLoading && !filesError && files.length > 0 && (
                          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                            {files.map((item) => {
                              return (
                                <div
                                  key={item.filePath || item.name}
                                  className="relative bg-white rounded-xl overflow-hidden border shadow-sm"
                                >
                                  <div
                                    className="w-full h-60 border border-gray-300 rounded-md overflow-hidden cursor-pointer group relative bg-gray-50 flex items-center justify-center"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      setImagePreviewUrl(item.url);
                                      setImageModalOpen(true);
                                    }}
                                  >
                                    <img
                                      src={item.url}
                                      alt={item.name}
                                      className="w-full h-60 object-cover rounded-xl"
                                    />
                                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 z-10">
                                      <Eye className="text-white" size={26} />
                                    </div>
                                  </div>
                                  <div className="p-2 text-center">
                                    <p className="text-sm font-medium text-gray-900 truncate">
                                      {item.name}
                                    </p>
                                    <p className="text-xs text-gray-500">
                                      {formatFileSize(item.size)}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        {reportData && (
                          <div
                            className="flex items-center gap-2 border rounded-lg p-2 cursor-pointer text-sm hover:bg-gray-50 transition-colors"
                            onClick={(e) => {
                              e.stopPropagation();
                              setReportOpen(true);
                            }}
                          >
                            <Eye className="text-gray-500" size={20} /> Иш
                            бўйича ҳисобот.pdf
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Details Sidebar */}
                <div className="w-80 border-l pl-4">
                  <h3 className="font-semibold text-gray-900 mb-4">
                    Детали
                    {fetching && (
                      <span className="ml-2 text-xs text-gray-500">
                        (юкланмоқда...)
                      </span>
                    )}
                  </h3>

                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">
                          Объект номи
                        </label>
                        <Select value={buildingId?.toString() || ""} disabled>
                          <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                            <SelectValue>
                              {workDetail?.buildingName ||
                                work.buildingName ||
                                "Танланмаган"}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {buildings.map((building) => (
                              <SelectItem
                                key={building.id}
                                value={String(building.id)}
                              >
                                {building.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <label className="block text-xs text-gray-600 mb-1">
                          Объект бўлими
                        </label>
                        <Select
                          value={buildingSectionId?.toString() || ""}
                          disabled
                        >
                          <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                            <SelectValue>
                              {workDetail?.buildingSectionName ||
                                work.buildingSectionName ||
                                "Танланмаган"}
                            </SelectValue>
                          </SelectTrigger>
                          <SelectContent>
                            {buildingSection.map((section) => (
                              <SelectItem
                                key={section.id}
                                value={String(section.id)}
                              >
                                {section.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">
                          Иш категорияси
                        </label>
                        <Input
                          value={
                            workDetail?.workCategory || work.categoryName || ""
                          }
                          readOnly
                          className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-gray-600 mb-1">
                          Иш бирлиги
                        </label>
                        <Input
                          value={workDetail?.unit || work.unit || ""}
                          readOnly
                          className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">
                          Иш миқдори
                        </label>
                        <Input
                          value={formatNumber(
                            workDetail?.amount || work.amount,
                          )}
                          readOnly
                          className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-gray-600 mb-1">
                          Бирлик нархи
                        </label>
                        <Input
                          value={
                            workDetail
                              ? formatNumber(workDetail.unitPrice)
                              : fetching
                                ? "Юкланмоқда..."
                                : "—"
                          }
                          readOnly
                          className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">
                          Бошланиш сана
                        </label>
                        <Input
                          type="date"
                          value={formatDate(workDetail?.startDate)}
                          readOnly
                          className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                        />
                      </div>

                      <div>
                        <label className="block text-xs text-gray-600 mb-1">
                          Тугаш сана
                        </label>
                        <Input
                          type="date"
                          value={formatDate(workDetail?.endDate)}
                          readOnly
                          className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Умумий сумма
                      </label>
                      <Input
                        value={
                          workDetail
                            ? `${formatNumber(
                                (workDetail.amount || 0) *
                                  (workDetail.unitPrice || 0),
                              )} UZS`
                            : fetching
                              ? "Юкланмоқда..."
                              : "—"
                        }
                        readOnly
                        className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed font-semibold"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Изоҳ
                      </label>
                      <Textarea
                        value={workDetail?.comment || ""}
                        readOnly
                        placeholder={
                          fetching ? "Юкланмоқда..." : "Изоҳ мавжуд эмас"
                        }
                        className="min-h-[80px] text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div className="flex justify-end items-center pt-4 border-t">
                <Button variant="outline" onClick={() => onOpenChange(false)}>
                  Ёпиш
                </Button>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <ImagePreviewDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        imageUrl={imagePreviewUrl}
        alt="File"
      />

      <WorkReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        workOrderId={work?.id || null}
        reportData={reportData}
        reportLoading={reportLoading}
        bossName={reportBossName}
      />
    </>
  );
};
