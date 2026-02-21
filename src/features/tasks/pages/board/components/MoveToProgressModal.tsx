import { useState, useEffect, useMemo, useRef, useCallback } from "react";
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
  Search,
  Package,
  Wrench,
  X,
  ChevronDown,
  ChevronUp,
  Check,
  ChevronsUpDown,
  Plus,
} from "lucide-react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import { PhoneNumberInput } from "@/components/common/inputs/PhoneNumberInput";
import { useBrigadirs } from "../../work-plan/hooks/useWorkPlan";
import { useEstimateResources } from "../hooks/useEstimateResources";
import { useBuildings } from "../hooks/useBoardFilters";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import {
  createWorkOrder,
  consumeResourcesToWorkOrder,
  type CreateWorkOrderRequest,
  type ConsumeResourceItem,
} from "../api/boardApi";
import { chiefCreate } from "@/features/chiefs/api/chiefApi";
import { useRoles } from "@/features/chiefs/hooks/useChiefs";
import type { ChiefCreateRequest } from "@/features/chiefs/types";
import { useAppToast } from "@/components/common/Toast";
import { getPermissionsFromStorage } from "@/shared/common/permissionApi";
import type { BoardWorkItem, MoveToProgressRequest } from "../types";

interface MoveToProgressModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: BoardWorkItem | null;
  onConfirm: (data: MoveToProgressRequest) => Promise<void>;
  permissions?: {
    isRequestMoney: boolean;
    isCreate: boolean;
    isUpdateStatus: boolean;
    isUpdateChildStatus: boolean;
    isUpdate: boolean;
    isDelete: boolean;
  } | null;
}

