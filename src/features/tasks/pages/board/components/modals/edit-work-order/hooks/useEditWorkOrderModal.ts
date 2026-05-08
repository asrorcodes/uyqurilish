/**
 * EditWorkOrderModal uchun barcha state, effect va handlerlar.
 */
import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { useBrigadirs } from "../../../../../work-plan/hooks/useWorkPlan";
import { useWorkOrderTags } from "../../../../hooks/useBoardDataQuery";
import { useEstimateResources } from "./useEstimateResources";
import { chiefCreate } from "@/features/chiefs/api/chiefApi";
import { useRoles } from "@/features/chiefs/hooks/useChiefs";
import type { ChiefCreateRequest } from "@/features/chiefs/types";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import {
  getWorkOrder,
  updateWorkOrder,
  getWorkOrderResources,
  getWorkOrderPrePayments,
  updateWorkStatus,
  returnResources,
  consumeResourcesToWorkOrder,
  getResourceSelections,
  getSelectionsResources,
  putPlanResources,
  postResourceType,
  uploadWorkOrderDocument,
  type UpdateWorkOrderRequest,
  type WorkOrderDetail,
  type WorkOrderResourceHistoryItem,
  type PrePaymentItem,
  type Files,
  type ReturnResourceRequest,
  type CreateResourceTypeRequest,
} from "../api";
import type { BoardWorkItem } from "../types";
import { api } from "../api";
import { useAppToast } from "@/components/common/toast";
import { usePermissions } from "@/shared/common/usePermissions";
import { useAuthStore } from "@/features/auth/store/useAuthStore";

export interface UseEditWorkOrderModalProps {
  open: boolean;
  work: BoardWorkItem | null;
  onSuccess?: () => void;
  onOpenChange: (open: boolean) => void;
  permissions?: {
    isRequestMoney: boolean;
    isCreate: boolean;
    isUpdateStatus: boolean;
    isUpdateChildStatus: boolean;
    isUpdate: boolean;
    isDelete: boolean;
  } | null;
  isForeman?: boolean;
  isWarehouseman?: boolean;
  /** Drag Жараёнда → Якунланди scenariysi uchun: avtomatik hisobot so'rovini o‘chirish */
  skipAutoReport?: boolean;
}

