import {
  useState,
  useEffect,
  useMemo,
  useCallback,
  useRef,
} from "react";
import { getWorkTypes, type WorkType } from "../api";
import { createWork, type CreateWorkRequest } from "../api";
import { getBuildingSectionsByBuildingId } from "@/shared/common/buildingSectionApi";
import { workCategories } from "@/shared/common/work-categories";
import { useUnitsQuery } from "./index";
import { useWorkOrderResourcePoolingForRequest } from "./useWorkOrderResourcePoolingForRequest";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useAppToast } from "@/components/common/Toast";
import type { BuildingSection } from "../types";

export interface UseCreateWorkFormParams {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

const getTodayDate = () => {
  const today = new Date();
  return [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
};

export function useCreateWorkForm({
  open,
  onOpenChange,
  onSuccess,
}: UseCreateWorkFormParams) {
  const toast = useAppToast();
  const [submitting, setSubmitting] = useState(false);
  const [buildingId, setBuildingId] = useState<string>("");
  const [buildingSectionId, setBuildingSectionId] = useState<string>("");
  const [categoryName, setCategoryName] = useState<string>("");
  const [categoryId, setCategoryId] = useState<number | undefined>();
  const [workTypeName, setWorkTypeName] = useState<string>("");
  const [workCode, setWorkCode] = useState<string>("");
  const [unit, setUnit] = useState<string>("");
  const [amount, setAmount] = useState<number>(0);
  const [unitPrice, setUnitPrice] = useState<number>(0);
  const [moneyTypeId, setMoneyTypeId] = useState<number>(1);
  const [start, setStart] = useState<string>("");
  const [end, setEnd] = useState<string>("");
  const [comment, setComment] = useState<string>("");
  const [resourcesOpen, setResourcesOpen] = useState(false);

  const amountInputRef = useRef<HTMLInputElement>(null);
  const unitPriceInputRef = useRef<HTMLInputElement>(null);

  const [buildingSections, setBuildingSections] = useState<BuildingSection[]>([]);
  const [categories, setCategories] = useState<Array<{ id: number; name: string }>>([]);
  const [workTypes, setWorkTypes] = useState<WorkType[]>([]);
  const [tempWorkTypes, setTempWorkTypes] = useState<WorkType[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const { data: units = [] } = useUnitsQuery();
  const { buildings, loading: buildingsLoading } = useUserBuildings();

  const resourcePool = useWorkOrderResourcePoolingForRequest({
    open: resourcesOpen && !!buildingId,
    buildingId: buildingId ? Number(buildingId) : undefined,
  });

  const {
    tab: resourcesTab,
    search: resourcesSearch,
    page: resourcesPage,
    size: resourcesSize,
    loading: resourcesLoading,
    error: resourcesError,
    items: resourcesItems,
    total: resourcesTotal,
    selectedIds: resourcesSelectedIds,
    quantities: resourcesQuantities,
    unitPrices: resourcesUnitPrices,
    allSelectedItems: resourcesAllSelectedItems,
    setTab: setResourcesTab,
    setSearch: setResourcesSearch,
    setPage: setResourcesPage,
    setSize: setResourcesSize,
    toggleSelect: toggleResourceSelect,
    updateQuantity: updateResourceQuantity,
    updateUnitPrice: updateResourceUnitPrice,
  } = resourcePool;

  useEffect(() => {
    if (!open) return;
    const fetchLookup = async () => {
      setLoading(true);
      try {
        const [catRes, wtRes] = await Promise.all([
          workCategories(1000),
          getWorkTypes({ size: 1000 }),
        ]);
        setCategories(catRes.data || []);
        setWorkTypes(wtRes.data || []);
        setTempWorkTypes(wtRes.data || []);
        setStart(getTodayDate());
      } catch (err) {
        console.error("Error fetching lookup:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchLookup();
  }, [open]);

  useEffect(() => {
    setTempWorkTypes(workTypes.filter((w) => w.category_id === categoryId));
  }, [categoryId, workTypes]);

  useEffect(() => {
    if (open && buildingId) {
      getBuildingSectionsByBuildingId(Number(buildingId), 0, 1000)
        .then((res) => setBuildingSections(res.data || []))
        .catch(() => setBuildingSections([]));
    } else {
      setBuildingSections([]);
      setBuildingSectionId("");
    }
  }, [open, buildingId]);

  useEffect(() => {
    if (!open) {
      setBuildingId("");
      setBuildingSectionId("");
      setCategoryName("");
      setCategoryId(undefined);
      setWorkTypeName("");
      setWorkCode("");
      setUnit("");
      setAmount(0);
      setUnitPrice(0);
      setMoneyTypeId(1);
      setStart(getTodayDate());
      setEnd("");
      setComment("");
      setResourcesOpen(false);
      setErrors({});
    }
  }, [open]);

  const buildingOptions = useMemo(
    () => buildings.map((b) => ({ label: b.name, value: String(b.id) })),
    [buildings],
  );
  const buildingSectionOptions = useMemo(
    () => buildingSections.map((s) => ({ label: s.name, value: String(s.id) })),
    [buildingSections],
  );
  const categoryOptions = useMemo(
    () => categories.map((c) => ({ label: c.name, value: String(c.id) })),
    [categories],
  );
  const workTypeOptions = useMemo(
    () => tempWorkTypes.map((w) => ({ label: w.name, value: String(w.id) })),
    [tempWorkTypes],
  );
  const unitOptions = useMemo(
    () => (units as { code?: string }[]).map((u) => ({ label: u.code ?? "", value: u.code ?? "" })),
    [units],
  );

  const selectedResources = useMemo(() => {
    return Object.values(resourcesAllSelectedItems)
      .map(({ item, tab }) => ({
        resourceTypeId: item.resourceTypeId,
        unitPrice: (resourcesUnitPrices[item.resourceTypeId] ?? (tab === "TECHNIQUE" ? item.price ?? 0 : 0)) || null,
        amount: resourcesQuantities[item.resourceTypeId] ?? 0,
        moneyTypeId: item.moneyTypeId || 1,
        tab,
        code: item.code,
        name: item.materialType || item.name,
        unit: item.unit,
      }))
      .filter((r) => r.amount > 0);
  }, [resourcesAllSelectedItems, resourcesQuantities, resourcesUnitPrices]);

  const validate = useCallback((): boolean => {
    const next: Record<string, string> = {};
    if (!buildingId) next.buildingId = "Объект номи мажбурий";
    if (!buildingSectionId) next.buildingSectionId = "Объект бўлими мажбурий";
    if (!categoryName?.trim()) next.categoryName = "Категория мажбурий";
    if (!workTypeName?.trim()) next.workTypeName = "Иш тури мажбурий";
    if (!workCode?.trim()) next.workCode = "Иш коди мажбурий";
    if (!unit?.trim()) next.unit = "Бирлик мажбурий";
    if (!amount || amount <= 0) next.amount = "Миқдор мусбат сон бўлиши керак";
    if (!unitPrice || unitPrice <= 0) next.unitPrice = "Бирлик нархи мусбат сон бўлиши керак";
    if (!start) next.start = "Бошланиш санаси мажбурий";
    if (end && start && new Date(start) > new Date(end)) next.end = "Тугаш санаси бошланиш санасидан кейин бўлиши керак";
    setErrors(next);
    return Object.keys(next).length === 0;
  }, [buildingId, buildingSectionId, categoryName, workTypeName, workCode, unit, amount, unitPrice, start, end]);

  const handleSubmit = useCallback(async () => {
    if (!validate()) return;
    setSubmitting(true);
    try {
      const resources = selectedResources
        .filter((r) => r.amount > 0)
        .map((r) => ({
          type: (r.tab || "MATERIAL") as "MATERIAL" | "INSTRUMENT" | "TECHNIQUE",
          resourceCode: r.code || "",
          resourceName: r.name || "",
          unit: r.unit || "",
          amount: r.amount,
          unitPrice: r.unitPrice || 0,
          moneyTypeId: r.moneyTypeId,
        }));
      const payload: CreateWorkRequest = {
        categoryName,
        workCode,
        workTypeName,
        workTypeUnit: unit,
        amount,
        unitPrice,
        moneyTypeId,
        buildingSectionId: Number(buildingSectionId),
        start,
        end,
        comment: comment || undefined,
        resources: resources.length > 0 ? resources : undefined,
      };
      await createWork(payload);
      toast.success("Muvaffaqiyatli", "Иш муваффақиятли яратилди");
      onOpenChange(false);
      onSuccess?.();
    } catch (err: unknown) {
      const e = err as { response?: { data?: { message?: string } } };
      toast.error("Xatolik", e?.response?.data?.message || "Иш яратишда хатолик");
    } finally {
      setSubmitting(false);
    }
  }, [
    validate,
    selectedResources,
    categoryName,
    workCode,
    workTypeName,
    unit,
    amount,
    unitPrice,
    moneyTypeId,
    buildingSectionId,
    start,
    end,
    comment,
    toast,
    onOpenChange,
    onSuccess,
  ]);

  const isFormValid = useMemo(
    () =>
      !!(
        buildingId &&
        buildingSectionId &&
        categoryName?.trim() &&
        workTypeName?.trim() &&
        workCode?.trim() &&
        unit?.trim() &&
        amount > 0 &&
        unitPrice > 0 &&
        start &&
        (!end || new Date(start) <= new Date(end))
      ),
    [
      buildingId,
      buildingSectionId,
      categoryName,
      workTypeName,
      workCode,
      unit,
      amount,
      unitPrice,
      start,
      end,
    ],
  );

  const formatNumberDisplay = useCallback((value: number) => {
    if (!value && value !== 0) return "";
    const n = Number(value);
    return isNaN(n) ? "" : n.toLocaleString("en-US");
  }, []);

  const formatNumber = useCallback(
    (value: number | null | undefined): string => {
      if (value == null || isNaN(Number(value))) return "0";
      return Number(value).toLocaleString("en-US", {
        minimumFractionDigits: 0,
        maximumFractionDigits: 3,
      });
    },
    [],
  );

  const parseFormattedNumber = useCallback((value: string): number => {
    const cleaned = (value || "").replace(/,/g, "");
    const n = Number(cleaned);
    return isNaN(n) ? 0 : n;
  }, []);

  const handleAmountChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const cleaned = e.target.value.replace(/[^\d.,]/g, "");
      setAmount(parseFormattedNumber(cleaned));
    },
    [parseFormattedNumber],
  );
  const handleUnitPriceChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const cleaned = e.target.value.replace(/[^\d.,]/g, "");
      setUnitPrice(parseFormattedNumber(cleaned));
    },
    [parseFormattedNumber],
  );
  const handleInputFocus = useCallback(
    (e: React.FocusEvent<HTMLInputElement>) => e.target.select(),
    [],
  );
  const handleUnitChange = useCallback((value: string) => setUnit(value), []);

  return {
    loading,
    submitting,
    errors,
    buildingId,
    setBuildingId,
    buildingSectionId,
    setBuildingSectionId,
    categoryName,
    categoryId,
    setCategoryName,
    setCategoryId,
    workTypeName,
    setWorkTypeName,
    workCode,
    setWorkCode,
    unit,
    setUnit,
    amount,
    setAmount,
    unitPrice,
    setUnitPrice,
    moneyTypeId,
    setMoneyTypeId,
    start,
    setStart,
    end,
    setEnd,
    comment,
    setComment,
    resourcesOpen,
    setResourcesOpen,
    buildingsLoading,
    buildingOptions,
    buildingSectionOptions,
    categoryOptions,
    workTypeOptions,
    unitOptions,
    categories,
    workTypes,
    getTodayDate,
    formatNumber,
    formatNumberDisplay,
    parseFormattedNumber,
    amountInputRef,
    unitPriceInputRef,
    handleAmountChange,
    handleUnitPriceChange,
    handleInputFocus,
    handleUnitChange,
    selectedResources,
    isFormValid,
    handleSubmit,
    validate,
    resourcePool: {
      resourcesTab,
      setResourcesTab,
      resourcesSearch,
      setResourcesSearch,
      resourcesPage,
      setResourcesPage,
      resourcesSize,
      setResourcesSize,
      resourcesLoading,
      resourcesError,
      resourcesItems,
      resourcesTotal,
      resourcesSelectedIds,
      resourcesQuantities,
      resourcesUnitPrices,
      toggleResourceSelect,
      updateResourceQuantity,
      updateResourceUnitPrice,
    },
  };
}