export const MoveToProgressModal = ({
  open,
  onOpenChange,
  work,
  onConfirm,
  permissions,
}: MoveToProgressModalProps) => {
  // Form states
  const [buildingId, setBuildingId] = useState<number | null>(null);
  const [buildingSectionId, setBuildingSectionId] = useState<number | null>(
    null,
  );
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
  const [consumeLoading, setConsumeLoading] = useState(false);
  const [createdWorkOrderId, setCreatedWorkOrderId] = useState<number | null>(
    null,
  );
  const [effectivePermissions, setEffectivePermissions] = useState<
    MoveToProgressModalProps["permissions"]
  >(null);

  useEffect(() => {
    setEffectivePermissions(permissions ?? null);
  }, [permissions]);

  useEffect(() => {
    if (!open) return;
    if (permissions?.isCreate && permissions?.isUpdateStatus) return;
    const res = getPermissionsFromStorage();
    const list = res?.data ?? [];
    const item = list.find((p: { name?: string }) => p?.name === "workrequest");
    const perm = (item as { permission?: { isRequestMoney?: boolean; isCreate?: boolean; isUpdateStatus?: boolean; isUpdateChildStatus?: boolean; isUpdate?: boolean; isDelete?: boolean } })?.permission;
    if (perm) {
      setEffectivePermissions({
        isRequestMoney: Boolean(perm.isRequestMoney),
        isCreate: Boolean(perm.isCreate),
        isUpdateStatus: Boolean(perm.isUpdateStatus),
        isUpdateChildStatus: Boolean(perm.isUpdateChildStatus),
        isUpdate: Boolean(perm.isUpdate),
        isDelete: Boolean(perm.isDelete),
      });
    }
  }, [open, permissions?.isCreate, permissions?.isUpdateStatus]);

  const [brigadirOpen, setBrigadirOpen] = useState(false);
  const [brigadirSearch, setBrigadirSearch] = useState("");
  const [workAmount, setWorkAmount] = useState<number>(0);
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
  const toast = useAppToast();

  const hasAutoSelectedRef = useRef<boolean>(false);
  const previousEstimateAmountsRef = useRef<Record<number, number | null>>({});
  const abortControllerRef = useRef<AbortController | null>(null);

  const { data: buildings = [] } = useBuildings();
  const { buildingSection } = useBuildingSection(buildingId);

  const [resourcesOpen, setResourcesOpen] = useState(true);

  const { brigadirs, refetch: refetchBrigadirs } = useBrigadirs(
    work?.requiredWorkId,
  );
  const { chiefRole } = useRoles();

  const selectedBrigadir = brigadirs.find((chief: any) => chief.id === bossId);

  const {
    tab,
    loading: resourcesLoading,
    error: resourcesError,
    items,
    total,
    selectedIds,
    quantities,
    unitPrices,
    setTab,
    toggleSelect,
    updateQuantity,
    updateUnitPrice,
    refetch: refetchResources,
  } = useEstimateResources({
    open: open && !!work,
    requiredWorkId: work?.requiredWorkId,
    workAmount: workAmount,
  });

  useEffect(() => {
    if (work && open) {
      setCategoryName(work.categoryName || "");
      setWorkTypeName(work.workType || "");
      setWorkCode(work.workCode || "");
      setUnit(work.unit || "");
      const remainingAmount = (work.amount || 0) - (work.completedAmount || 0);
      const initialAmount = Math.max(0, remainingAmount);
      setAmount(initialAmount);
      setWorkAmount(initialAmount);

      if (work.buildingName && buildings.length > 0) {
        const building = buildings.find((b) => b.name === work.buildingName);
        if (building) {
          setBuildingId(building.id);
          setNewBrigadirData((prev) => ({
            ...prev,
            buildingIds: [building.id],
          }));
        }
      } else {
        setBuildingId(null);
      }

      setUnitPrice(work.unitPrice || 0);
      setMoneyTypeId(work.moneyTypeId || 1);
      setBuildingSectionId(null);
      setBossId(null);
      const today = new Date().toISOString().split("T")[0];
      setStartDate(today);
      setEndDate("");
      setComment("");
      setShowCreateBrigadir(false);
      setBrigadirSearch("");
      setCreatedWorkOrderId(null);
    }
  }, [work, open, buildings]);

  useEffect(() => {
    if (work?.buildingSectionName && buildingId && buildingSection.length > 0) {
      const section = buildingSection.find(
        (s) => s.name === work.buildingSectionName,
      );
      if (section) {
        setBuildingSectionId(section.id);
      }
    }
  }, [work?.buildingSectionName, buildingId, buildingSection]);

  useEffect(() => {
    if (buildingId) {
      setNewBrigadirData((prev) => ({
        ...prev,
        buildingIds: [buildingId],
      }));
    }
  }, [buildingId]);

  useEffect(() => {
    if (
      open &&
      items.length > 0 &&
      !resourcesLoading &&
      !hasAutoSelectedRef.current
    ) {
      items.forEach((item) => {
        if (item.estimateAmount && item.estimateAmount > 0) {
          const currentQty = quantities[item.resourceTypeId];
          const isSelected = selectedIds.includes(item.resourceTypeId);

          if (!isSelected || !currentQty || currentQty === 0) {
            if (!isSelected) {
              toggleSelect(item.resourceTypeId, item);
            }
            updateQuantity(item.resourceTypeId, item.estimateAmount);
          }
        }
      });
      hasAutoSelectedRef.current = true;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, open, resourcesLoading]);

  useEffect(() => {
    if (open && items.length > 0 && !resourcesLoading) {
      items.forEach((item) => {
        if (item.estimateAmount !== null && item.estimateAmount !== undefined) {
          const currentQty = quantities[item.resourceTypeId];
          const isSelected = selectedIds.includes(item.resourceTypeId);
          const previousEstimateAmount =
            previousEstimateAmountsRef.current[item.resourceTypeId];

          if (isSelected && currentQty !== undefined && currentQty !== null) {
            if (
              previousEstimateAmount !== undefined &&
              previousEstimateAmount !== null
            ) {
              const isQtyEqualToPreviousEstimate =
                Math.abs(currentQty - previousEstimateAmount) < 0.01;

              if (isQtyEqualToPreviousEstimate) {
                updateQuantity(item.resourceTypeId, item.estimateAmount);
              }
            } else {
              if (
                currentQty === 0 ||
                Math.abs(currentQty - item.estimateAmount) < 0.01
              ) {
                updateQuantity(item.resourceTypeId, item.estimateAmount);
              }
            }
          }
          previousEstimateAmountsRef.current[item.resourceTypeId] =
            item.estimateAmount;
        }
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, open, resourcesLoading]);

  useEffect(() => {
    if (!open) {
      hasAutoSelectedRef.current = false;
      previousEstimateAmountsRef.current = {};
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
        abortControllerRef.current = null;
      }
    }
  }, [open]);

  useEffect(() => {
    if (!open || !work) return;
    if (amount === workAmount) return;

    const timeoutId = setTimeout(async () => {
      if (abortControllerRef.current) {
        abortControllerRef.current.abort();
      }
      const newAbortController = new AbortController();
      abortControllerRef.current = newAbortController;

      try {
        setWorkAmount(amount);
        hasAutoSelectedRef.current = false;
        if (refetchResources) {
          await refetchResources(amount, newAbortController.signal);
        }
      } catch (error: any) {
        if (error.name !== "CanceledError" && error.name !== "AbortError") {
          console.error("Error refetching resources:", error);
        }
      } finally {
        if (abortControllerRef.current === newAbortController) {
          abortControllerRef.current = null;
        }
      }
    }, 500);

    return () => {
      clearTimeout(timeoutId);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [amount, open, work]);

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

  const formatNumberWithDecimals = (value: number) => {
    const num = Number(value || 0);
    const parts = num.toString().split(".");
    const integerPart = parts[0];
    const decimalPart = parts[1] || "";
    const formattedInteger = parseInt(integerPart, 10).toLocaleString("en-US", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 3,
    });
    return decimalPart
      ? `${formattedInteger}.${decimalPart}`
      : formattedInteger;
  };

  const getDisplayName = (name: string, max = 28) => {
    if (!name) return "-";
    return name.length > max ? name.slice(0, max) + "…" : name;
  };

  const handleSubmit = async () => {
    if (!effectivePermissions?.isCreate || !effectivePermissions?.isUpdateStatus) {
      return;
    }

    if (
      !work ||
      !buildingId ||
      !buildingSectionId ||
      !categoryName ||
      !workTypeName ||
      !workCode ||
      !unit ||
      !amount ||
      !unitPrice ||
      !moneyTypeId ||
      !bossId ||
      !startDate ||
      !endDate
    ) {
      return;
    }

    setLoading(true);
    try {
      const requestData: CreateWorkOrderRequest = {
        categoryName,
        workTypeName,
        workCode,
        unit,
        boosId: bossId,
        amount,
        unitPrice,
        moneyTypeId: moneyTypeId || 1,
        start: startDate,
        end: endDate,
        requiredWorkId: work.requiredWorkId || work.id,
        status: "IN_PROGRESS",
        comment: comment || null,
        resources: [],
      };

      const res = await createWorkOrder(requestData);
      if (res.success) {
        const orderId =
          (res as any).data?.data?.id ??
          (res as any).data?.id ??
          null;
        if (orderId != null) {
          setCreatedWorkOrderId(Number(orderId));
        }
        toast.success("Муваффақиятли");
        await onConfirm({
          requiredWorkId: work.requiredWorkId || work.id,
          bossId,
          start: startDate,
          end: endDate,
          comment: comment || null,
        });
        if (orderId == null) {
          onOpenChange(false);
        }
      } else {
        toast.error("Хатолик", res.message);
      }
    } catch (error) {
      console.error("Error creating work order:", error);
    } finally {
      setLoading(false);
    }
  };

  const summaryConsumeItems = useMemo(
    () =>
      items.filter(
        (item) =>
          selectedIds.includes(item.resourceTypeId) &&
          (quantities[item.resourceTypeId] ?? 0) > 0,
      ),
    [items, selectedIds, quantities],
  );

  const handleConsumeResources = useCallback(async () => {
    if (createdWorkOrderId == null || summaryConsumeItems.length === 0) return;

    setConsumeLoading(true);
    try {
      const payload: ConsumeResourceItem[] = summaryConsumeItems.map(
        (item) => ({
          resourceTypeId: item.resourceTypeId,
          unitPrice:
            unitPrices[item.resourceTypeId] ?? (item as any).price ?? 0,
          amount: quantities[item.resourceTypeId] ?? 0,
          moneyTypeId: moneyTypeId ?? 1,
          workOrderId: createdWorkOrderId,
        }),
      );
      await consumeResourcesToWorkOrder(payload);
      toast.success("Muvaffaqiyatli", "Ресурслар сарфланди");
      if (refetchResources) await refetchResources();
      onOpenChange(false);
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
    createdWorkOrderId,
    summaryConsumeItems,
    quantities,
    unitPrices,
    moneyTypeId,
    toast,
    refetchResources,
  ]);

  const formatDate = (dateString: string) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    return date.toISOString().split("T")[0];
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

  if (!work) return null;

  const plannedAmount = work.amount || 0;
  const completedAmount = work.completedAmount || 0;

  const currentProgressPercent = (() => {
    if (!plannedAmount || !completedAmount) return 0;
    const raw = (completedAmount / plannedAmount) * 100;
    return Math.max(0, Math.min(100, raw));
  })();

  const estimationPercent = (() => {
    if (!plannedAmount || !amount) return 0;
    const totalAmount = completedAmount + amount;
    const raw = (totalAmount / plannedAmount) * 100;
    return Math.max(0, raw);
  })();

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-xl truncate">
              {work.workType} ({work.unit})
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto flex gap-4 pr-5">
            {/* Main Content */}
            <div className="flex-1 space-y-4">
              {/* Resources Section - Table View */}
              <div className="border rounded-lg overflow-hidden">
                <button
                  onClick={() => setResourcesOpen(!resourcesOpen)}
                  className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
                >
                  <div className="flex items-center gap-2">
                    <Package size={18} className="text-gray-600" />
                    <span className="font-medium text-gray-900">Ресурслар</span>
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
                            tab === "MATERIAL"
                              ? "bg-white shadow border"
                              : "text-gray-600"
                          }`}
                          onClick={() => setTab("MATERIAL")}
                        >
                          <Package size={16} /> Материал
                        </button>
                        <button
                          className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                            tab === "INSTRUMENT"
                              ? "bg-white shadow border"
                              : "text-gray-600"
                          }`}
                          onClick={() => setTab("INSTRUMENT")}
                        >
                          <Wrench size={16} /> Инструмент
                        </button>
                        {/* Техника — hozircha kerak emas, keyinroq qayta ko'rib chiqamiz
                        <button
                          className={`flex items-center gap-2 px-4 py-2 rounded-full ${
                            tab === "TECHNIQUE"
                              ? "bg-white shadow border"
                              : "text-gray-600"
                          }`}
                          onClick={() => setTab("TECHNIQUE")}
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
                          Жами: {total}
                        </div>
                      </div>

                      <div className="max-h-[380px] overflow-auto">
                        <table className="w-full border-collapse text-sm">
                          <thead className="sticky top-0 bg-gray-100 border-b z-10">
                            <tr>
                              <th className="text-left py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                                Номи
                              </th>
                              <th className="text-left py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                                Код
                              </th>
                              <th className="text-left py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                                Бирлик
                              </th>
                              {tab !== "TECHNIQUE" && (
                                <>
                                  <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                                    Омборда
                                  </th>
                                  <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                                    Режада
                                  </th>
                                  <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                                    Ишлатилган
                                  </th>
                                  <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap">
                                    Қолган
                                  </th>
                                </>
                              )}
                              {tab === "TECHNIQUE" && (
                                <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap min-w-[90px]">
                                  Бирлик нарх
                                </th>
                              )}
                              <th className="text-right py-2 px-2 border-b font-medium text-gray-700 whitespace-nowrap min-w-[90px]">
                                Миқдор
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {resourcesLoading && (
                              <tr>
                                <td
                                  colSpan={12}
                                  className="px-4 py-8 text-center text-gray-500 text-sm"
                                >
                                  Юкланмоқда...
                                </td>
                              </tr>
                            )}
                            {!resourcesLoading && resourcesError && (
                              <tr>
                                <td
                                  colSpan={12}
                                  className="px-4 py-8 text-center text-red-600 text-sm"
                                >
                                  {resourcesError}
                                </td>
                              </tr>
                            )}
                            {!resourcesLoading &&
                              !resourcesError &&
                              items.length === 0 && (
                                <tr>
                                  <td
                                    colSpan={12}
                                    className="px-4 py-8 text-center text-gray-500 text-sm"
                                  >
                                    Маълумот топилмади
                                  </td>
                                </tr>
                              )}
                            {!resourcesLoading &&
                              !resourcesError &&
                              items.length > 0 &&
                              items.map((item) => {
                                  const checked = selectedIds.includes(
                                    item.resourceTypeId,
                                  );
                                  const isDisabled =
                                    tab === "TECHNIQUE"
                                      ? false
                                      : item.amount === 0;
                                  const remaining =
                                    (Number(item?.planAmount) ?? 0) -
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
                                      <td
                                        className="py-1.5 px-2 text-gray-900 whitespace-nowrap max-w-[180px] cursor-pointer"
                                        title={
                                          getDisplayName(item.materialType) ||
                                          ""
                                        }
                                      >
                                        <div className="flex items-center gap-2">
                                          {item.url ? (
                                            <img
                                              src={item.url}
                                              alt=""
                                              className="w-6 h-6 rounded object-cover border"
                                            />
                                          ) : null}
                                          {(() => {
                                            const name =
                                              getDisplayName(
                                                item.materialType,
                                              ) || "—";
                                            return name.length > 20
                                              ? `${name.slice(0, 20)}…`
                                              : name;
                                          })()}
                                        </div>
                                      </td>
                                      <td className="py-1.5 px-2 text-gray-600 whitespace-nowrap">
                                        {item.code || "—"}
                                      </td>
                                      <td className="py-1.5 px-2 text-gray-600 whitespace-nowrap">
                                        {item.unit || "—"}
                                      </td>
                                      {tab !== "TECHNIQUE" && (
                                        <>
                                          <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                            {formatNumber(item?.amount)}
                                          </td>
                                          <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                            {formatNumber(item?.planAmount)}
                                          </td>
                                          <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                            {formatNumber(item?.usedAmount)}
                                          </td>
                                          <td className="py-1.5 px-2 text-right whitespace-nowrap">
                                            {formatNumber(remaining)}
                                          </td>
                                        </>
                                      )}
                                      {tab === "TECHNIQUE" && (
                                        <td className="py-1 px-2">
                                          <FormattedNumberInput
                                            // @ts-ignore
                                            value={
                                              unitPrices?.[
                                                item.resourceTypeId
                                              ] ??
                                              item.price ??
                                              0
                                            }
                                            onChange={(value) => {
                                              // @ts-ignore
                                              updateUnitPrice(
                                                item.resourceTypeId,
                                                value,
                                              );
                                            }}
                                            className="h-8 text-right w-full min-w-[70px]"
                                            allowDecimals={true}
                                            emptyWhenZero={true}
                                            placeholder="0"
                                          />
                                        </td>
                                      )}
                                      {/* Quantity is READ-ONLY text as per request */}
                                      <td className="py-1.5 px-2 text-right whitespace-nowrap font-medium text-gray-900">
                                        {formatNumber(item.estimateAmount)}
                                      </td>
                                    </tr>
                                  );
                                })}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Details Sidebar */}
            <div className="w-80 border-l pl-4">
              <h3 className="font-semibold text-gray-900 mb-4">Детали</h3>

              <div className="space-y-4">
                {/* Row 1: Объект номи, Объект бўлими */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Объект номи <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={buildingId?.toString() || ""}
                      onValueChange={(value) => {
                        setBuildingId(Number(value));
                        setBuildingSectionId(null);
                      }}
                      disabled
                    >
                      <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                        <SelectValue placeholder="Танланг" />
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
                      Объект бўлими <span className="text-red-500">*</span>
                    </label>
                    <Select
                      value={buildingSectionId?.toString() || ""}
                      onValueChange={(value) =>
                        setBuildingSectionId(Number(value))
                      }
                      disabled
                    >
                      <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                        <SelectValue placeholder="Танланг" />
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

                {/* Row 2: Иш категорияси, Иш бирлиги */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Иш категорияси <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={categoryName}
                      onChange={(e) => setCategoryName(e.target.value)}
                      placeholder="Иш категорияси"
                      className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      readOnly
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Иш номи <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={workTypeName}
                      onChange={(e) => setWorkTypeName(e.target.value)}
                      placeholder="Иш номи"
                      className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      readOnly
                    />
                  </div>
                </div>

                {/* Row 3: Иш бирлиги, Иш коди */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Иш бирлиги <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={unit}
                      onChange={(e) => setUnit(e.target.value)}
                      placeholder="Иш бирлиги"
                      className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      readOnly
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Иш коди <span className="text-red-500">*</span>
                    </label>
                    <Input
                      value={workCode}
                      onChange={(e) => setWorkCode(e.target.value)}
                      placeholder="Иш коди"
                      className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      readOnly
                    />
                  </div>
                </div>

                {/* Row 4: Иш миқдори, Бирлик нархи */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Иш миқдори <span className="text-red-500">*</span>
                    </label>
                    <FormattedNumberInput
                      value={amount}
                      onChange={(value) => {
                        setAmount(value);
                      }}
                      placeholder="0"
                      className="h-9 text-sm"
                      allowDecimals={true}
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Бирлик нархи <span className="text-red-500">*</span>
                    </label>
                    <FormattedNumberInput
                      value={unitPrice}
                      onChange={(value) => setUnitPrice(value)}
                      placeholder="0"
                      className="h-9 text-sm"
                      allowDecimals={true}
                    />
                  </div>
                </div>

                {/* Row 5: Умумий сумма */}
                <div>
                  <label className="block text-xs text-gray-600 mb-1">
                    Умумий сумма
                  </label>
                  <Input
                    value={`${formatNumberWithDecimals(
                      (amount || 0) * (unitPrice || 0),
                    )} UZS`}
                    readOnly
                    className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed font-semibold"
                  />
                </div>

                {/* Row 6: Progress bar va ma'lumotлар */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-2">
                      Бажарилиш
                    </label>
                    <div className="mb-3">
                      <div
                        className={`relative h-2 bg-gray-100 rounded-full overflow-hidden border-2 transition-all ${
                          estimationPercent > 100
                            ? "border-red-500"
                            : currentProgressPercent >= 100
                              ? "border-green-500"
                              : estimationPercent > 20 ||
                                  currentProgressPercent >= 20
                                ? "border-yellow-500"
                                : "border-red-500"
                        }`}
                      >
                        {estimationPercent > 0 && (
                          <div
                            className={`absolute inset-y-0 left-0 transition-all ${
                              estimationPercent > 100
                                ? "bg-red-500"
                                : "bg-cyan-400/50"
                            }`}
                            style={{
                              width: `${Math.min(100, estimationPercent)}%`,
                            }}
                          />
                        )}
                        <div
                          className={`relative h-full transition-all ${
                            currentProgressPercent >= 100
                              ? "bg-green-500"
                              : currentProgressPercent >= 20
                                ? "bg-yellow-500"
                                : "bg-red-500"
                          }`}
                          style={{ width: `${currentProgressPercent}%` }}
                        />
                      </div>
                    </div>
                    <div className="space-y-2 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Бажарилган фоиз:</span>
                        <span className="font-semibold text-gray-900">
                          {formatNumber(currentProgressPercent)}%
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">Эҳтимолий фоиз:</span>
                        <span className="font-semibold text-indigo-600">
                          {estimationPercent.toLocaleString("uz-UZ", {
                            minimumFractionDigits: 1,
                            maximumFractionDigits: 1,
                          })}
                          %
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">
                          Бажарилган миқдор:
                        </span>
                        <span className="font-semibold text-gray-900">
                          {formatNumber(work.completedAmount || 0)}{" "}
                          {work.unit || ""}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-gray-500">
                          Режа бўйича миқдор:
                        </span>
                        <span className="font-semibold text-gray-900">
                          {formatNumber(work.amount || 0)} {work.unit || ""}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Row 7: Биргадир */}
                <div>
                  <label className="block text-xs text-gray-600 mb-1">
                    Биргадир <span className="text-red-500">*</span>
                  </label>
                  <Popover open={brigadirOpen} onOpenChange={setBrigadirOpen}>
                    <PopoverTrigger asChild>
                      <Button
                        variant="outline"
                        role="combobox"
                        aria-expanded={brigadirOpen}
                        className="w-full justify-between h-9 text-sm"
                      >
                        {selectedBrigadir ? (
                          <span className="truncate">
                            {(selectedBrigadir as any).fullName ||
                              (selectedBrigadir as any).name}
                          </span>
                        ) : (
                          <span className="text-gray-500">Танланг</span>
                        )}
                        <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent
                      className="w-[400px] p-0 flex flex-col"
                      style={{ maxHeight: "400px" }}
                      align="start"
                    >
                      <div
                        className="flex flex-col"
                        style={{ height: "400px" }}
                      >
                        <div className="px-3 py-2 border-b flex-shrink-0">
                          <h3 className="font-semibold text-gray-900 mb-2">
                            Биргадирни танланг
                          </h3>
                          <div className="relative">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                            <Input
                              placeholder="Қидириш..."
                              value={brigadirSearch}
                              onChange={(e) =>
                                setBrigadirSearch(e.target.value)
                              }
                              className="pl-9 h-9"
                            />
                          </div>
                        </div>
                        <div className="overflow-y-auto flex-1 min-h-0">
                          {!showCreateBrigadir ? (
                            <>
                              {filteredBrigadirs.length > 0 ? (
                                filteredBrigadirs.map((chief: any) => {
                                  const name =
                                    chief.fullName || chief.name || "";
                                  const jobTitle = chief.jobTitle || "";
                                  const phone = chief.phoneNumber || "";
                                  const firstLetter = name
                                    .charAt(0)
                                    .toUpperCase();
                                  const isSelected = bossId === chief.id;

                                  return (
                                    <button
                                      key={chief.id}
                                      type="button"
                                      onClick={() => {
                                        setBossId(chief.id);
                                        setBrigadirOpen(false);
                                        setBrigadirSearch("");
                                      }}
                                      className={cn(
                                        "w-full flex items-center gap-3 px-3 py-2 cursor-pointer hover:bg-gray-100 transition-colors text-left",
                                        isSelected && "bg-blue-50",
                                      )}
                                    >
                                      <div className="flex-shrink-0 w-10 h-10 rounded-full bg-blue-600 flex items-center justify-center text-white font-semibold">
                                        {firstLetter}
                                      </div>
                                      <div className="flex-1 min-w-0">
                                        <div className="flex items-center gap-2">
                                          <span className="font-semibold text-gray-900 truncate">
                                            {name}
                                          </span>
                                          {jobTitle && (
                                            <span className="text-gray-500 text-sm whitespace-nowrap">
                                              ({jobTitle})
                                            </span>
                                          )}
                                        </div>
                                        {phone && (
                                          <div className="text-gray-500 text-sm mt-0.5">
                                            {phone}
                                          </div>
                                        )}
                                      </div>
                                      {isSelected && (
                                        <Check className="h-4 w-4 text-blue-600 flex-shrink-0" />
                                      )}
                                    </button>
                                  );
                                })
                              ) : (
                                <div className="p-4 text-center space-y-3">
                                  <div className="text-sm text-gray-500">
                                    Натижа топилмади
                                  </div>
                                  <Button
                                    size="sm"
                                    variant="outline"
                                    onClick={() => setShowCreateBrigadir(true)}
                                    className="w-full"
                                  >
                                    <Plus className="h-4 w-4 mr-2" />
                                    Янги биргадир қўшиш
                                  </Button>
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="p-4 space-y-3">
                              <div className="flex items-center justify-between mb-2">
                                <h4 className="font-semibold text-sm text-gray-900">
                                  Янги биргадир қўшиш
                                </h4>
                                <Button
                                  size="sm"
                                  variant="ghost"
                                  onClick={() => {
                                    setShowCreateBrigadir(false);
                                    setNewBrigadirData({
                                      fullName: "",
                                      phoneNumber: "",
                                      password: "default123@",
                                      buildingIds: buildingId
                                        ? [buildingId]
                                        : [],
                                      salary: null,
                                      moneyTypeId: 1,
                                      jobTitle: "",
                                      roles: [],
                                      comment: null,
                                    });
                                  }}
                                  className="h-6 w-6 p-0"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>

                              <div className="space-y-2">
                                <div>
                                  <label className="block text-xs text-gray-600 mb-1">
                                    Ф.И.Ш{" "}
                                    <span className="text-red-500">*</span>
                                  </label>
                                  <Input
                                    value={newBrigadirData.fullName}
                                    onChange={(e) =>
                                      setNewBrigadirData({
                                        ...newBrigadirData,
                                        fullName: e.target.value,
                                      })
                                    }
                                    placeholder="Тўлиқ исм"
                                    className="h-8 text-sm"
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs text-gray-600 mb-1">
                                    Телефон рақами{" "}
                                    <span className="text-red-500">*</span>
                                  </label>
                                  <PhoneNumberInput
                                    value={newBrigadirData.phoneNumber}
                                    onChange={(val) =>
                                      setNewBrigadirData({
                                        ...newBrigadirData,
                                        phoneNumber: val,
                                      })
                                    }
                                    placeholder="+998 (XX) XXX-XX-XX"
                                    className="h-8 text-sm"
                                  />
                                </div>

                                <div>
                                  <label className="block text-xs text-gray-600 mb-1">
                                    Касби{" "}
                                    <span className="text-red-500">*</span>
                                  </label>
                                  <Input
                                    value={newBrigadirData.jobTitle}
                                    onChange={(e) =>
                                      setNewBrigadirData({
                                        ...newBrigadirData,
                                        jobTitle: e.target.value,
                                      })
                                    }
                                    placeholder="Касби"
                                    className="h-8 text-sm"
                                  />
                                </div>
                              </div>

                              <Button
                                size="sm"
                                onClick={handleCreateBrigadir}
                                disabled={creatingBrigadir}
                                className="w-full bg-[#635bff] hover:bg-[#5548e6] text-white"
                              >
                                {creatingBrigadir
                                  ? "Сакланилмоқда..."
                                  : "Қўшиш"}
                              </Button>
                            </div>
                          )}
                        </div>
                      </div>
                    </PopoverContent>
                  </Popover>
                </div>

                {/* Row 8: Саналар */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Бошланиш сана <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="date"
                      value={startDate ? formatDate(startDate) : ""}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="h-9 text-sm"
                    />
                  </div>

                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Тугаш сана <span className="text-red-500">*</span>
                    </label>
                    <Input
                      type="date"
                      value={endDate ? formatDate(endDate) : ""}
                      onChange={(e) => setEndDate(e.target.value)}
                      min={new Date().toISOString().split("T")[0]}
                      className="h-9 text-sm"
                    />
                  </div>
                </div>

                {/* Row 9: Изоҳ */}
                <div>
                  <label className="block text-xs text-gray-600 mb-1">
                    Изоҳ
                  </label>
                  <Textarea
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="1-2 қаторли маълумот..."
                    className="min-h-[80px] text-sm"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="flex justify-end gap-2 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading || consumeLoading}
            >
              Ёпиш
            </Button>
            {createdWorkOrderId != null && summaryConsumeItems.length > 0 && (
                <Button
                  onClick={handleConsumeResources}
                  disabled={consumeLoading}
                  className="bg-[#635bff] text-white hover:bg-[#5548e6]"
                >
                  {consumeLoading ? "Сарфланилмоқда..." : "Ресурсни сарфлаш"}
                </Button>
              )}
            <Button
              onClick={handleSubmit}
              disabled={
                loading ||
                consumeLoading ||
                !effectivePermissions?.isCreate ||
                !effectivePermissions?.isUpdateStatus ||
                !buildingId ||
                !buildingSectionId ||
                !categoryName ||
                !workTypeName ||
                !workCode ||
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
        </DialogContent>
      </Dialog>
    </>
  );
};
