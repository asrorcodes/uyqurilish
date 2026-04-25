/**
 * WarehousemanBoardModal uchun barcha state, effect va handlerlar.
 */
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import { useEstimateResources, type ResourceItem } from "../hooks";
import {
  getWorkOrder,
  getWorkOrderResources,
  updateWorkStatus,
  consumeResourcesToWorkOrder,
  getResourceSelections,
  getSelectionsResources,
  putPlanResources,
  postResourceType,
  returnResources,
  uploadWorkOrderDocument,
  type WorkOrderDetail,
  type WorkOrderResourceHistoryItem,
  type ReturnResourceRequest,
  type CreateResourceTypeRequest,
  type Files,
} from "../../../../api/boardApi";
import type { BoardWorkItem } from "../types";
import { useAppToast } from "@/components/common/toast";
import { showRequisitionSuccessToast } from "@/components/common/requisition-success-toast-content";
import { useToast } from "@/hooks/use-toast";
import { api } from "../api";
import { usePermissions } from "@/shared/common/usePermissions";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

export interface UseWarehousemanBoardModalProps {
  open: boolean;
  work: BoardWorkItem | null;
  onSuccess?: () => void;
}

export function useWarehousemanBoardModal({
  open,
  work,
  onSuccess,
}: UseWarehousemanBoardModalProps) {
  const toast = useAppToast();
  const { toast: toastWithNode } = useToast();
  const toastRef = useRef(toast);
  toastRef.current = toast;
  const onSuccessRef = useRef(onSuccess);
  onSuccessRef.current = onSuccess;
  const workOrderFetchedKeyRef = useRef<string | null>(null);
  const { data: permissionsList } = usePermissions();
  const { user } = useAuthStore();
  const roles = (user?.roles ?? []).map((r) => String(r).toUpperCase());
  const isWarehouseman = roles.includes("WAREHOUSEMAN");
  const isAdmin = roles.includes("ADMIN");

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
    "IN_PROGRESS" | "PENDING" | "FINISHED" | "COMPLETED" | "ARCHIVED" | null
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

  // Default holat: omborchi uchun "Ресурслар" bo'limi ochiq turadi
  const [resourcesOpen, setResourcesOpen] = useState(true);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [addResourcePopoverOpen, setAddResourcePopoverOpen] = useState(false);
  const [addResourceSearch, setAddResourceSearch] = useState("");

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
  const [images, setImages] = useState<Files[]>([]);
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
    allSelected,
    toggleSelectAll,
    ensureItemInSummary,
    removeItemFromSummary,
    getAllSelectedItems,
    refetch: refetchResources,
    clearSelection,
  } = useEstimateResources({
    open: open && !!work && resourcesOpen,
    workOrderId: work?.id,
    workAmount: amount || 0,
    restrictQuantityToWarehouse: true,
  });

  const {
    data: addResourceData,
    fetchNextPage: addResourceFetchNextPage,
    hasNextPage: addResourceHasNextPage,
    isFetchingNextPage: addResourceIsFetchingNextPage,
    isLoading: addResourceListLoading,
    error: _addResourceQueryError,
    refetch: refetchAddResourceList,
  } = useInfiniteQuery({
    queryKey: ["resource-selections", buildingId, tab, addResourceSearch],
    initialPageParam: 0,
    queryFn: async ({ pageParam = 0 }) => {
      if (buildingId == null) return { data: [], metadata: { total: 0 } };
      const res = await getResourceSelections(buildingId, {
        type: tab,
        page: pageParam as number,
        size: 30,
        search: addResourceSearch.trim() || undefined,
      });
      return res;
    },
    getNextPageParam: (lastPage: any, allPages: any[]) => {
      const currentLoaded = allPages.flatMap((p) => p.data).length;
      const total = lastPage.metadata?.total ?? 0;
      return currentLoaded < total ? allPages.length : undefined;
    },
    enabled: addResourcePopoverOpen && buildingId != null,
  });

  const addResourceListError = _addResourceQueryError
    ? ((_addResourceQueryError as Error)?.message ?? "Юкланмади")
    : null;

  const addResourceList = useMemo(() => {
    if (!addResourceData) return [];
    return addResourceData.pages.flatMap((page: any) => page.data);
  }, [addResourceData]);

  type ResourceItemWithTab = ResourceItem & {
    tab: "MATERIAL" | "INSTRUMENT" | "TECHNIQUE";
  };
  const summaryItems = useMemo(
    () =>
      getAllSelectedItems().filter(
        (item: ResourceItemWithTab) =>
          (quantities[item.resourceTypeId] ?? 0) > 0,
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

  // Fetch work order when modal opens (once per open+work.id; ref prevents infinite loop)
  useEffect(() => {
    if (!open) {
      workOrderFetchedKeyRef.current = null;
      return;
    }
    const workId = work?.id;
    if (!workId) return;
    const fetchKey = `warehouseman-${workId}`;
    if (workOrderFetchedKeyRef.current === fetchKey) return;
    workOrderFetchedKeyRef.current = fetchKey;

    const workCodeFromWork = work?.workCode;
    const origStatusFromWork = (work?.originalStatus ?? work?.status) as string;

    const fetchWorkOrder = async () => {
      setFetching(true);
      try {
        const detail = await getWorkOrder(workId);
        setWorkOrderDetail(detail);
        setFiles(detail.files || []);
        setImages(detail.images || []);
        if (buildings.length > 0) {
          const building = buildings.find(
            (b: { name: string }) => b.name === detail.buildingName,
          );
          if (building) setBuildingId(building.id);
        }
        setCategoryName(detail.workCategory || "");
        setWorkTypeName(detail.workType || "");
        setWorkCode(detail.workCode || workCodeFromWork || "");
        setUnit(detail.unit || "");
        setAmount(detail.amount || 0);
        setUnitPrice(detail.unitPrice || 0);
        setBossId(detail.bossId || null);
        setStartDate(detail.start || "");
        setEndDate(detail.end || "");
        setComment(detail.comment || "");
        if (
          origStatusFromWork === "IN_PROGRESS" ||
          origStatusFromWork === "PENDING" ||
          origStatusFromWork === "FINISHED" ||
          origStatusFromWork === "ARCHIVED"
        ) {
          setCurrentStatus(
            origStatusFromWork as
              | "IN_PROGRESS"
              | "PENDING"
              | "FINISHED"
              | "ARCHIVED",
          );
        }
      } catch (error: any) {
        toastRef.current.error(
          "Хатолик",
          error?.response?.data?.message || "Маълумот юклашда хатолик",
        );
      } finally {
        setFetching(false);
      }
    };
    fetchWorkOrder();
  }, [work?.id, open]);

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
      setImages([]);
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

  const refetchHistory = useCallback(async () => {
    if (!work?.id) return;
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
  }, [work?.id]);

  // Add resource list (popover) managed by useInfiniteQuery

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
        onSuccessRef.current?.();
      } catch (error: any) {
        toastRef.current.error(
          "Хатолик",
          error?.response?.data?.message || "Статусни ўзгартиришда хатолик",
        );
      } finally {
        setStatusChanging(false);
      }
    },
    [work?.id],
  );

  const handleRequestResourcesClick = useCallback(async () => {
    if (selectedIds.length === 0) return;
    setRequestError(null);
    setRequestItemsLoading(true);
    setRequestSource(buildingId != null ? String(buildingId) : "");
    setRequestDate(new Date().toISOString().split("T")[0]);
    setRequestOpen(true);
    try {
      const res = await getSelectionsResources([work!.id], tab, selectedIds);
      const list = res.data ?? [];
      const itemsMap = list.map((row: any) => {
        const planAmount = row.planAmount || 0;
        const usedAmount = row.usedAmount || 0;
        const available = row.amount || 0;
        const planRestAmount = Math.max(0, planAmount - usedAmount - available);

        return {
          id: row.resourceTypeId,
          resourceTypeId: row.resourceTypeId,
          materialType: row.materialType,
          name: row.materialType,
          code: row.code,
          unit: row.unit,
          planAmount: planAmount,
          usedAmount: usedAmount,
          planRestAmount: planRestAmount,
          amount: row.amount,
        };
      });
      const qty: Record<number, number> = {};
      list.forEach((row: any) => {
        const planAmount = row.planAmount || 0;
        const usedAmount = row.usedAmount || 0;
        const available = row.amount || 0;
        const planRestAmount = Math.max(0, planAmount - usedAmount - available);

        qty[row.resourceTypeId] = planRestAmount;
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

      const res = await api.post<{ data?: number }>("/requisitions", {
        type: "REQUEST_MATERIAL",
        sub: {
          sourceId: Number(requestSource) || 0,
          date: requestDate || undefined,
          comment: requestNote ?? "",
          items: itemsToSend,
        },
        path: "/resource-board/requests",
      });
      const rawId =
        res.data?.data ?? (typeof res.data === "number" ? res.data : undefined);
      const requisitionId = typeof rawId === "number" ? rawId : null;
      showRequisitionSuccessToast(toastWithNode, requisitionId);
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
    toastWithNode,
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
      toast.error("Хатолик", "Ресурслар танланмаган");
      return;
    }
    setSpendResourcesLoading(true);
    try {
      const payload = selectedResources
        .map((item: ResourceItemWithTab) => {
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
        })
        .filter((p) => p.amount > 0);

      if (payload.length === 0) {
        toast.error(
          "Хатолик",
          "Сарфлаш учун камида битта ресурсга миқдор киритинг",
        );
        setSpendResourcesLoading(false);
        return;
      }

      await consumeResourcesToWorkOrder(payload);
      toastRef.current.success("Муваффақиятли", "Ресурслар сарфланди");
      selectedResources.forEach((item: ResourceItemWithTab) => {
        updateQuantity(item.resourceTypeId, 0);
        removeItemFromSummary(item.resourceTypeId);
      });
      if (refetchResources) await refetchResources();
      if (work?.id) {
        const data = await getWorkOrderResources(work.id);
        setHistoryItems(data || []);
      }
      setResourcesOpen(true);
      setHistoryOpen(true);
    } catch (error: any) {
      // eslint-disable-next-line no-console
      console.error("Error spending resources:", error);
      toastRef.current.error(
        "Хатолик",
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
  ]);

  const handleAddResourcesFromPopover = useCallback(async () => {
    const idsFromQuantities = Object.entries(addResourceQuantities)
      .filter(([, qty]) => typeof qty === "number" && qty > 0)
      .map(([idStr]) => Number(idStr));
    const allIds = [
      ...new Set([...idsFromQuantities, ...newResourceIdsForPlan]),
    ].filter(
      (id): id is number =>
        typeof id === "number" && Number.isFinite(id) && id > 0,
    );
    if (!work?.id || allIds.length === 0) {
      toast.error("Хатолик", "Кам та битта ресурс танланги");
      return;
    }
    setAddResourceSubmitLoading(true);
    try {
      await putPlanResources(work.id, allIds);
      toast.success("Муваффақиятли", "Ресурслар режага қўшилди");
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
        "Хатолик",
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
        toast.error("Хатолик", "Номи, код ва бирлик мажбурий");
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
        // Backend may wrap response as { data: { id: ... } } or return id directly
        const newId =
          typeof (res as any)?.data?.id === "number"
            ? (res as any).data.id
            : res.id;
        if (typeof newId === "number" && newId > 0) {
          setNewResourceIdsForPlan((prev) => [...prev, newId]);
        }
        toast.success("Муваффақиятли", "Янги ресурс яратилди");
        setNewResourceForm({
          name: "",
          code: "",
          category: "",
          unit: "",
          type: "WORK",
        });
        // Refresh the list so the newly created resource appears immediately
        refetchAddResourceList();
      } catch (e: any) {
        toast.error(
          "Хатолик",
          e?.response?.data?.message || "Ресурс яратишда хатолик",
        );
      } finally {
        setNewResourceCreating(false);
      }
    },
    [toast, buildingId, tab, addResourceSearch],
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
    if (!work?.id || !selectedReturnItem || returnAmount <= 0) {
      toast.error("Хатолик", "Миқдор киритилмади");
      return;
    }
    if (returnAmount > selectedReturnItem.usedAmount) {
      toast.error("Хатолик", "Қайтариш миқдори жами миқдордан ошмаслиги керак");
      return;
    }
    setReturning(true);
    try {
      const requestData: ReturnResourceRequest[] = [
        { id: selectedReturnItem.resourceTypeId, amount: returnAmount },
      ];
      await returnResources(work.id, requestData);
      toast.success("Муваффақиятли", "Ресурс қайтарилди");
      setReturnModalOpen(false);
      setSelectedReturnItem(null);
      setReturnAmount(0);
      setResourcesOpen(true);
      setHistoryOpen(true);
      if (refetchResources) await refetchResources();
      if (work?.id) {
        const data = await getWorkOrderResources(work.id);
        setHistoryItems(data || []);
      }
    } catch (error: any) {
      toast.error(
        "Хатолик",
        error?.response?.data?.message || "Қайтаришда хатолик",
      );
    } finally {
      setReturning(false);
    }
  }, [selectedReturnItem, returnAmount, work?.id, toast, refetchResources]);

  const handleImageUpload = useCallback(
    async (file: File): Promise<Files | null> => {
      if (!file) {
        toast.error("Хатолик", "Файл танланмаган");
        return null;
      }
      // 1MB limit
      if (file.size > 1 * 1024 * 1024) {
        toast.error("Хатолик", "Файл ҳажми 1MB дан катта бўлмаслиги керак");
        return null;
      }

      setImageUploading(true);
      try {
        const uploaded = await uploadWorkOrderDocument(
          work!.id,
          file,
          work!.status,
          isWarehouseman || isAdmin ? "WORK_ORDER" : undefined,
        );
        toast.success("Муваффақиятли", "Файл юкланди");
        const isImage =
          file.type === "image/png" ||
          file.type === "image/jpeg" ||
          file.type === "image/jpg";
        if (isImage) {
          setImages((prev) => [...prev, uploaded]);
        } else {
          setFiles((prev) => [...prev, uploaded]);
        }
        setFilesOpen(true);
        return uploaded;
      } catch (error: any) {
        toast.error(
          "Хатолик",
          error?.response?.data?.message || "Файл юклашда хатолик",
        );
        return null;
      } finally {
        setImageUploading(false);
      }
    },
    [work?.id, toast],
  );

  const handleFileSelect = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      const selectedFiles = Array.from(e.target.files || []);
      if (selectedFiles.length > 0) {
        await handleImageUpload(selectedFiles[0]);
      }
    },
    [handleImageUpload],
  );

  const handleRemoveFile = useCallback(
    async (path: string) => {
      try {
        const result = await api.delete(`/files`, { params: { path } });
        if (result.status < 400) {
          toast.success("Муваффақиятли", "Файл ўчирилди");
          setFiles((prev) => prev.filter((f) => f.filePath !== path));
          setImages((prev) => prev.filter((f) => f.filePath !== path));
          return true;
        }
        toast.error("Хатолик", "Файл ўчиришда хатолик");
        return false;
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

  const status = currentStatus || work?.status;
  const isFinishedOrArchived = status === "FINISHED" || status === "ARCHIVED";

  return {
    // flags
    canRequestResource,
    fetching,
    status,
    isFinishedOrArchived,
    currentStatus,
    statusChanging,
    // core data
    workOrderDetail,
    buildingId,
    buildingSectionId,
    categoryName,
    workTypeName,
    workCode,
    unit,
    amount,
    unitPrice,
    bossId,
    startDate,
    endDate,
    comment,
    files,
    buildings,
    buildingSection,
    // sections open
    resourcesOpen,
    setResourcesOpen,
    historyOpen,
    setHistoryOpen,
    filesOpen,
    setFilesOpen,
    // resources hook
    tab,
    setTab,
    resourcesLoading,
    resourcesError,
    items,
    total,
    selectedIds,
    quantities,
    unitPrices,
    allSelected,
    toggleSelectAll,
    quantityExceededId,
    clearQuantityExceeded,
    toggleSelect,
    updateQuantity,
    updateUnitPrice,
    ensureItemInSummary,
    removeItemFromSummary,
    getAllSelectedItems,
    refetchResources,
    summaryItems,
    // add resources popover
    addResourcePopoverOpen,
    setAddResourcePopoverOpen,
    addResourceSearch,
    setAddResourceSearch,
    addResourceListLoading,
    addResourceListError,
    filteredAddResources,
    addResourceQuantities,
    setAddResourceQuantities,
    addResourceUnitPrices,
    setAddResourceUnitPrices,
    addResourceSubmitLoading,
    newResourceForm,
    setNewResourceForm,
    newResourceCreating,
    newResourceIdsForPlan,
    addResourceHasNextPage,
    addResourceFetchNextPage,
    addResourceIsFetchingNextPage,
    // files state
    images,
    imageUploading,
    imageModalOpen,
    setImageModalOpen,
    imagePreviewUrl,
    setImagePreviewUrl,
    // history
    historyTab,
    setHistoryTab,
    historyItems,
    historyLoading,
    historyError,
    refetchHistory,
    // return modal
    returnModalOpen,
    setReturnModalOpen,
    selectedReturnItem,
    setSelectedReturnItem,
    returnAmount,
    setReturnAmount,
    returning,
    // request modal
    requestOpen,
    buildingOptionsForRequest,
    requestItems,
    requestQty,
    setRequestQty,
    requestSource,
    setRequestSource,
    requestNote,
    setRequestNote,
    requestDate,
    setRequestDate,
    requestError,
    requestSubmitLoading,
    requestItemsLoading,
    spendResourcesLoading,
    // handlers
    setBuildingId,
    setBuildingSectionId,
    setCategoryName,
    setWorkTypeName,
    setWorkCode,
    setUnit,
    setAmount,
    setUnitPrice,
    setBossId,
    setStartDate,
    setEndDate,
    setComment,
    handleStatusChange,
    handleRequestResourcesClick,
    handleRequestSubmit,
    handleRequestDialogClose,
    handleSpendResources,
    handleAddResourcesFromPopover,
    handleAddNewResource,
    handleOpenReturnModal,
    handleReturnResource,
    handleFileSelect,
    handleRemoveFile,
  };
}

export type UseWarehousemanBoardModalReturn = ReturnType<
  typeof useWarehousemanBoardModal
>;
