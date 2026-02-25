import { useState, useEffect, useMemo, useCallback, memo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { useBrigadirs } from "../../../work-plan/hooks/useWorkPlan";
import { chiefCreate } from "@/features/chiefs/api/chiefApi";
import { useRoles } from "@/features/chiefs/hooks/useChiefs";
import type { ChiefCreateRequest } from "@/features/chiefs/types";
import { useEstimateResources } from "../../hooks/useEstimateResources";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import {
  getWorkOrder,
  updateWorkOrder,
  getWorkOrderResources,
  getWorkOrderPrePayments,
  updateWorkStatus,
  payWorkOrder,
  returnResources,
  consumeResourcesToWorkOrder,
  getResourceSelections,
  type UpdateWorkOrderRequest,
  type WorkOrderDetail,
  type WorkOrderResourceHistoryItem,
  type PrePaymentItem,
  type Files,
  type PayWorkOrderRequest,
  type ReturnResourceRequest,
  type ResourceSelectionItem,
  getResourcesByTypeIds,
  putPlanResources,
  postResourceType,
  type CreateResourceTypeRequest,
} from "../../api/boardApi";
import type { BoardWorkItem } from "../../types";
import { useAppToast } from "@/components/common/Toast";
import { MoneyRequestDialog } from "../../../works/components/MoneyRequestDialog";
import { api } from "@/shared/lib/axios";
import { ImagePreviewDialog } from "@/features/resources/components/ImagePreviewDialog";
import { WorkReportDialog } from "../../../works/components/WorkReportDialog";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import { ReturnResourceDialog } from "./ReturnResourceDialog";
import { EditWorkOrderModalHeader } from "./EditWorkOrderModalHeader";
import { ResourcesSection } from "../ResourcesSection";
import { PrePaymentsSection } from "../PrePaymentsSection";
import { HistorySection } from "../HistorySection";
import { FilesSection } from "../FilesSection";
import { DetailsSidebar } from "../DetailsSidebar";
import { ResourceRequestDialog } from "@/features/resources/components/ResourceRequestDialog";
import { usePermissions } from "@/shared/common/usePermissions";

interface EditWorkOrderModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: BoardWorkItem | null;
  onSuccess?: () => void;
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
}

/**
 * Иш буюрмасини таҳрирлаш модали: деталлар, ресурслар, аванслар, тарих, файллар, биргадир.
 * Utils: ../utils/editWorkOrderModalUtils. Қайтариш диалоги: ReturnResourceDialog.
 */
