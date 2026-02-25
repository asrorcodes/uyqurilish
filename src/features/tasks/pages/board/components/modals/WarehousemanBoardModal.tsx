/**
 * WAREHOUSEMAN role uchun board modal.
 * Barcha ustunlarda (Жараёнда, Кутилмоқда, Якунланди, Arxiv) kartaga click qilganda shu modal ochiladi.
 * Resurslar, tarix, fayllar, resurs soʻrash va qaytarish — EditWorkOrderModal dagi murakkab logikadan ajratilgan.
 */
import { useState, useEffect, useMemo, useCallback, memo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import { useEstimateResources } from "../../hooks/useEstimateResources";
import {
  getWorkOrder,
  getWorkOrderResources,
  updateWorkStatus,
  consumeResourcesToWorkOrder,
  getResourceSelections,
  getResourcesByTypeIds,
  putPlanResources,
  postResourceType,
  returnResources,
  type WorkOrderDetail,
  type WorkOrderResourceHistoryItem,
  type ResourceSelectionItem,
  type ReturnResourceRequest,
  type CreateResourceTypeRequest,
  type Files,
} from "../../api/boardApi";
import type { BoardWorkItem } from "../../types";
import { useAppToast } from "@/components/common/Toast";
import { api } from "@/shared/lib/axios";
import { ImagePreviewDialog } from "@/features/resources/components/ImagePreviewDialog";
import { usePermissions } from "@/shared/common/usePermissions";
import { ResourcesSection } from "../ResourcesSection";
import { HistorySection } from "../HistorySection";
import { FilesSection } from "../FilesSection";
import { DetailsSidebar } from "../DetailsSidebar";
import { ReturnResourceDialog } from "./ReturnResourceDialog";
import { ResourceRequestDialog } from "@/features/resources/components/ResourceRequestDialog";

export interface WarehousemanBoardModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: BoardWorkItem | null;
  onSuccess?: () => void;
}