export function useEditWorkOrderModal({
  open,
  work,
  onSuccess,
  onOpenChange,
  permissions,
  isForeman = false,
  isWarehouseman = false,
  skipAutoReport = false,
}: UseEditWorkOrderModalProps) {
  const onSuccessRef = useRef(onSuccess);
  const onOpenChangeRef = useRef(onOpenChange);
  onSuccessRef.current = onSuccess;
  onOpenChangeRef.current = onOpenChange;

  const { user } = useAuthStore();
  const isAdmin = (user?.roles ?? []).some(
    (r) => String(r).toUpperCase() === "ADMIN",
  );
  const canShowAddResource = isWarehouseman || isAdmin;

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
  const [imageUploading, setImageUploading] = useState(false);
  const [categoryName, setCategoryName] = useState<string>("");
  const [workTypeName, setWorkTypeName] = useState<string>("");
  const [workCode, setWorkCode] = useState<string>("");
  const [unit, setUnit] = useState<string>("");
  const [amount, setAmount] = useState<number>(0);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [moneyTypeId, setMoneyTypeId] = useState<number | null>(null);
  const [bossId, setBossId] = useState<number | null>(null);
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [comment, setComment] = useState<string>("");
  const [tag, setTag] = useState<string>("");
  const [tagSearch, setTagSearch] = useState("");
  /** Иш буюрмасининг қаватлар бўйича тақсимоти: { [floor]: amount }. */
  const [floors, setFloors] = useState<Record<number, number>>({});
  /** Объект бўлимидаги жами қаватлар сони (GET'дан келади). */
  const [floorCount, setFloorCount] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [workOrderDetail, setWorkOrderDetail] =
    useState<WorkOrderDetail | null>(null);
  const [requiredWorkId, setRequiredWorkId] = useState<number | null>(null);
  const [currentStatus, setCurrentStatus] = useState<
    "IN_PROGRESS" | "FINISHED" | "ARCHIVED" | "COMPLETED" | null
  >(null);
  const [statusChanging, setStatusChanging] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const toast = useAppToast();

  const { buildings } = useUserBuildings();
  const { buildingSection } = useBuildingSection(buildingId);

  const [detailsOpen, setDetailsOpen] = useState(true);
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [prePaymentsOpen, setPrePaymentsOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [brigadirOpen, setBrigadirOpen] = useState(false);
  const [brigadirSearch, setBrigadirSearch] = useState("");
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
  const [newResourceIdsForPlan, setNewResourceIdsForPlan] = useState<number[]>(
    [],
  );
  const [newResourceForm, setNewResourceForm] =
    useState<CreateResourceTypeRequest>({
      name: "",
      code: "",
      category: "",
      unit: "",
      type: "WORK",
    });
  const [newResourceCreating, setNewResourceCreating] = useState(false);
  const [showCreateBrigadir, setShowCreateBrigadir] = useState(false);
  const [creatingBrigadir, setCreatingBrigadir] = useState(false);
  const [newBrigadirData, setNewBrigadirData] = useState<ChiefCreateRequest>({
    fullName: "",
    phoneNumber: "",
    password: "default123@",
    buildingIds: buildingId ? [buildingId] : [],
    salary: null,
    moneyTypeId: 1,
    jobTitle: "",
    roles: [],
    comment: null,
  });

  const [files, setFiles] = useState<Files[]>([]);
  const [images, setImages] = useState<Files[]>([]);
  const [reportOpen, setReportOpen] = useState(false);
  const [reportLoading, setReportLoading] = useState(false);
  const [reportData, setReportData] = useState<any | null>(null);
  const [reportWorkOrderId, setReportWorkOrderId] = useState<number | null>(
    null,
  );
  const [bossName, setReportBossName] = useState<string>("");

  const [historyTab, setHistoryTab] = useState<
    "all" | "material" | "instrument" | "technique"
  >("all");
  const [historyItems, setHistoryItems] = useState<
    WorkOrderResourceHistoryItem[]
  >([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState<string | null>(null);

  const [prePayments, setPrePayments] = useState<PrePaymentItem[]>([]);
  const [prePaymentsLoading, setPrePaymentsLoading] = useState(false);
  const [prePaymentsError, setPrePaymentsError] = useState<string | null>(null);
  const [prePaymentsSum, setPrePaymentsSum] = useState<number>(0);
  const [prePaymentsRest, setPrePaymentsRest] = useState<number>(0);

  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [selectedReturnItem, setSelectedReturnItem] =
    useState<WorkOrderResourceHistoryItem | null>(null);
  const [returnAmount, setReturnAmount] = useState<number>(0);
  const [returning, setReturning] = useState(false);

  const [requestOpen, setRequestOpen] = useState(false);
  const [requestItems, setRequestItems] = useState<any[]>([]);
  const [requestQty, setRequestQty] = useState<Record<number, number>>({});
  const [requestSource, setRequestSource] = useState<string>("");
  const [requestNote, setRequestNote] = useState("");
  const [requestDate, setRequestDate] = useState(
    () => new Date().toISOString().split("T")[0],
  );
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestSubmitLoading, setRequestSubmitLoading] = useState(false);
  const [requestItemsLoading, setRequestItemsLoading] = useState(false);

  const [isDetailsDirty, setIsDetailsDirty] = useState(false);

  const {
    brigadirs,
    refetch: refetchBrigadirs,
    hasMore: brigadirsHasMore,
    loadingMore: brigadirsLoadingMore,
    loadMore: loadMoreBrigadirs,
  } = useBrigadirs(requiredWorkId || undefined, brigadirSearch);
  const { chiefRole } = useRoles();

  const selectedBrigadir = brigadirs.find((chief: any) => chief.id === bossId);

  const filteredBrigadirs = useMemo(() => brigadirs, [brigadirs]);

  // Modal yopiq bo‘lganda teglar API chaqirilmaydi (useWorkOrderTags — useBoardDataQuery)
  const { data: tagsData } = useWorkOrderTags(tagSearch, { enabled: open });
  const tagOptions = useMemo(() => {
    return (tagsData?.data ?? []).map((t: string) => ({
      label: t,
      value: t,
    }));
  }, [tagsData]);

  const {
    tab,
    loading: resourcesLoading,
    error: resourcesError,
    items,
    total,
    selectedIds,
    quantities,
    unitPrices,
    quantityExceededId,
    clearQuantityExceeded,
    setTab,
    toggleSelect,
    updateQuantity,
    updateUnitPrice,
    allSelected,
    toggleSelectAll,
    ensureItemInSummary,
    removeItemFromSummary,
    getAllSelectedItems,
    refetch: refetchResources,
  } = useEstimateResources({
    open: open && !!work && resourcesOpen,
    workOrderId: work?.status !== "CREATED" ? work?.id : undefined,
    requiredWorkId:
      work?.status === "CREATED"
        ? (requiredWorkId ?? work?.requiredWorkId ?? work?.id)
        : undefined,
    workAmount: amount || 0,
    restrictQuantityToWarehouse: isWarehouseman,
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

  const handleViewReport = useCallback(
    async (id: number, boosId: number, bossNameStr: string) => {
      try {
        setReportLoading(true);
        setReportWorkOrderId(id);
        setReportBossName(bossNameStr);
        const res = await api.get(`/reports/works/chiefs/${boosId}`, {
          params: { workOrderId: id },
        });
        if (res.status < 400 && res.data?.data) {
          setReportData(res.data.data);
        } else {
          toast.error("Хатолик", "Ҳисобот юклашда хатолик");
        }
      } catch (e) {
        setReportData(null);
        toast.error("Хатолик", "Ҳисобот юклашда хатолик");
      } finally {
        setReportLoading(false);
      }
    },
    [toast],
  );

  useEffect(() => {
    if (work && open && work.id) {
      const fetchWorkOrder = async () => {
        setFiles([]);
        setFetching(true);
        try {
          const detail = await getWorkOrder(work.id);
          setWorkOrderDetail(detail);
          setFiles(detail.files ?? []);
          setImages(detail.images ?? []);

          // IN_PROGRESS: hisobot so'rovi yuborilmayди;
          // PENDING (ЯКУНЛАНДИ ustunidagi "кутилмоқда"): ham yuborилmayди;
          // skipAutoReport=true bo'lsa — drag Жараёнда → Якунланди scenariysi uchun butunlay o'chiriladi.
          const shouldSkipReport =
            skipAutoReport ||
            work.status === "IN_PROGRESS" ||
            work.originalStatus === "PENDING";

          if (!shouldSkipReport) {
            handleViewReport(detail.id, detail.bossId, detail.bossName);
          }

          if (buildings.length > 0) {
            const building = buildings.find(
              (b) => b.name === detail.buildingName,
            );
            if (building) setBuildingId(building.id);
          }

          setCategoryName(detail.workCategory || "");
          setWorkTypeName(detail.workType || "");
          setWorkCode(detail.workCode || work.workCode || "");
          setUnit(detail.unit || "");
          setAmount(detail.amount || 0);
          setUnitPrice(detail.unitPrice || 0);
          setMoneyTypeId(1);
          setBossId(detail.bossId || null);
          setStartDate(detail.start || "");
          setEndDate(detail.end || "");
          setComment(detail.comment || "");
          setTag(detail.tag || "");
          setFloorCount(
            typeof (detail as WorkOrderDetail).floorCount === "number"
              ? (detail as WorkOrderDetail).floorCount || 0
              : 0,
          );
          {
            const floorsMap: Record<number, number> = {};
            const floorList = (detail as WorkOrderDetail).floors;
            if (Array.isArray(floorList)) {
              for (const f of floorList) {
                if (f && typeof f.floor === "number") {
                  floorsMap[f.floor] = Number(f.amount) || 0;
                }
              }
            }
            setFloors(floorsMap);
          }
          setRequiredWorkId(
            detail.requiredWorkId || work.requiredWorkId || work.id || null,
          );

          if (
            work.status === "IN_PROGRESS" ||
            work.status === "FINISHED" ||
            work.status === "ARCHIVED" ||
            work.status === "COMPLETED"
          ) {
            setCurrentStatus(
              work.status as
                | "IN_PROGRESS"
                | "FINISHED"
                | "ARCHIVED"
                | "COMPLETED",
            );
          }
        } catch (error: any) {
          console.error("Error fetching work order:", error);
          toast.error(
            "Хатолик",
            error?.response?.data?.message || "Маълумот юклашда хатолик",
          );
        } finally {
          setFetching(false);
        }
      };
      fetchWorkOrder();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work?.id, open]);

  useEffect(() => {
    if (workOrderDetail && buildings.length > 0 && !buildingId) {
      const building = buildings.find(
        (b) => b.name === workOrderDetail.buildingName,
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
        (s) => s.name === workOrderDetail.buildingSection,
      );
      if (section) setBuildingSectionId(section.id);
    }
  }, [workOrderDetail, buildingId, buildingSection, buildingSectionId]);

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
      setMoneyTypeId(null);
      setBossId(null);
      setStartDate("");
      setEndDate("");
      setComment("");
      setTag("");
      setTagSearch("");
      setFloors({});
      setFloorCount(0);
      setFiles([]);
      setImages([]);
      setRequiredWorkId(null);
      setCurrentStatus(null);
      setIsDetailsDirty(false);
      setShowCreateBrigadir(false);
      setBrigadirSearch("");
      setNewBrigadirData({
        fullName: "",
        phoneNumber: "",
        password: "default123@",
        buildingIds: [],
        salary: null,
        moneyTypeId: 1,
        jobTitle: "",
        roles: [],
        comment: null,
      });
      setResourcesOpen(false);
      setHistoryOpen(false);
      setPrePaymentsOpen(false);
      setFilesOpen(false);
    }
  }, [open]);

  useEffect(() => {
    if (buildingId) {
      setNewBrigadirData((prev) => ({ ...prev, buildingIds: [buildingId] }));
    }
  }, [buildingId]);

  const summaryItems = useMemo(
    () =>
      getAllSelectedItems().filter(
        (item) => (quantities[item.resourceTypeId] ?? 0) > 0,
      ),
    [quantities, selectedIds, getAllSelectedItems],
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
      const itemsList = list.map((row) => {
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
      list.forEach((row) => {
        const planAmount = row.planAmount || 0;
        const usedAmount = row.usedAmount || 0;
        const available = row.amount || 0;
        const planRestAmount = Math.max(0, planAmount - usedAmount - available);

        qty[row.resourceTypeId] = planRestAmount;
      });
      setRequestItems(itemsList);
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
      const itemsPayload = requestItems
        .map((item) => {
          const key = Number(item.id ?? item.resourceTypeId ?? 0);
          const amountVal = Number(requestQty[key] ?? 0);
          const resourceTypeId = Number(item.resourceTypeId ?? item.id ?? 0);
          return amountVal > 0 && resourceTypeId
            ? { resourceTypeId, amount: amountVal }
            : null;
        })
        .filter(Boolean) as Array<{ resourceTypeId: number; amount: number }>;

      if (itemsPayload.length === 0) {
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
          items: itemsPayload,
        },
        path: "/resource-board/requests",
      });
      toast.success("Муваффақиятли", "Заявка юборилди");
      setRequestOpen(false);
      setRequestItems([]);
      setRequestQty({});
      setRequestNote("");
      setRequestDate(new Date().toISOString().split("T")[0]);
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
  ]);

  const handleRequestDialogClose = useCallback((openVal: boolean) => {
    setRequestOpen(openVal);
    if (!openVal) {
      setRequestItems([]);
      setRequestQty({});
      setRequestNote("");
      setRequestDate(new Date().toISOString().split("T")[0]);
      setRequestError(null);
    }
  }, []);

  const filteredAddResources = useMemo(() => {
    if (!addResourceSearch.trim()) return addResourceList;
    const q = addResourceSearch.trim().toLowerCase();
    return addResourceList.filter(
      (i) =>
        (i.materialType && i.materialType.toLowerCase().includes(q)) ||
        (i.code && i.code.toLowerCase().includes(q)),
    );
  }, [addResourceList, addResourceSearch]);

  const handleAddResourceFromTypes = useCallback(
    (
      resourceType: { id: number; name: string; code: string; unit: string },
      quantity: number,
      unitPriceVal?: number,
    ) => {
      const id = resourceType.id;
      const item = {
        materialType: resourceType.name,
        code: resourceType.code,
        amount: 0,
        price: unitPriceVal ?? 0,
        moneyType: "",
        moneyTypeId: 0,
        resourceTypeId: id,
        unit: resourceType.unit,
        unitId: 0,
        sourceName: "",
        categoryName: "",
        categoryId: 0,
        sourceId: 0,
        comment: null,
        url: "",
        createdAt: "",
        favorite: false,
        planAmount: undefined,
        usedAmount: 0,
        estimateAmount: null,
      };
      if (!selectedIds.includes(id)) {
        toggleSelect(id, item as Parameters<typeof toggleSelect>[1]);
      }
      updateQuantity(id, quantity);
      if (tab === "TECHNIQUE") {
        updateUnitPrice(id, unitPriceVal ?? 0);
      }
    },
    [tab, selectedIds, toggleSelect, updateQuantity, updateUnitPrice],
  );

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

  const handleAddResourcePopoverOpenChange = useCallback((openVal: boolean) => {
    setAddResourcePopoverOpen(openVal);
    if (!openVal) {
      setNewResourceIdsForPlan([]);
      setNewResourceForm({
        name: "",
        code: "",
        category: "",
        unit: "",
        type: "WORK",
      });
    }
  }, []);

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
          type: data.type || "WORK",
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

  const handleSubmit = useCallback(async () => {
    if (!permissions || !permissions.isUpdate) return;
    if (
      !work ||
      !work.id ||
      !buildingId ||
      !buildingSectionId ||
      !categoryName ||
      !unit ||
      !amount ||
      !unitPrice ||
      !moneyTypeId ||
      !bossId ||
      !startDate ||
      !endDate
    )
      return;

    setLoading(true);
    try {
      const selectedResources = getAllSelectedItems();
      const resources = selectedResources.map((item) => {
        const isTechnique = item.tab === "TECHNIQUE";
        const unitPriceValue = isTechnique
          ? unitPrices[item.resourceTypeId] || item.price || 0
          : null;
        return {
          resourceTypeId: item.resourceTypeId,
          unitPrice: unitPriceValue,
          amount: quantities[item.resourceTypeId] || 0,
          moneyTypeId: moneyTypeId || 1,
        };
      });

      // Status ni aniqlash:
      // - Agar FOREMAN va backenddagi workOrderDetail.status === "PENDING" bo'lsa,
      //   PUT so'roviga ham "PENDING" yuboramiz (tasdiqlash jarayonida).
      // - Aks holda board'dagi ustun bo'yicha mapping (FINISHED -> COMPLETED va h.k.).
      const status: "CREATED" | "IN_PROGRESS" | "COMPLETED" | "PENDING" =
        isForeman && workOrderDetail?.status === "PENDING"
          ? "PENDING"
          : work.status === "FINISHED"
            ? isForeman
              ? "PENDING"
              : "COMPLETED"
            : work.status === "IN_PROGRESS"
              ? "IN_PROGRESS"
              : "CREATED";

      const floorsPayload = Object.entries(floors)
        .map(([floorKey, amountValue]) => ({
          floor: Number(floorKey),
          amount: Number(amountValue) || 0,
        }))
        .filter((f) => Number.isFinite(f.floor) && f.floor > 0)
        .sort((a, b) => a.floor - b.floor);

      const requestData: UpdateWorkOrderRequest = {
        categoryName,
        workTypeName,
        workCode: workCode || workOrderDetail?.workCode || work?.workCode || "",
        unit,
        boosId: bossId,
        amount,
        unitPrice,
        moneyTypeId: moneyTypeId || 1,
        start: startDate,
        end: endDate,
        requiredWorkId: requiredWorkId || work.requiredWorkId || work.id,
        status,
        comment: comment || null,
        resources,
        tag: tag || undefined,
        floors: floorsPayload,
      };

      await updateWorkOrder(work.id, requestData);
      toast.success("Муваффақиятли", "Иш янгиланди");
      onSuccessRef.current?.();
      onOpenChangeRef.current(false);
    } catch (error: any) {
      console.error("Error updating work order:", error);
      toast.error(
        "Хатолик",
        error?.response?.data?.message || "Янгилашда хатолик",
      );
    } finally {
      setLoading(false);
    }
  }, [
    permissions,
    work,
    buildingId,
    buildingSectionId,
    categoryName,
    unit,
    amount,
    unitPrice,
    moneyTypeId,
    bossId,
    startDate,
    endDate,
    workCode,
    workOrderDetail,
    requiredWorkId,
    comment,
    floors,
    getAllSelectedItems,
    unitPrices,
    quantities,
    isForeman,
    toast,
  ]);

  const handleOpenReturnModal = useCallback(
    (item: WorkOrderResourceHistoryItem) => {
      setSelectedReturnItem(item);
      setReturnAmount(0);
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
      if (work?.id) {
        const data = await getWorkOrderResources(work.id);
        setHistoryItems(data || []);
      }
      if (refetchResources) await refetchResources();
    } catch (error: any) {
      console.error("Error returning resource:", error);
      toast.error(
        "Хатолик",
        error?.response?.data?.message || "Қайтаришда хатолик",
      );
    } finally {
      setReturning(false);
    }
  }, [selectedReturnItem, returnAmount, work?.id, toast, refetchResources]);

  useEffect(() => {
    const shouldFetch =
      work?.id &&
      (historyOpen || (resourcesOpen && (isWarehouseman || isAdmin)));
    if (!shouldFetch) return;
    const fetchHistory = async () => {
      try {
        setHistoryLoading(true);
        setHistoryError(null);
        const data = await getWorkOrderResources(work!.id);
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
  }, [historyOpen, resourcesOpen, isWarehouseman, isAdmin, work?.id]);

  useEffect(() => {
    if (prePaymentsOpen && work?.id) {
      const fetchPrePayments = async () => {
        try {
          setPrePaymentsLoading(true);
          setPrePaymentsError(null);
          const response = await getWorkOrderPrePayments(work.id);
          const payments = response.data || [];
          setPrePayments(payments);
          const sum = payments.reduce(
            (acc: number, item: PrePaymentItem) => acc + (item.amount || 0),
            0,
          );
          setPrePaymentsSum(sum);
          const totalPrice =
            (workOrderDetail?.amount || 0) * (workOrderDetail?.unitPrice || 0);
          const paidAmount = workOrderDetail?.prePaymentAmount || 0;
          setPrePaymentsRest(totalPrice - paidAmount);
        } catch (error: any) {
          setPrePayments([]);
          setPrePaymentsError(
            error?.response?.data?.message ||
              error?.message ||
              "Аванслар юклашда хатолик",
          );
        } finally {
          setPrePaymentsLoading(false);
        }
      };
      fetchPrePayments();
    }
  }, [prePaymentsOpen, work?.id, workOrderDetail]);

  // Handle clearing when work changes
  useEffect(() => {
    if (!work?.id) {
      setPrePayments([]);
      setPrePaymentsError(null);
      setPrePaymentsSum(0);
      setPrePaymentsRest(0);
    }
  }, [work?.id]);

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
        setFilesOpen(true); // Файллар dropdown ochiq qoladi, yangi fayl ko‘rinadi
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
      await handleImageUpload(selectedFiles[0]);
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

  const handleFileDownload = useCallback(
    async (url: string, name: string) => {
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

  const handleSpendResources = useCallback(async () => {
    if (
      !work ||
      !work.id ||
      !buildingId ||
      !buildingSectionId ||
      !categoryName ||
      !unit ||
      !amount ||
      !unitPrice ||
      !moneyTypeId ||
      !bossId ||
      !startDate ||
      !endDate
    )
      return;

    const selectedResources = getAllSelectedItems();
    if (selectedResources.length === 0) {
      toast.error("Хатолик", "Ресурслар танланмаган");
      return;
    }

    setLoading(true);
    try {
      const payload = selectedResources
        .map((item) => {
          const isTechnique = item.tab === "TECHNIQUE";
          const unitPriceValue = isTechnique
            ? unitPrices[item.resourceTypeId] || item.price || 0
            : 0;
          return {
            resourceTypeId: item.resourceTypeId,
            unitPrice: typeof unitPriceValue === "number" ? unitPriceValue : 0,
            amount: quantities[item.resourceTypeId] || 0,
            moneyTypeId: moneyTypeId || 1,
            workOrderId: work.id,
          };
        })
        .filter((p) => p.amount > 0);

      if (payload.length === 0) {
        toast.error(
          "Хатолик",
          "Сарфлаш учун камида битта ресурсга миқдор киритинг",
        );
        setLoading(false);
        return;
      }

      await consumeResourcesToWorkOrder(payload);
      toast.success("Муваффақиятли", "Ресурслар сарфланди");

      selectedResources.forEach((item) => {
        updateQuantity(item.resourceTypeId, 0);
        removeItemFromSummary(item.resourceTypeId);
      });

      if (refetchResources) await refetchResources();
    } catch (error: any) {
      console.error("Error spending resources:", error);
      toast.error(
        "Хатолик",
        error?.response?.data?.message || "Ресурсларни сарфлашда хатолик",
      );
    } finally {
      setLoading(false);
    }
  }, [
    work,
    buildingId,
    buildingSectionId,
    categoryName,
    unit,
    amount,
    unitPrice,
    moneyTypeId,
    bossId,
    startDate,
    endDate,
    getAllSelectedItems,
    unitPrices,
    quantities,
    updateQuantity,
    removeItemFromSummary,
    refetchResources,
    toast,
  ]);

  const handleStatusChange = useCallback(
    async (newStatus: "IN_PROGRESS" | "COMPLETED" | "ARCHIVED") => {
      if (!work?.id || statusChanging) return;
      setStatusChanging(true);
      try {
        const apiStatus =
          newStatus === "COMPLETED" && isForeman ? "PENDING" : newStatus;
        await updateWorkStatus(work.id, apiStatus);
        const mappedStatus =
          newStatus === "COMPLETED"
            ? "FINISHED"
            : newStatus === "ARCHIVED"
              ? "ARCHIVED"
              : "IN_PROGRESS";
        setCurrentStatus(mappedStatus);
        toast.success("Муваффақиятли", "Статус ўзгартирилди");
        onSuccessRef.current?.();
      } catch (error: any) {
        toast.error(
          "Хатолик",
          error?.response?.data?.message || "Статусни ўзгартиришда хатолик",
        );
      } finally {
        setStatusChanging(false);
      }
    },
    [work?.id, statusChanging, isForeman, toast],
  );

  const handleCreateBrigadir = useCallback(async () => {
    if (!newBrigadirData.fullName?.trim()) {
      toast.error("Хатолик", "Ф.И.Ш мажбурий");
      return;
    }
    if (!newBrigadirData.phoneNumber?.trim()) {
      toast.error("Хатолик", "Телефон рақам мажбурий");
      return;
    }
    if (!/^\+998\d{9}$/.test(newBrigadirData.phoneNumber)) {
      toast.error("Хатолик", "Телефон рақам формати: +998XXXXXXXXX");
      return;
    }
    if (!newBrigadirData.jobTitle?.trim()) {
      toast.error("Хатолик", "Касби мажбурий");
      return;
    }

    setCreatingBrigadir(true);
    try {
      const createdChief = await chiefCreate({
        ...newBrigadirData,
        roles: chiefRole ? [chiefRole] : [],
      });
      toast.success("Муваффақиятли", "Биргадир қўшилди");
      // Yangi биргадирни tanlangan qilish
      setBossId(createdChief.id);
      // Create formni yopamiz, popover ochiq qoladi
      setShowCreateBrigadir(false);
      setBrigadirSearch("");
      setIsDetailsDirty(true);
      setNewBrigadirData({
        fullName: "",
        phoneNumber: "",
        password: "default123@",
        buildingIds: buildingId ? [buildingId] : [],
        salary: null,
        moneyTypeId: 1,
        jobTitle: "",
        roles: [],
        comment: null,
      });
      await refetchBrigadirs();
    } catch (error: any) {
      toast.error(
        "Хатолик",
        error?.response?.data?.message || "Биргадор қўшишда хатолик",
      );
    } finally {
      setCreatingBrigadir(false);
    }
  }, [newBrigadirData, chiefRole, buildingId, toast, refetchBrigadirs]);

  const refetchPrePayments = useCallback(async () => {
    if (!work?.id) return;
    setPrePaymentsLoading(true);
    setPrePaymentsError(null);
    try {
      const response = await getWorkOrderPrePayments(work.id);
      const payments = response.data || [];
      setPrePayments(payments);
      const sum = payments.reduce(
        (acc: number, item: PrePaymentItem) => acc + (item.amount || 0),
        0,
      );
      setPrePaymentsSum(sum);
      const totalPrice =
        (workOrderDetail?.amount || 0) * (workOrderDetail?.unitPrice || 0);
      const paidAmount = workOrderDetail?.prePaymentAmount || 0;
      setPrePaymentsRest(totalPrice - paidAmount);
    } catch (error: any) {
      setPrePaymentsError(
        error?.response?.data?.message ||
          error?.message ||
          "Аванслар юклашда хатолик",
      );
    } finally {
      setPrePaymentsLoading(false);
    }
  }, [work?.id, workOrderDetail]);

  const refetchHistory = useCallback(async () => {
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
  }, [work?.id]);

  return {
    canShowAddResource,
    canRequestResource,
    isAdmin,
    buildingId,
    setBuildingId,
    buildingSectionId,
    setBuildingSectionId,
    imageUploading,
    categoryName,
    workTypeName,
    workCode,
    unit,
    amount,
    setAmount,
    unitPrice,
    setUnitPrice,
    moneyTypeId,
    bossId,
    setBossId,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    comment,
    setComment,
    tag,
    setTag,
    tagSearch,
    setTagSearch,
    tagOptions,
    floors,
    setFloors,
    floorCount,
    loading,
    fetching,
    workOrderDetail,
    requiredWorkId,
    currentStatus,
    statusChanging,
    imageModalOpen,
    setImageModalOpen,
    imagePreviewUrl,
    setImagePreviewUrl,
    buildings,
    buildingSection,
    detailsOpen,
    setDetailsOpen,
    resourcesOpen,
    setResourcesOpen,
    historyOpen,
    setHistoryOpen,
    prePaymentsOpen,
    setPrePaymentsOpen,
    filesOpen,
    setFilesOpen,
    brigadirOpen,
    setBrigadirOpen,
    brigadirSearch,
    setBrigadirSearch,
    addResourcePopoverOpen,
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
    handleAddResourceFromTypes,
    refetchResources,
    resourcesLoading,
    resourcesError,
    items,
    total,
    selectedIds,
    toggleSelect,
    quantities,
    updateQuantity,
    allSelected,
    toggleSelectAll,
    ensureItemInSummary,
    removeItemFromSummary,
    unitPrices,
    updateUnitPrice,
    summaryItems,
    quantityExceededId,
    clearQuantityExceeded,
    showCreateBrigadir,
    setShowCreateBrigadir,
    newBrigadirData,
    setNewBrigadirData,
    creatingBrigadir,
    filteredBrigadirs,
    brigadirsHasMore,
    brigadirsLoadingMore,
    loadMoreBrigadirs,
    selectedBrigadir,
    isDetailsDirty,
    setIsDetailsDirty,
    files,
    images,
    reportOpen,
    setReportOpen,
    reportLoading,
    reportData,
    reportWorkOrderId,
    bossName,
    historyTab,
    setHistoryTab,
    historyItems,
    historyLoading,
    historyError,
    prePayments,
    prePaymentsLoading,
    prePaymentsError,
    prePaymentsSum,
    prePaymentsRest,
    returnModalOpen,
    setReturnModalOpen,
    selectedReturnItem,
    setSelectedReturnItem,
    returnAmount,
    setReturnAmount,
    returning,
    requestOpen,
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
    buildingOptionsForRequest,
    handleViewReport,
    handleAddResourcePopoverOpenChange,
    handleAddResourcesFromPopover,
    handleAddNewResource,
    handleSubmit,
    handleOpenReturnModal,
    handleReturnResource,
    handleFileSelect,
    handleImageUpload,
    handleRemoveFile,
    handleFileDownload,
    handleSpendResources,
    handleStatusChange,
    handleCreateBrigadir,
    handleRequestResourcesClick,
    handleRequestSubmit,
    handleRequestDialogClose,
    refetchPrePayments,
    refetchHistory,
    tab,
    setTab,
  };
}