export const EditWorkOrderModal = memo(function EditWorkOrderModal({
  open,
  onOpenChange,
  work,
  onSuccess,
  permissions,
  isForeman = false,
  isWarehouseman = false,
}: EditWorkOrderModalProps) {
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
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(false);
  const [workOrderDetail, setWorkOrderDetail] =
    useState<WorkOrderDetail | null>(null);
  const [requiredWorkId, setRequiredWorkId] = useState<number | null>(null);
  const [currentStatus, setCurrentStatus] = useState<
    "IN_PROGRESS" | "FINISHED" | "ARCHIVED" | null
  >(null);
  const [statusChanging, setStatusChanging] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const toast = useAppToast();

  const { buildings } = useUserBuildings();
  const { buildingSection } = useBuildingSection(buildingId);

  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [prePaymentsOpen, setPrePaymentsOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);
  const [brigadirOpen, setBrigadirOpen] = useState(false);
  const [brigadirSearch, setBrigadirSearch] = useState("");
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

  const [moneyRequestOpen, setMoneyRequestOpen] = useState(false);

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

  const { brigadirs, refetch: refetchBrigadirs } = useBrigadirs(
    requiredWorkId || undefined,
  );
  const { chiefRole } = useRoles();

  const selectedBrigadir = brigadirs.find((chief: any) => chief.id === bossId);

  const filteredBrigadirs = useMemo(() => {
    if (!brigadirSearch.trim()) return brigadirs;
    const searchLower = brigadirSearch.toLowerCase();
    return brigadirs.filter((chief: any) => {
      const name = (chief.fullName || chief.name || "").toLowerCase();
      const jobTitle = (chief.jobTitle || "").toLowerCase();
      const phone = (chief.phoneNumber || "").toLowerCase();
      return (
        name.includes(searchLower) ||
        jobTitle.includes(searchLower) ||
        phone.includes(searchLower)
      );
    });
  }, [brigadirs, brigadirSearch]);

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
    ensureItemInSummary,
    removeItemFromSummary,
    getAllSelectedItems,
    refetch: refetchResources,
  } = useEstimateResources({
    open: open && !!work && resourcesOpen,
    // CREATED bo'lmagan ishlar uchun getSelectionsResources API ishlatiladi (workOrderId orqali)
    // CREATED uchun eski estimate-resources endpoint (requiredWorkId orqali)
    workOrderId: work?.status !== "CREATED" ? work?.id : undefined,
    requiredWorkId:
      work?.status === "CREATED"
        ? (requiredWorkId ?? work?.requiredWorkId ?? work?.id)
        : undefined,
    workAmount: amount || 0,
    restrictQuantityToWarehouse: isWarehouseman,
  });

  useEffect(() => {
    if (work && open && work.id) {
      const fetchWorkOrder = async () => {
        setFiles([]);
        setFetching(true);
        try {
          const detail = await getWorkOrder(work.id);
          setWorkOrderDetail(detail);
          setFiles(detail.files);

          handleViewReport(detail.id, detail.bossId, detail.bossName);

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
          setRequiredWorkId(
            detail.requiredWorkId || work.requiredWorkId || work.id || null,
          );
          setFiles(detail.files);

          if (
            work.status === "IN_PROGRESS" ||
            work.status === "FINISHED" ||
            (work.status as any) === "ARCHIVED"
          ) {
            setCurrentStatus(
              work.status as "IN_PROGRESS" | "FINISHED" | "ARCHIVED",
            );
          }
        } catch (error: any) {
          console.error("Error fetching work order:", error);
          toast.error(
            "Xatolik",
            error?.response?.data?.message || "Ma'lumot yuklashda xatolik",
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
      setFiles([]);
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

  const handleViewReport = useCallback(
    async (id: number, boosId: number, bossName: string) => {
      try {
        setReportLoading(true);
        setReportWorkOrderId(id);
        setReportBossName(bossName);
        const res = await api.get(`/reports/works/chiefs/${boosId}`, {
          params: { workOrderId: id },
        });
        if (res.status < 400 && res.data?.data) {
          setReportData(res.data.data);
        } else {
          toast.error("Xatolik", "Hisobot yuklashda xatolik");
        }
      } catch (e) {
        setReportData(null);
        toast.error("Xatolik", "Hisobot yuklashda xatolik");
      } finally {
        setReportLoading(false);
      }
    },
    [toast],
  );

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
      const res = await getResourcesByTypeIds(selectedIds);
      const list = res.data ?? [];
      const items = list.map((row) => ({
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
      list.forEach((row) => {
        qty[row.resourceTypeId] =
          quantities[row.resourceTypeId] ?? row.planRestAmount ?? 0;
      });
      setRequestItems(items);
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
      const items = requestItems
        .map((item) => {
          const key = Number(item.id ?? item.resourceTypeId ?? 0);
          const amount = Number(requestQty[key] ?? 0);
          const resourceTypeId = Number(item.resourceTypeId ?? item.id ?? 0);
          return amount > 0 && resourceTypeId
            ? { resourceTypeId, amount }
            : null;
        })
        .filter(Boolean) as Array<{ resourceTypeId: number; amount: number }>;

      if (items.length === 0) {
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
          items,
        },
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

  const handleRequestDialogClose = useCallback((open: boolean) => {
    setRequestOpen(open);
    if (!open) {
      setRequestItems([]);
      setRequestQty({});
      setRequestNote("");
      setRequestDate(new Date().toISOString().split("T")[0]);
      setRequestError(null);
    }
  }, []);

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
      unitPrice?: number,
    ) => {
      const id = resourceType.id;
      const item = {
        materialType: resourceType.name,
        code: resourceType.code,
        amount: 0,
        price: unitPrice ?? 0,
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
        updateUnitPrice(id, unitPrice ?? 0);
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

  const handleAddResourcePopoverOpenChange = useCallback((open: boolean) => {
    setAddResourcePopoverOpen(open);
    if (!open) {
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
          type: data.type || "WORK",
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

  const handleSubmit = async () => {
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

      const status =
        work.status === "FINISHED"
          ? "COMPLETED"
          : work.status === "IN_PROGRESS"
            ? "IN_PROGRESS"
            : "CREATED";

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
        status: status as "CREATED" | "IN_PROGRESS" | "COMPLETED",
        comment: comment || null,
        resources,
      };

      await updateWorkOrder(work.id, requestData);
      toast.success("Muvaffaqiyatli", "Иш янгиланди");
      onSuccess?.();
      onOpenChange(false);
    } catch (error: any) {
      console.error("Error updating work order:", error);
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "Янгилашда хатолик",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleOpenReturnModal = (item: WorkOrderResourceHistoryItem) => {
    setSelectedReturnItem(item);
    setReturnAmount(0);
    setReturnModalOpen(true);
  };

  const handleReturnResource = async () => {
    if (!selectedReturnItem || returnAmount <= 0) {
      toast.error("Xatolik", "Миқдор киритилмади");
      return;
    }
    if (returnAmount > selectedReturnItem.amount) {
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
      console.error("Error returning resource:", error);
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "Қайтаришда хатолик",
      );
    } finally {
      setReturning(false);
    }
  };

  useEffect(() => {
    const shouldFetch =
      work?.id && (historyOpen || (resourcesOpen && isWarehouseman));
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
  }, [historyOpen, resourcesOpen, isWarehouseman, work?.id]);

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
    } else {
      setPrePayments([]);
      setPrePaymentsError(null);
      setPrePaymentsSum(0);
      setPrePaymentsRest(0);
    }
  }, [prePaymentsOpen, work?.id, workOrderDetail]);

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFiles = Array.from(e.target.files || []);
    await handleImageUpload(selectedFiles[0]);
  };

  const handleImageUpload = async (imageFile: File): Promise<Files | null> => {
    if (!imageFile) {
      toast.error("Xatolik", "Rasm tanlang");
      return null;
    }
    if (imageFile.size > 1024 * 1024) {
      toast.error("Xatolik", "Rasm hajmi 1MB dan katta bo'lmasligi kerak");
      return null;
    }

    setImageUploading(true);
    const formData = new FormData();
    formData.append("image", imageFile);

    try {
      const res = await api.post<{
        data: Files;
        message: string | null;
        statusCode: number;
        metadata: any;
      }>(`/files/${work?.id}/images?type=WORK_ORDER`, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      if (res.status < 400) {
        toast.success("Muvaffaqiyatli", "Rasm yuklandi");
        setFiles((prev) => [...prev, res.data.data]);
      } else {
        toast.error("Xatolik", "Rasm yuklashda xatolik");
      }
      return res.data.data;
    } catch (error: any) {
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "Rasm yuklashda xatolik",
      );
      return null;
    } finally {
      setImageUploading(false);
    }
  };

  const handleRemoveFile = async (path: string) => {
    try {
      const result = await api.delete(`/files`, { params: { path } });
      if (result.status < 400) {
        toast.success("Муваффақиятли", "Расм ўчирилди");
        setFiles((prev) => prev.filter((f) => f.filePath !== path));
      } else {
        toast.error("Хатолик", "Расм ўчиришда хатолик");
      }
      return true;
    } catch (error: any) {
      toast.error(
        "Хатолик",
        error?.response?.data?.message || "Расм ўчиришда хатолик",
      );
      return false;
    }
  };

  const workItemForMoneyRequest = useMemo(() => {
    if (!work || !workOrderDetail) return null;
    return {
      id: work.id,
      workType: workOrderDetail.workType,
      workTypeId: 0,
      workCode: workCode || workOrderDetail.workCode || "",
      categoryName: workOrderDetail.workCategory,
      bossName: workOrderDetail.bossName,
      boosId: workOrderDetail.bossId,
      unit: workOrderDetail.unit,
      unitId: 0,
      amount: workOrderDetail.amount,
      moneyType: moneyTypeId === 1 ? "UZS" : "USD",
      moneyTypeId: moneyTypeId || 1,
      unitPrice: workOrderDetail.unitPrice,
      requisitionStatus: "IN_PROGRESS" as const,
      status: "IN_PROGRESS" as const,
      buildingName: workOrderDetail.buildingName,
      buildingId: 0,
      buildingSectionName: workOrderDetail.buildingSection,
      buildingSectionId: 0,
      requisitionId: 0,
      requiredWorkId: workOrderDetail.requiredWorkId || work.id,
      start: workOrderDetail.start,
      end: workOrderDetail.end,
      comment: null,
      finance: {
        moneyType: moneyTypeId === 1 ? "UZS" : "USD",
        moneyTypeId: moneyTypeId || 1,
        total: (workOrderDetail.amount || 0) * (workOrderDetail.unitPrice || 0),
        made: workOrderDetail.prePaymentAmount || 0,
        rest: workOrderDetail.remainAmount || 0,
      },
    };
  }, [work, workOrderDetail, workCode, moneyTypeId]);

  const handleMoneyRequestSubmit = async (amount: number, comment: string) => {
    if (!permissions || !permissions.isRequestMoney) {
      toast.error("Xatolik", "Пул бериш учун рухсат йўқ");
      return;
    }
    if (!work?.id) {
      toast.error("Xatolik", "Иш ID топилмади");
      return;
    }

    try {
      const payRequest: PayWorkOrderRequest = {
        id: work.id,
        amount,
        comment: comment || "",
      };
      await payWorkOrder(payRequest);

      if (work?.id) {
        const updatedDetail = await getWorkOrder(work.id);
        setWorkOrderDetail(updatedDetail);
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
            (updatedDetail.amount || 0) * (updatedDetail.unitPrice || 0);
          const paidAmount = updatedDetail.prePaymentAmount || 0;
          setPrePaymentsRest(totalPrice - paidAmount);
        } catch (error) {
          console.error("Error refreshing pre-payments:", error);
        }
      }
      if (onSuccess) onSuccess();
    } catch (error: any) {
      console.error("Error paying work order:", error);
      throw error;
    }
  };

  const handleSpendResources = async () => {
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
      toast.error("Xatolik", "Ресурслар танланмаган");
      return;
    }

    setLoading(true);
    try {
      const payload = selectedResources.map((item) => {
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
      });

      await consumeResourcesToWorkOrder(payload);
      toast.success("Muvaffaqiyatli", "Ресурслар сарфланди");

      // Miqdorni nolga tushirish va summarydan olib tashlash; checkbox faqat qo'lda bosilganda o'zgaradi
      selectedResources.forEach((item) => {
        updateQuantity(item.resourceTypeId, 0);
        removeItemFromSummary(item.resourceTypeId);
      });

      if (refetchResources) await refetchResources();

      if (onSuccess) onSuccess();
    } catch (error: any) {
      console.error("Error spending resources:", error);
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "Ресурсларни сарфлашда хатолик",
      );
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (
    newStatus: "IN_PROGRESS" | "COMPLETED" | "ARCHIVED",
  ) => {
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
      toast.success("Muvaffaqiyatli", "Статус ўзгартирилди");
      if (onSuccess) onSuccess();
    } catch (error: any) {
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "Статусни ўзгартиришда хатолик",
      );
    } finally {
      setStatusChanging(false);
    }
  };

  const handleCreateBrigadir = useCallback(async () => {
    if (!newBrigadirData.fullName?.trim()) {
      toast.error("Xatolik", "F.I.SH majburiy");
      return;
    }
    if (!newBrigadirData.phoneNumber?.trim()) {
      toast.error("Xatolik", "Telefon raqam majburiy");
      return;
    }
    if (!/^\+998\d{9}$/.test(newBrigadirData.phoneNumber)) {
      toast.error("Xatolik", "Telefon raqam formati: +998XXXXXXXXX");
      return;
    }
    if (!newBrigadirData.jobTitle?.trim()) {
      toast.error("Xatolik", "Kasbi majburiy");
      return;
    }
    if (!chiefRole) {
      toast.error("Xatolik", "Chief roli topilmadi");
      return;
    }

    setCreatingBrigadir(true);
    try {
      const createdChief = await chiefCreate({
        ...newBrigadirData,
        roles: [chiefRole],
      });
      toast.success("Muvaffaqiyatli", "Birgador qo'shildi");
      setBossId(createdChief.id);
      setBrigadirOpen(false);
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
        "Xatolik",
        error?.response?.data?.message || "Birgador qo'shishda xatolik",
      );
    } finally {
      setCreatingBrigadir(false);
    }
  }, [newBrigadirData, chiefRole, buildingId, toast, refetchBrigadirs]);

  if (!work) return null;

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined} className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-xl">
              <EditWorkOrderModalHeader
                workCode={workCode}
                workTypeName={workTypeName}
                unit={unit}
                work={work}
                workOrderDetail={workOrderDetail}
                currentStatus={currentStatus}
                statusChanging={statusChanging}
                isForeman={isForeman}
                permissions={permissions}
                onStatusChange={handleStatusChange}
                onMoneyRequestOpen={() => setMoneyRequestOpen(true)}
              />
            </DialogTitle>
          </DialogHeader>

          {work && (
            <>
              <div className="flex-1 overflow-y-auto flex gap-4 pr-5">
                {/* Main Content */}
                <div className="flex-1 space-y-4">
                  <ResourcesSection
                    open={resourcesOpen}
                    onOpenChange={setResourcesOpen}
                    onRefetch={refetchResources}
                    tab={tab}
                    onTabChange={setTab}
                    canShowAddResource={canShowAddResource}
                    addResourcePopoverOpen={addResourcePopoverOpen}
                    onAddResourcePopoverOpenChange={
                      handleAddResourcePopoverOpenChange
                    }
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
                    onAddResourceFromTypes={handleAddResourceFromTypes}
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
                    isForeman={isForeman}
                    isWarehouseman={isWarehouseman}
                    canRequestResource={canRequestResource}
                    summaryItems={summaryItems}
                    onSpendResources={handleSpendResources}
                    onRequestResourcesClick={
                      isWarehouseman && canRequestResource
                        ? handleRequestResourcesClick
                        : undefined
                    }
                    submitLoading={loading}
                    quantityExceededId={quantityExceededId ?? undefined}
                    onClearQuantityExceeded={clearQuantityExceeded}
                    historyItems={isWarehouseman ? historyItems : undefined}
                    onOpenReturnModal={
                      isWarehouseman ? handleOpenReturnModal : undefined
                    }
                  />

                  {/* Pre-payments — WAREHOUSEMAN uchun yashiriladi */}
                  {!isWarehouseman && (
                    <PrePaymentsSection
                      open={prePaymentsOpen}
                      onOpenChange={setPrePaymentsOpen}
                      loading={prePaymentsLoading}
                      error={prePaymentsError}
                      payments={prePayments}
                      sum={prePaymentsSum}
                      rest={prePaymentsRest}
                      onRefetch={async () => {
                        if (!work?.id) return;
                        setPrePaymentsLoading(true);
                        setPrePaymentsError(null);
                        try {
                          const response = await getWorkOrderPrePayments(
                            work.id,
                          );
                          const payments = response.data || [];
                          setPrePayments(payments);
                          const sum = payments.reduce(
                            (acc: number, item: PrePaymentItem) =>
                              acc + (item.amount || 0),
                            0,
                          );
                          setPrePaymentsSum(sum);
                          const totalPrice =
                            (workOrderDetail?.amount || 0) *
                            (workOrderDetail?.unitPrice || 0);
                          const paidAmount =
                            workOrderDetail?.prePaymentAmount || 0;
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
                      }}
                    />
                  )}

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
                    isWarehouseman={isWarehouseman}
                    isForeman={isForeman}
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
                    reportData={reportData}
                    onReportClick={() => setReportOpen(true)}
                  />
                </div>

                {/* Details Sidebar */}
                <DetailsSidebar
                  fetching={fetching}
                  buildingId={buildingId}
                  buildingSectionId={buildingSectionId}
                  onBuildingIdChange={(id) => {
                    setBuildingId(id);
                    setBuildingSectionId(null);
                  }}
                  onBuildingSectionIdChange={setBuildingSectionId}
                  buildings={buildings}
                  buildingSection={buildingSection}
                  categoryName={categoryName}
                  unit={unit}
                  amount={amount}
                  unitPrice={unitPrice}
                  workOrderDetail={workOrderDetail}
                  work={work}
                  brigadirOpen={brigadirOpen}
                  onBrigadirOpenChange={setBrigadirOpen}
                  brigadirSearch={brigadirSearch}
                  onBrigadirSearchChange={setBrigadirSearch}
                  filteredBrigadirs={filteredBrigadirs}
                  bossId={bossId}
                  onBossIdChange={setBossId}
                  selectedBrigadir={selectedBrigadir ?? null}
                  onDetailsDirty={() => setIsDetailsDirty(true)}
                  showCreateBrigadir={showCreateBrigadir}
                  onShowCreateBrigadirChange={setShowCreateBrigadir}
                  newBrigadirData={newBrigadirData}
                  onNewBrigadirDataChange={setNewBrigadirData}
                  creatingBrigadir={creatingBrigadir}
                  onCreateBrigadir={handleCreateBrigadir}
                  startDate={startDate}
                  endDate={endDate}
                  comment={comment}
                  onStartDateChange={setStartDate}
                  onEndDateChange={setEndDate}
                  onCommentChange={setComment}
                />
              </div>

              {/* Footer */}
              <div className="flex justify-end items-center pt-4 border-t">
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    onClick={() => onOpenChange(false)}
                    disabled={loading}
                  >
                    Ёпиш
                  </Button>
                  <Button
                    onClick={handleSubmit}
                    disabled={
                      loading ||
                      !permissions ||
                      !permissions.isUpdate ||
                      !isDetailsDirty ||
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
                    }
                    className="bg-[#635bff] text-white"
                  >
                    {loading ? "Сакланилмоқда..." : "Саклаш"}
                  </Button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      <MoneyRequestDialog
        open={moneyRequestOpen}
        onOpenChange={setMoneyRequestOpen}
        work={workItemForMoneyRequest}
        onSubmit={handleMoneyRequestSubmit}
      />
      <ImagePreviewDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        imageUrl={imagePreviewUrl}
        alt="Material"
      />
      <WorkReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        workOrderId={reportWorkOrderId}
        reportData={reportData}
        reportLoading={reportLoading}
        bossName={bossName}
      />

      <ReturnResourceDialog
        open={returnModalOpen}
        onOpenChange={(open) => {
          setReturnModalOpen(open);
          if (!open) {
            setSelectedReturnItem(null);
            setReturnAmount(0);
          }
        }}
        selectedItem={selectedReturnItem}
        returnAmount={returnAmount}
        onReturnAmountChange={setReturnAmount}
        onConfirm={handleReturnResource}
        returning={returning}
      />

      {isWarehouseman && canRequestResource && (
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
    </>
  );
});