export const WarehousemanBoardModal = memo(function WarehousemanBoardModal({
  open,
  onOpenChange,
  work,
  onSuccess,
}: WarehousemanBoardModalProps) {
  const toast = useAppToast();
  const { data: permissionsList } = usePermissions();
  const [canRequestResource, setCanRequestResource] = useState(false);
  useEffect(() => {
    const item = permissionsList.find((p) => p?.name === "resourcerequest");
    setCanRequestResource(Boolean(item?.permission?.isCreate));
  }, [permissionsList]);

  const [buildingId, setBuildingId] = useState<number | null>(null);
  const [buildingSectionId, setBuildingSectionId] = useState<number | null>(
    null,
  );
  const [workOrderDetail, setWorkOrderDetail] =
    useState<WorkOrderDetail | null>(null);
  const [fetching, setFetching] = useState(false);
  const [currentStatus, setCurrentStatus] = useState<
    "IN_PROGRESS" | "PENDING" | "FINISHED" | "ARCHIVED" | null
  >(null);
  const [statusChanging, setStatusChanging] = useState(false);

  const [categoryName, setCategoryName] = useState("");
  const [workTypeName, setWorkTypeName] = useState("");
  const [workCode, setWorkCode] = useState("");
  const [unit, setUnit] = useState("");
  const [amount, setAmount] = useState(0);
  const [unitPrice, setUnitPrice] = useState(0);
  const [bossId, setBossId] = useState<number | null>(null);
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [comment, setComment] = useState("");

  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [addResourcePopoverOpen, setAddResourcePopoverOpen] = useState(false);
  const [addResourceSearch, setAddResourceSearch] = useState("");
  const [addResourceList, setAddResourceList] = useState<
    ResourceSelectionItem[]
  >([]);
  const [addResourceListLoading, setAddResourceListLoading] = useState(false);
  const [addResourceListError, setAddResourceListError] = useState<
    string | null
  >(null);
  const [addResourceQuantities, setAddResourceQuantities] = useState<
    Record<number, number>
  >({});
  const [addResourceUnitPrices, setAddResourceUnitPrices] = useState<
    Record<number, number>
  >({});
  const [addResourceSubmitLoading, setAddResourceSubmitLoading] =
    useState(false);
  const [newResourceForm, setNewResourceForm] =
    useState<CreateResourceTypeRequest>({
      name: "",
      code: "",
      category: "",
      unit: "",
      type: "WORK",
    });
  const [newResourceCreating, setNewResourceCreating] = useState(false);
  const [newResourceIdsForPlan, setNewResourceIdsForPlan] = useState<number[]>(
    [],
  );

  const [files, setFiles] = useState<Files[]>([]);
  const [imageUploading, setImageUploading] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");

  const [historyTab, setHistoryTab] = useState<
    "all" | "material" | "instrument" | "technique"
  >("all");
  const [historyItems, setHistoryItems] = useState<
    WorkOrderResourceHistoryItem[]
  >([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [selectedReturnItem, setSelectedReturnItem] =
    useState<WorkOrderResourceHistoryItem | null>(null);
  const [returnAmount, setReturnAmount] = useState(0);
  const [returning, setReturning] = useState(false);

  const [requestOpen, setRequestOpen] = useState(false);
  const [requestItems, setRequestItems] = useState<any[]>([]);
  const [requestQty, setRequestQty] = useState<Record<number, number>>({});
  const [requestSource, setRequestSource] = useState("");
  const [requestNote, setRequestNote] = useState("");
  const [requestDate, setRequestDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSubmitLoading, setRequestSubmitLoading] = useState(false);
  const [requestItemsLoading, setRequestItemsLoading] = useState(false);
  const [spendResourcesLoading, setSpendResourcesLoading] = useState(false);

  const { buildings } = useUserBuildings();
  const { buildingSection } = useBuildingSection(buildingId);

  const {
    tab,
    setTab,
    loading: resourcesLoading,
    error: resourcesError,
    items,
    total,
    selectedIds,
    quantities,
    unitPrices,
    quantityExceededId,
    clearQuantityExceeded,
    toggleSelect,
    updateQuantity,
    updateUnitPrice,
    ensureItemInSummary,
    removeItemFromSummary,
    getAllSelectedItems,
    refetch: refetchResources,
    clearSelection,
  } = useEstimateResources({
    open: open && !!work && resourcesOpen,
    // WarehousemanBoardModal har doim non-CREATED status uchun ochiladi
    workOrderId: work?.id,
    workAmount: amount || 0,
    restrictQuantityToWarehouse: true,
  });

  const summaryItems = useMemo(
    () =>
      getAllSelectedItems().filter(
        (item) => (quantities[item.resourceTypeId] ?? 0) > 0,
      ),
    [quantities, getAllSelectedItems],
  );

  const buildingOptionsForRequest = useMemo(
    () =>
      buildings.map((b: { id: number; name: string }) => ({
        id: b.id,
        name: b.name,
        value: String(b.id),
      })),
    [buildings],
  );

  const filteredAddResources = useMemo(() => {
    if (!addResourceSearch.trim()) return addResourceList;
    const q = addResourceSearch.trim().toLowerCase();
    return addResourceList.filter(
      (i) =>
        (i.materialType && i.materialType.toLowerCase().includes(q)) ||
        (i.code && i.code.toLowerCase().includes(q)),
    );
  }, [addResourceList, addResourceSearch]);

  // Fetch work order when modal opens
  useEffect(() => {
    if (!work?.id || !open) return;
    const fetchWorkOrder = async () => {
      setFetching(true);
      try {
        const detail = await getWorkOrder(work.id);
        setWorkOrderDetail(detail);
        setFiles(detail.files || []);
        if (buildings.length > 0) {
          const building = buildings.find(
            (b: { name: string }) => b.name === detail.buildingName,
          );
          if (building) setBuildingId(building.id);
        }
        setCategoryName(detail.workCategory || "");
        setWorkTypeName(detail.workType || "");
        setWorkCode(detail.workCode || work.workCode || "");
        setUnit(detail.unit || "");
        setAmount(detail.amount || 0);
        setUnitPrice(detail.unitPrice || 0);
        setBossId(detail.bossId || null);
        setStartDate(detail.start || "");
        setEndDate(detail.end || "");
        setComment(detail.comment || "");
        const origStatus = (work.originalStatus ?? work.status) as string;
        if (
          origStatus === "IN_PROGRESS" ||
          origStatus === "PENDING" ||
          origStatus === "FINISHED" ||
          origStatus === "ARCHIVED"
        ) {
          setCurrentStatus(
            origStatus as "IN_PROGRESS" | "PENDING" | "FINISHED" | "ARCHIVED",
          );
        }
      } catch (error: any) {
        toast.error(
          "Xatolik",
          error?.response?.data?.message || "Ma'lumot yuklashda xatolik",
        );
      } finally {
        setFetching(false);
      }
    };
    fetchWorkOrder();
  }, [work?.id, open, buildings.length]);

  useEffect(() => {
    if (workOrderDetail && buildings.length > 0 && !buildingId) {
      const building = buildings.find(
        (b: { name: string }) => b.name === workOrderDetail.buildingName,
      );
      if (building) setBuildingId(building.id);
    }
  }, [workOrderDetail, buildings, buildingId]);

  useEffect(() => {
    if (
      workOrderDetail &&
      buildingId &&
      buildingSection.length > 0 &&
      !buildingSectionId
    ) {
      const section = buildingSection.find(
        (s: { name: string }) => s.name === workOrderDetail.buildingSection,
      );
      if (section) setBuildingSectionId(section.id);
    }
  }, [workOrderDetail, buildingId, buildingSection, buildingSectionId]);

  // Reset state when modal closes
  useEffect(() => {
    if (!open) {
      setWorkOrderDetail(null);
      setBuildingId(null);
      setBuildingSectionId(null);
      setCategoryName("");
      setWorkTypeName("");
      setWorkCode("");
      setUnit("");
      setAmount(0);
      setUnitPrice(0);
      setBossId(null);
      setStartDate("");
      setEndDate("");
      setComment("");
      setFiles([]);
      setCurrentStatus(null);
      setResourcesOpen(false);
      setHistoryOpen(false);
      setFilesOpen(false);
    }
  }, [open]);

  // History fetch
  useEffect(() => {
    if (!work?.id || !(historyOpen || resourcesOpen)) return;
    const fetchHistory = async () => {
      setHistoryLoading(true);
      setHistoryError(null);
      try {
        const data = await getWorkOrderResources(work.id);
        setHistoryItems(data || []);
      } catch (error: any) {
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
  }, [historyOpen, resourcesOpen, work?.id]);

  // Add resource list (popover)
  useEffect(() => {
    if (!addResourcePopoverOpen || buildingId == null) {
      if (!addResourcePopoverOpen) {
        setAddResourceList([]);
        setAddResourceListError(null);
      }
      return;
    }
    let cancelled = false;
    setAddResourceListLoading(true);
    setAddResourceListError(null);
    getResourceSelections(buildingId, {
      type: tab,
      page: 0,
      size: 100,
      search: addResourceSearch.trim() || undefined,
    })
      .then((res) => {
        if (!cancelled) setAddResourceList(res.data || []);
      })
      .catch((err: any) => {
        if (!cancelled) {
          setAddResourceListError(err?.response?.data?.message || "Юкланмади");
          setAddResourceList([]);
        }
      })
      .finally(() => {
        if (!cancelled) setAddResourceListLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [addResourcePopoverOpen, buildingId, tab, addResourceSearch]);

  const handleStatusChange = useCallback(
    async (value: "IN_PROGRESS" | "COMPLETED" | "ARCHIVED") => {
      if (!work?.id) return;
      setStatusChanging(true);
      try {
        await updateWorkStatus(work.id, value);
        setCurrentStatus(
          value === "COMPLETED"
            ? "FINISHED"
            : (value as "IN_PROGRESS" | "ARCHIVED"),
        );
        onSuccess?.();
      } catch (error: any) {
        toast.error(
          "Xatolik",
          error?.response?.data?.message || "Статусни ўзгартиришда хатолик",
        );
      } finally {
        setStatusChanging(false);
      }
    },
    [work?.id, onSuccess, toast],
  );

  const handleRequestResourcesClick = useCallback(async () => {
    if (selectedIds.length === 0) return;
    setRequestError(null);
    setRequestItemsLoading(true);
    setRequestSource(buildingId != null ? String(buildingId) : "");
    setRequestDate(new Date().toISOString().split("T")[0]);
    setRequestOpen(true);
    try {
      const res = await getResourcesByTypeIds(selectedIds);
      const list = res.data ?? [];
      const itemsMap = list.map((row: any) => ({
        id: row.resourceTypeId,
        resourceTypeId: row.resourceTypeId,
        materialType: row.materialType,
        name: row.materialType,
        code: row.code,
        unit: row.unit,
        planAmount: row.planAmount,
        usedAmount: row.usedAmount,
        planRestAmount: row.planRestAmount,
      }));
      const qty: Record<number, number> = {};
      list.forEach((row: any) => {
        qty[row.resourceTypeId] =
          quantities[row.resourceTypeId] ?? row.planRestAmount ?? 0;
      });
      setRequestItems(itemsMap);
      setRequestQty(qty);
    } catch (e: any) {
      setRequestError(
        e?.response?.data?.message || e?.message || "Ресурслар юклашда хатолик",
      );
    } finally {
      setRequestItemsLoading(false);
    }
  }, [selectedIds, quantities, buildingId]);

  const handleRequestSubmit = useCallback(async () => {
    try {
      setRequestSubmitLoading(true);
      setRequestError(null);
      const itemsToSend = requestItems
        .map((item) => {
          const key = Number(item.id ?? item.resourceTypeId ?? 0);
          const amountVal = Number(requestQty[key] ?? 0);
          const resourceTypeId = Number(item.resourceTypeId ?? item.id ?? 0);
          return amountVal > 0 && resourceTypeId
            ? { resourceTypeId, amount: amountVal }
            : null;
        })
        .filter(Boolean) as Array<{ resourceTypeId: number; amount: number }>;

      if (itemsToSend.length === 0) {
        setRequestError("Кам та 1 та ресурс учун миқдор киритинг");
        setRequestSubmitLoading(false);
        return;
      }

      await api.post("/requisitions", {
        type: "REQUEST_MATERIAL",
        sub: {
          sourceId: Number(requestSource) || 0,
          date: requestDate || undefined,
          comment: requestNote ?? "",
          items: itemsToSend,
        },
      });
      toast.success("Муваффақиятли", "Заявка юборилди");
      setRequestOpen(false);
      setRequestItems([]);
      setRequestQty({});
      setRequestNote("");
      setRequestDate(new Date().toISOString().split("T")[0]);
      clearSelection();
    } catch (e: any) {
      setRequestError(
        e?.response?.data?.message || e?.message || "Юборишда хатолик",
      );
    } finally {
      setRequestSubmitLoading(false);
    }
  }, [
    requestItems,
    requestQty,
    requestSource,
    requestDate,
    requestNote,
    toast,
    clearSelection,
  ]);

  const handleRequestDialogClose = useCallback((isOpen: boolean) => {
    setRequestOpen(isOpen);
    if (!isOpen) {
      setRequestItems([]);
      setRequestQty({});
      setRequestNote("");
      setRequestDate(new Date().toISOString().split("T")[0]);
      setRequestError(null);
    }
  }, []);

  const handleSpendResources = useCallback(async () => {
    if (!work?.id) return;
    const selectedResources = getAllSelectedItems();
    if (selectedResources.length === 0) {
      toast.error("Xatolik", "Ресурслар танланмаган");
      return;
    }
    setSpendResourcesLoading(true);
    try {
      const payload = selectedResources.map((item) => {
        const isTechnique = item.tab === "TECHNIQUE";
        const unitPriceValue = isTechnique
          ? (unitPrices[item.resourceTypeId] ?? item.price ?? 0)
          : 0;
        return {
          resourceTypeId: item.resourceTypeId,
          unitPrice: typeof unitPriceValue === "number" ? unitPriceValue : 0,
          amount: quantities[item.resourceTypeId] ?? 0,
          moneyTypeId: 1,
          workOrderId: work.id,
        };
      });
      await consumeResourcesToWorkOrder(payload);
      toast.success("Muvaffaqiyatli", "Ресурслар сарфланди");
      selectedResources.forEach((item) => {
        updateQuantity(item.resourceTypeId, 0);
        removeItemFromSummary(item.resourceTypeId);
      });
      if (refetchResources) await refetchResources();
      // historyItems ni ham yangilash — qaytarish tugmasi darhol ko'rinsin
      if (work?.id) {
        const data = await getWorkOrderResources(work.id);
        setHistoryItems(data || []);
      }
      setResourcesOpen(true);
      onSuccess?.();
    } catch (error: any) {
      console.error("Error spending resources:", error);
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "Ресурсларни сарфлашда хатолик",
      );
    } finally {
      setSpendResourcesLoading(false);
    }
  }, [
    work?.id,
    getAllSelectedItems,
    quantities,
    unitPrices,
    updateQuantity,
    removeItemFromSummary,
    refetchResources,
    toast,
    onSuccess,
  ]);

  const handleAddResourcesFromPopover = useCallback(async () => {
    const idsFromQuantities = Object.entries(addResourceQuantities)
      .filter(([, qty]) => typeof qty === "number" && qty > 0)
      .map(([idStr]) => Number(idStr));
    const allIds = [
      ...new Set([...idsFromQuantities, ...newResourceIdsForPlan]),
    ];
    if (!work?.id || allIds.length === 0) {
      toast.error("Xatolik", "Кам та битта ресурс танланги");
      return;
    }
    setAddResourceSubmitLoading(true);
    try {
      await putPlanResources(work.id, allIds);
      toast.success("Muvaffaqiyatli", "Ресурслар режага қўшилди");
      setAddResourceQuantities({});
      setAddResourceUnitPrices({});
      setNewResourceIdsForPlan([]);
      setNewResourceForm({
        name: "",
        code: "",
        category: "",
        unit: "",
        type: "WORK",
      });
      setAddResourcePopoverOpen(false);
      setAddResourceSearch("");
      if (refetchResources) await refetchResources();
    } catch (e: any) {
      toast.error(
        "Xatolik",
        e?.response?.data?.message || "Ресурсларни қўшишда хатолик",
      );
    } finally {
      setAddResourceSubmitLoading(false);
    }
  }, [
    addResourceQuantities,
    newResourceIdsForPlan,
    work?.id,
    toast,
    refetchResources,
  ]);

  const handleAddNewResource = useCallback(
    async (data: CreateResourceTypeRequest) => {
      if (!data.name?.trim() || !data.code?.trim() || !data.unit?.trim()) {
        toast.error("Xatolik", "Номи, код ва бирлик мажбурий");
        return;
      }
      setNewResourceCreating(true);
      try {
        const res = await postResourceType({
          name: data.name.trim(),
          code: data.code.trim(),
          category: data.category?.trim() ?? "",
          unit: data.unit.trim(),
          type:
            (data.type as "WORK" | "MATERIAL" | "INSTRUMENT" | "TECHNIQUE") ||
            "WORK",
        });
        setNewResourceIdsForPlan((prev) => [...prev, res.id]);
        toast.success("Muvaffaqiyatli", "Янги ресурс яратилди");
        setNewResourceForm({
          name: "",
          code: "",
          category: "",
          unit: "",
          type: "WORK",
        });
      } catch (e: any) {
        toast.error(
          "Xatolik",
          e?.response?.data?.message || "Ресурс яратишда хатолик",
        );
      } finally {
        setNewResourceCreating(false);
      }
    },
    [toast],
  );

  const handleOpenReturnModal = useCallback(
    (item: WorkOrderResourceHistoryItem) => {
      setSelectedReturnItem(item);
      setReturnAmount(item.usedAmount);
      setReturnModalOpen(true);
    },
    [],
  );

  const handleReturnResource = useCallback(async () => {
    if (!selectedReturnItem || returnAmount <= 0) {
      toast.error("Xatolik", "Миқдор киритилмади");
      return;
    }
    if (returnAmount > selectedReturnItem.usedAmount) {
      toast.error("Xatolik", "Қайтариш миқдори жами миқдордан ошмаслиги керак");
      return;
    }
    setReturning(true);
    try {
      const requestData: ReturnResourceRequest[] = [
        { id: selectedReturnItem.id, amount: returnAmount },
      ];
      await returnResources(selectedReturnItem.resourceTypeId, requestData);
      toast.success("Muvaffaqiyatli", "Ресурс қайтарилди");
      setReturnModalOpen(false);
      setSelectedReturnItem(null);
      setReturnAmount(0);
      if (work?.id) {
        const data = await getWorkOrderResources(work.id);
        setHistoryItems(data || []);
      }
    } catch (error: any) {
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "Қайтаришда хатолик",
      );
    } finally {
      setReturning(false);
    }
  }, [selectedReturnItem, returnAmount, work?.id, toast]);

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file || !work?.id) return;
      if (file.size > 1024 * 1024) {
        toast.error("Xatolik", "Rasm hajmi 1MB дан ошмаслиги керак");
        return;
      }
      setImageUploading(true);
      const formData = new FormData();
      formData.append("image", file);
      try {
        const res = await api.post<{ data: Files }>(
          `/files/${work.id}/images?type=WORK_ORDER`,
          formData,
          { headers: { "Content-Type": "multipart/form-data" } },
        );
        if (res.status < 400 && res.data?.data) {
          toast.success("Muvaffaqiyatli", "Rasm yuklandi");
          setFiles((prev) => [...prev, res.data.data]);
        }
      } catch (error: any) {
        toast.error(
          "Xatolik",
          error?.response?.data?.message || "Rasm yuklashda xatolik",
        );
      } finally {
        setImageUploading(false);
      }
    },
    [work?.id, toast],
  );

  const handleRemoveFile = useCallback(
    async (path: string) => {
      try {
        await api.delete(`/files`, { params: { path } });
        toast.success("Муваффақиятли", "Расм ўчирилди");
        setFiles((prev) => prev.filter((f) => f.filePath !== path));
        return true;
      } catch (error: any) {
        toast.error(
          "Хатолик",
          error?.response?.data?.message || "Расм ўчиришда хатолик",
        );
        return false;
      }
    },
    [toast],
  );

  const status = currentStatus || work?.status;
  const isFinishedOrArchived = status === "FINISHED" || status === "ARCHIVED";

  if (!work) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined} className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-xl flex items-center justify-start gap-4">
              <div className="flex items-center gap-2">
                {workCode && (
                  <span className="text-gray-500 font-medium">{workCode}</span>
                )}
                {workTypeName && (
                  <span
                    className="text-gray-900 font-semibold truncate"
                    title={workTypeName}
                  >
                    {workTypeName.length > 50
                      ? `${workTypeName.slice(0, 50)}...`
                      : workTypeName}
                  </span>
                )}
                {unit && <span className="text-gray-500">({unit})</span>}
              </div>
              {status === "PENDING" && (
                <button
                  type="button"
                  onClick={() => handleStatusChange("COMPLETED")}
                  disabled={statusChanging}
                  className="h-8 px-3 text-sm font-medium rounded-md border bg-green-100 text-green-700 hover:bg-green-200 border-green-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {statusChanging ? "..." : "Якунлаш"}
                </button>
              )}
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto flex gap-4 pr-5">
            <div className="flex-1 space-y-4">
              <ResourcesSection
                open={resourcesOpen}
                onOpenChange={setResourcesOpen}
                onRefetch={refetchResources}
                tab={tab}
                onTabChange={setTab}
                canShowAddResource={!isFinishedOrArchived}
                addResourcePopoverOpen={addResourcePopoverOpen}
                onAddResourcePopoverOpenChange={setAddResourcePopoverOpen}
                addResourceSearch={addResourceSearch}
                onAddResourceSearchChange={setAddResourceSearch}
                addResourceListLoading={addResourceListLoading}
                addResourceListError={addResourceListError}
                buildingId={buildingId}
                filteredAddResources={filteredAddResources}
                addResourceQuantities={addResourceQuantities}
                onAddResourceQuantitiesChange={setAddResourceQuantities}
                addResourceUnitPrices={addResourceUnitPrices}
                onAddResourceUnitPricesChange={setAddResourceUnitPrices}
                onAddResourcesFromPopover={handleAddResourcesFromPopover}
                addResourceSubmitLoading={addResourceSubmitLoading}
                newResourceForm={newResourceForm}
                onNewResourceFormChange={(v) =>
                  setNewResourceForm((prev) => ({ ...prev, ...v }))
                }
                onAddNewResource={handleAddNewResource}
                newResourceCreating={newResourceCreating}
                newResourceIdsForPlan={newResourceIdsForPlan}
                onAddResourceFromTypes={() => {}}
                resourcesLoading={resourcesLoading}
                resourcesError={resourcesError}
                items={items}
                total={total}
                selectedIds={selectedIds}
                toggleSelect={toggleSelect}
                quantities={quantities}
                updateQuantity={updateQuantity}
                ensureItemInSummary={ensureItemInSummary}
                removeItemFromSummary={removeItemFromSummary}
                unitPrices={unitPrices}
                updateUnitPrice={updateUnitPrice}
                work={work}
                currentStatus={currentStatus}
                isForeman={false}
                isWarehouseman={true}
                canRequestResource={canRequestResource && !isFinishedOrArchived}
                summaryItems={summaryItems}
                onSpendResources={handleSpendResources}
                onRequestResourcesClick={
                  canRequestResource && !isFinishedOrArchived
                    ? handleRequestResourcesClick
                    : undefined
                }
                submitLoading={spendResourcesLoading}
                quantityExceededId={quantityExceededId ?? undefined}
                onClearQuantityExceeded={clearQuantityExceeded}
                historyItems={historyItems}
                onOpenReturnModal={
                  isFinishedOrArchived ? undefined : handleOpenReturnModal
                }
              />

              <HistorySection
                open={historyOpen}
                onOpenChange={setHistoryOpen}
                tab={historyTab}
                onTabChange={setHistoryTab}
                items={historyItems}
                loading={historyLoading}
                error={historyError}
                onRefetch={async () => {
                  if (!work?.id) return;
                  setHistoryLoading(true);
                  setHistoryError(null);
                  try {
                    const data = await getWorkOrderResources(work.id);
                    setHistoryItems(data || []);
                  } catch (error: any) {
                    setHistoryError(
                      error?.response?.data?.message ||
                        error?.message ||
                        "Ресурслар тарихи юклашда хатолик",
                    );
                  } finally {
                    setHistoryLoading(false);
                  }
                }}
                isWarehouseman={true}
                isForeman={false}
              />

              <FilesSection
                open={filesOpen}
                onOpenChange={setFilesOpen}
                files={files}
                uploading={imageUploading}
                onFileSelect={handleFileSelect}
                onRemoveFile={handleRemoveFile}
                onPreview={(url) => {
                  setImagePreviewUrl(url);
                  setImageModalOpen(true);
                }}
                reportData={null}
                onReportClick={() => {}}
              />
            </div>

            <DetailsSidebar
              fetching={fetching}
              buildingId={buildingId}
              buildingSectionId={buildingSectionId}
              onBuildingIdChange={(id) => setBuildingId(id)}
              onBuildingSectionIdChange={(id) => setBuildingSectionId(id)}
              buildings={buildings}
              buildingSection={buildingSection}
              categoryName={categoryName}
              unit={unit}
              amount={amount}
              unitPrice={unitPrice}
              workOrderDetail={workOrderDetail}
              work={work}
              brigadirOpen={false}
              onBrigadirOpenChange={() => {}}
              brigadirSearch=""
              onBrigadirSearchChange={() => {}}
              filteredBrigadirs={[]}
              bossId={bossId}
              onBossIdChange={() => {}}
              selectedBrigadir={null}
              onDetailsDirty={() => {}}
              showCreateBrigadir={false}
              onShowCreateBrigadirChange={() => {}}
              newBrigadirData={{
                fullName: "",
                phoneNumber: "",
                password: "default123@",
                buildingIds: [],
                salary: null,
                moneyTypeId: 1,
                jobTitle: "",
                roles: [],
                comment: null,
              }}
              onNewBrigadirDataChange={() => {}}
              creatingBrigadir={false}
              onCreateBrigadir={() => {}}
              startDate={startDate}
              endDate={endDate}
              comment={comment}
              onStartDateChange={setStartDate}
              onEndDateChange={setEndDate}
              onCommentChange={setComment}
            />
          </div>
        </DialogContent>
      </Dialog>

      <ReturnResourceDialog
        open={returnModalOpen}
        onOpenChange={setReturnModalOpen}
        selectedItem={selectedReturnItem}
        returnAmount={returnAmount}
        onReturnAmountChange={setReturnAmount}
        onConfirm={handleReturnResource}
        returning={returning}
      />

      {canRequestResource && (
        <ResourceRequestDialog
          open={requestOpen}
          onOpenChange={handleRequestDialogClose}
          title="Ресурс сўраш"
          description="Ҳар бир ресурс учун сўралган миқдорни киритинг."
          itemLabel="Ресурс"
          requestSource={requestSource}
          onSourceChange={setRequestSource}
          buildingOptions={buildingOptionsForRequest}
          hideSourceSelect={true}
          sourceLabel={
            buildings.find(
              (b: { id: number; name: string }) => b.id === buildingId,
            )?.name ??
            work?.buildingName ??
            ""
          }
          requestItems={requestItems}
          requestQty={requestQty}
          onQtyChange={(key, value) => {
            setRequestQty((prev) => ({ ...prev, [key]: value }));
          }}
          requestLoading={requestItemsLoading}
          requestError={requestError}
          requestNote={requestNote}
          onNoteChange={setRequestNote}
          requestDate={requestDate}
          onDateChange={setRequestDate}
          onSubmit={handleRequestSubmit}
          submitLoading={requestSubmitLoading}
          selectedCount={requestItems.length}
        />
      )}

      <ImagePreviewDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        imageUrl={imagePreviewUrl}
        alt="Material"
      />
    </>
  );
});
