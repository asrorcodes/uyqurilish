import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import { getWorkTypes, type WorkType } from "../../api/workTypesApi";
import { getBuildingSectionsByBuildingId } from "@/shared/common/buildingSectionApi";
import { workCategories } from "@/shared/common/work-categories";
import { useUnitsQuery } from "../../hooks/useBoardFilters";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { createWork, type CreateWorkRequest } from "../../api/boardApi";
import { useAppToast } from "@/components/common/Toast";
import type { BuildingSection } from "@/types/buildSection";
import {
  useWorkOrderResourcePoolingForRequest,
  type WorkOrderResourceItemForRequest,
} from "../../hooks/useWorkOrderResourcePoolingForRequest";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import {
  Package,
  Wrench,
  Search,
  ChevronDown,
  ChevronUp,
  X,
} from "lucide-react";

interface CreateWorkModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess?: () => void;
}

export const CreateWorkModal = ({
  open,
  onOpenChange,
  onSuccess,
}: CreateWorkModalProps) => {
  const toast = useAppToast();
  const [submitting, setSubmitting] = useState(false);
  const [buildingId, setBuildingId] = useState<string>("");
  const [buildingSectionId, setBuildingSectionId] = useState<string>("");
  const [categoryName, setCategoryName] = useState<string>("");
  const [categoryId, setCategoryId] = useState<number>();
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

  // Refs for number inputs
  const amountInputRef = useRef<HTMLInputElement>(null);
  const unitPriceInputRef = useRef<HTMLInputElement>(null);

  // Lookup data states
  const [buildingSections, setBuildingSections] = useState<BuildingSection[]>(
    [],
  );
  const [categories, setCategories] = useState<
    Array<{ id: number; name: string }>
  >([]);
  const [workTypes, setWorkTypes] = useState<WorkType[]>([]);
  const [tempWorkTypes, setTempWorkTypes] = useState<WorkType[]>([]);
  const [loading, setLoading] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Get units from hook (board filters bilan bir xil cache – bitta so'rov)
  const { data: units = [] } = useUnitsQuery();
  // Get buildings from hook (board filters bilan bir xil cache)
  const { buildings, loading: buildingsLoading } = useUserBuildings();

  // Resource pooling hook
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
  } = useWorkOrderResourcePoolingForRequest({
    open: resourcesOpen && !!buildingId,
    buildingId: buildingId ? Number(buildingId) : undefined,
  });

  // Get today's date in YYYY-MM-DD format
  const getTodayDate = useCallback(() => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  }, []);

  // Fetch lookup data
  useEffect(() => {
    if (open) {
      const fetchLookupData = async () => {
        setLoading(true);
        try {
          const [categoriesRes, workTypesRes] = await Promise.all([
            workCategories(1000),
            getWorkTypes({ size: 1000 }),
          ]);

          setCategories(categoriesRes.data || []);
          setWorkTypes(workTypesRes.data || []);
          setTempWorkTypes(workTypesRes.data || []);

          // Set default date
          setStart(getTodayDate());
        } catch (err) {
          console.error("Error fetching lookup data:", err);
        } finally {
          setLoading(false);
        }
      };

      fetchLookupData();
    }
  }, [open, getTodayDate]);

  useEffect(() => {
    setTempWorkTypes(
      workTypes.filter((item) => {
        return item.category_id === categoryId;
      }),
    );
  }, [categoryId, workTypes]);

  // Fetch building sections when buildingId changes
  useEffect(() => {
    if (open && buildingId) {
      const fetchBuildingSections = async () => {
        try {
          const sectionsRes = await getBuildingSectionsByBuildingId(
            Number(buildingId),
            0,
            1000,
          );
          setBuildingSections(sectionsRes.data || []);
        } catch (err) {
          console.error("Error fetching building sections:", err);
          setBuildingSections([]);
        }
      };

      fetchBuildingSections();
    } else {
      setBuildingSections([]);
      setBuildingSectionId(""); // Reset building section when building changes
    }
  }, [open, buildingId]);

  // Reset form when dialog closes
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
  }, [open, getTodayDate]);

  // Options for EditableCombobox
  const buildingOptions = useMemo(
    () =>
      buildings.map((building) => ({
        label: building.name,
        value: String(building.id),
      })),
    [buildings],
  );

  const buildingSectionOptions = useMemo(
    () =>
      buildingSections.map((section) => ({
        label: section.name,
        value: String(section.id),
      })),
    [buildingSections],
  );

  const categoryOptions = useMemo(
    () =>
      categories.map((cat) => ({
        label: cat.name,
        value: String(cat.id),
      })),
    [categories],
  );

  const workTypeOptions = useMemo(() => {
    return tempWorkTypes.map((wt) => ({
      label: wt.name,
      value: String(wt.id),
    }));
  }, [tempWorkTypes]);

  const unitOptions = useMemo(
    () =>
      (units || []).map((u: any) => ({
        label: u.code,
        value: u.code,
      })),
    [units],
  );

  // Handle unit selection
  const handleUnitChange = useCallback((value: string) => {
    setUnit(value);
  }, []);

  // Format number with thousands separator
  const formatNumberDisplay = (value: number): string => {
    if (!value && value !== 0) return "";
    const num = Number(value);
    if (isNaN(num)) return "";
    // Format with comma as thousands separator
    return num.toLocaleString("en-US");
  };

  // Parse formatted number back to number
  const parseFormattedNumber = (value: string): number => {
    if (!value) return 0;
    // Remove all commas
    const cleaned = value.replace(/,/g, "");
    const num = Number(cleaned);
    return isNaN(num) ? 0 : num;
  };

  // Handle amount input change
  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow only numbers, commas, and decimal points
    const cleaned = value.replace(/[^\d.,]/g, "");
    const num = parseFormattedNumber(cleaned);
    setAmount(num);
  };

  // Handle unit price input change
  const handleUnitPriceChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    // Allow only numbers, commas, and decimal points
    const cleaned = value.replace(/[^\d.,]/g, "");
    const num = parseFormattedNumber(cleaned);
    setUnitPrice(num);
  };

  // Handle input focus - select all text
  const handleInputFocus = (e: React.FocusEvent<HTMLInputElement>) => {
    e.target.select();
  };

  // Derive selected resources from resource pooling hook (memoized to prevent infinite loops)
  const selectedResources = useMemo(() => {
    return Object.values(resourcesAllSelectedItems)
      .map(({ item, tab }) => {
        const amount = resourcesQuantities[item.resourceTypeId] ?? 0;
        const price =
          resourcesUnitPrices[item.resourceTypeId] ??
          (tab === "TECHNIQUE" ? (item.price ?? 0) : 0);
        return {
          resourceTypeId: item.resourceTypeId,
          unitPrice: price > 0 ? price : null,
          amount: amount,
          moneyTypeId: item.moneyTypeId || 1,
          tab: tab,
          code: item.code,
          name: item.materialType || item.name,
          unit: item.unit,
        };
      })
      .filter((r) => r.amount > 0); // Only include resources with quantity > 0
  }, [resourcesAllSelectedItems, resourcesQuantities, resourcesUnitPrices]);

  // Validation
  const validate = useCallback((): boolean => {
    const newErrors: Record<string, string> = {};

    if (!buildingId) {
      newErrors.buildingId = "Объект номи мажбурий";
    }
    if (!buildingSectionId) {
      newErrors.buildingSectionId = "Объект бўлими мажбурий";
    }
    if (!categoryName || !categoryName.trim()) {
      newErrors.categoryName = "Категория мажбурий";
    }
    if (!workTypeName || !workTypeName.trim()) {
      newErrors.workTypeName = "Иш тури мажбурий";
    }
    if (!workCode || !workCode.trim()) {
      newErrors.workCode = "Иш коди мажбурий";
    }
    if (!unit || !unit.trim()) {
      newErrors.unit = "Бирлик мажбурий";
    }
    if (!amount || amount <= 0) {
      newErrors.amount = "Миқдор мусбат сон бўлиши керак";
    }
    if (!unitPrice || unitPrice <= 0) {
      newErrors.unitPrice = "Бирлик нархи мусбат сон бўлиши керак";
    }
    if (!start) {
      newErrors.start = "Бошланиш санаси мажбурий";
    }
    // Тугаш сана optional - agar kiritilgan bo'lsa tekshirish
    if (end && start && new Date(start) > new Date(end)) {
      newErrors.end = "Тугаш санаси бошланиш санасидан кейин бўлиши керак";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, [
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
  ]);

  // Handle submit
  const handleSubmit = useCallback(async () => {
    if (!validate()) {
      return;
    }

    setSubmitting(true);
    try {
      // Prepare resources array
      const resources = selectedResources
        .filter((r) => r.amount > 0)
        .map((r) => ({
          type: (r.tab || "MATERIAL") as
            | "MATERIAL"
            | "INSTRUMENT"
            | "TECHNIQUE",
          resourceCode: r.code || "",
          resourceName: r.name || "",
          unit: r.unit || "",
          amount: r.amount,
          // Barcha turlar uchun unitPrice yuboriladi
          unitPrice: r.unitPrice || 0,
          moneyTypeId: r.moneyTypeId,
        }));

      const requestData: CreateWorkRequest = {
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

      await createWork(requestData);
      toast.success("Muvaffaqiyatli", "Иш муваффақиятли яратилди");
      onOpenChange(false);
      onSuccess?.();
    } catch (error: any) {
      console.error("Error creating work:", error);
      toast.error(
        "Xatolik",
        error?.response?.data?.message || "Иш яратишда хатолик",
      );
    } finally {
      setSubmitting(false);
    }
  }, [
    validate,
    buildingSectionId,
    categoryName,
    workCode,
    workTypeName,
    unit,
    amount,
    unitPrice,
    moneyTypeId,
    start,
    end,
    comment,
    selectedResources,
    toast,
    onOpenChange,
    onSuccess,
  ]);

  // Check if form is valid
  const isFormValid = useMemo(() => {
    return (
      buildingId &&
      buildingSectionId &&
      categoryName &&
      categoryName.trim() &&
      workTypeName &&
      workTypeName.trim() &&
      workCode &&
      workCode.trim() &&
      unit &&
      unit.trim() &&
      amount > 0 &&
      unitPrice > 0 &&
      start &&
      (!end || new Date(start) <= new Date(end))
    );
  }, [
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
  ]);

  // Format number helper for display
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

  // Format number with all decimal places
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

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent aria-describedby={undefined} className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle className="text-xl">Янги иш яратиш</DialogTitle>
          </DialogHeader>

          {loading ? (
            <div className="py-12 text-center text-gray-500 text-lg">
              Юкланмоқда...
            </div>
          ) : (
            <div className="flex-1 overflow-y-auto flex gap-4">
              {/* Main Content */}
              <div className="flex-1 space-y-4">
                {/* Resources Section */}
                <div className="border rounded-lg overflow-hidden">
                  <button
                    onClick={() => setResourcesOpen(!resourcesOpen)}
                    disabled={!buildingId}
                    className={`w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors ${
                      !buildingId ? "opacity-50 cursor-not-allowed" : ""
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <Package size={18} className="text-gray-600" />
                      <span className="font-medium text-gray-900">
                        Ресурслар
                      </span>
                      {selectedResources.length > 0 && (
                        <span className="text-sm text-gray-600 bg-gray-200 px-2 py-0.5 rounded-full">
                          {selectedResources.length} та
                        </span>
                      )}
                    </div>
                    {resourcesOpen ? (
                      <ChevronUp size={20} className="text-gray-500" />
                    ) : (
                      <ChevronDown size={20} className="text-gray-500" />
                    )}
                  </button>

                  {resourcesOpen && buildingId && (
                    <div className="p-4 border-t">
                      {/* Tabs + Search */}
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
                              resourcesTab === 'TECHNIQUE'
                                ? 'bg-white shadow border'
                                : 'text-gray-600'
                            }`}
                            onClick={() => setResourcesTab('TECHNIQUE')}
                          >
                            <Truck size={16} /> Техника
                          </button>
                          */}
                        </div>
                        <div className="relative flex-1">
                          <Search
                            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                            size={16}
                          />
                          <Input
                            value={resourcesSearch}
                            onChange={(e) => setResourcesSearch(e.target.value)}
                            type="search"
                            placeholder="Ресурсларни қидиринг..."
                            className="pl-9 h-10"
                          />
                        </div>
                      </div>

                      {/* List */}
                      <div className="border rounded-xl overflow-hidden">
                        <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-b">
                          <div className="text-sm text-gray-600">
                            Жами: {resourcesTotal}
                          </div>
                        </div>

                        <div className="max-h-[380px] overflow-auto divide-y">
                          {resourcesLoading && (
                            <div className="p-10 text-center text-gray-500">
                              Юкланмоқда...
                            </div>
                          )}
                          {resourcesError && !resourcesLoading && (
                            <div className="p-10 text-center text-red-600">
                              {resourcesError}
                            </div>
                          )}
                          {!resourcesLoading &&
                            !resourcesError &&
                            resourcesItems.length === 0 && (
                              <div className="p-10 text-center text-gray-500">
                                Маълумот топилмади
                              </div>
                            )}

                          {!resourcesLoading &&
                            !resourcesError &&
                            resourcesItems.map(
                              (
                                item: WorkOrderResourceItemForRequest,
                                index: number,
                              ) => {
                                const checked = resourcesSelectedIds.includes(
                                  item.resourceTypeId,
                                );
                                const qty =
                                  resourcesQuantities[item.resourceTypeId] ?? 0;
                                // Input doim enabled bo'ladi
                                const isDisabled = false;

                                return (
                                  <div
                                    key={`${item.resourceTypeId}-${item.code}-${index}`}
                                    className={`px-4 py-3 rounded-md transition ${
                                      checked
                                        ? "bg-blue-50/40"
                                        : "hover:bg-gray-50"
                                    }`}
                                  >
                                    <div className="flex items-center gap-3">
                                      {/* Image */}
                                      {item.url ? (
                                        <img
                                          src={item.url}
                                          alt={item.name || item.materialType}
                                          className="w-12 h-12 rounded-md object-cover border"
                                          onError={(e) => {
                                            // @ts-ignore
                                            e.currentTarget.style.display =
                                              "none";
                                          }}
                                        />
                                      ) : (
                                        <div className="w-12 h-12 rounded-md bg-gray-100 border flex items-center justify-center text-xs text-gray-400">
                                          {(
                                            item.name ||
                                            item.materialType ||
                                            "—"
                                          )
                                            .toString()
                                            .charAt(0) || "—"}
                                        </div>
                                      )}

                                      <div className="flex-1">
                                        <div className="flex items-center gap-2">
                                          <div
                                            className="font-semibold truncate"
                                            title={
                                              item.name || item.materialType
                                            }
                                          >
                                            {item.name ||
                                              item.materialType ||
                                              "-"}
                                          </div>
                                          <span className="text-xs bg-gray-100 border rounded px-2 py-0.5">
                                            {item.unit || "-"}
                                          </span>
                                          <span className="text-xs text-gray-500">
                                            {item.code}
                                          </span>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-3 text-sm mt-1">
                                          {resourcesTab !== "TECHNIQUE" && (
                                            <span className="text-blue-600 font-medium">
                                              Омборда:{" "}
                                              {item?.amount.toLocaleString(
                                                "en-US",
                                                {
                                                  minimumFractionDigits: 0,
                                                  maximumFractionDigits: 3,
                                                },
                                              ) || 0}
                                            </span>
                                          )}
                                          {resourcesTab === "TECHNIQUE" && (
                                            <span className="text-blue-600 font-medium">
                                              Бирлик нарх:{" "}
                                              {item?.price?.toLocaleString(
                                                "en-US",
                                                {
                                                  minimumFractionDigits: 0,
                                                  maximumFractionDigits: 3,
                                                },
                                              ) || 0}
                                            </span>
                                          )}
                                        </div>
                                      </div>

                                      {/* Input fields */}
                                      {resourcesTab === "TECHNIQUE" ? (
                                        <div className="flex items-end gap-3">
                                          <div className="w-[80px]">
                                            <div className="text-xs text-gray-500 mb-1">
                                              Миқдор
                                            </div>
                                            <FormattedNumberInput
                                              value={qty}
                                              onChange={(value) => {
                                                updateResourceQuantity(
                                                  item.resourceTypeId,
                                                  value,
                                                );
                                                // Auto-select if value > 0, auto-deselect if value === 0
                                                if (value > 0 && !checked) {
                                                  toggleResourceSelect(
                                                    item.resourceTypeId,
                                                    item,
                                                  );
                                                } else if (
                                                  value === 0 &&
                                                  checked
                                                ) {
                                                  toggleResourceSelect(
                                                    item.resourceTypeId,
                                                    item,
                                                  );
                                                }
                                              }}
                                              disabled={isDisabled}
                                              className="h-9 text-right border border-gray-400"
                                              allowDecimals={true}
                                              emptyWhenZero={true}
                                            />
                                          </div>
                                          <div className="w-[100px]">
                                            <div className="text-xs text-gray-500 mb-1">
                                              Бирлик нарх
                                            </div>
                                            <FormattedNumberInput
                                              value={
                                                resourcesUnitPrices[
                                                  item.resourceTypeId
                                                ] ??
                                                item.price ??
                                                0
                                              }
                                              onChange={(value) => {
                                                updateResourceUnitPrice(
                                                  item.resourceTypeId,
                                                  value,
                                                );
                                              }}
                                              disabled={isDisabled}
                                              className="h-9 text-right border border-gray-400"
                                              allowDecimals={true}
                                              emptyWhenZero={true}
                                              placeholder="0"
                                            />
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="flex items-end gap-3">
                                          <div className="w-[80px]">
                                            <div className="text-xs text-gray-500 mb-1">
                                              Миқдор
                                            </div>
                                            <FormattedNumberInput
                                              value={qty}
                                              onChange={(value) => {
                                                updateResourceQuantity(
                                                  item.resourceTypeId,
                                                  value,
                                                );
                                                // Auto-select if value > 0, auto-deselect if value === 0
                                                if (value > 0 && !checked) {
                                                  toggleResourceSelect(
                                                    item.resourceTypeId,
                                                    item,
                                                  );
                                                } else if (
                                                  value === 0 &&
                                                  checked
                                                ) {
                                                  toggleResourceSelect(
                                                    item.resourceTypeId,
                                                    item,
                                                  );
                                                }
                                              }}
                                              disabled={isDisabled}
                                              className="h-9 text-right border border-gray-400"
                                              allowDecimals={true}
                                              emptyWhenZero={true}
                                            />
                                          </div>
                                          <div className="w-[100px]">
                                            <div className="text-xs text-gray-500 mb-1">
                                              Бирлик нарх
                                            </div>
                                            <FormattedNumberInput
                                              value={
                                                resourcesUnitPrices[
                                                  item.resourceTypeId
                                                ] ?? 0
                                              }
                                              onChange={(value) => {
                                                updateResourceUnitPrice(
                                                  item.resourceTypeId,
                                                  value,
                                                );
                                              }}
                                              disabled={isDisabled}
                                              className="h-9 text-right border border-gray-400"
                                              allowDecimals={true}
                                              emptyWhenZero={true}
                                              placeholder="0"
                                            />
                                          </div>
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                );
                              },
                            )}
                        </div>

                        {/* Pagination */}
                        <div className="flex items-center justify-between px-4 py-2 bg-gray-50 border-t">
                          <div className="flex items-center gap-3">
                            <div className="text-sm text-gray-600">
                              {resourcesPage * resourcesSize + 1}-
                              {Math.min(
                                (resourcesPage + 1) * resourcesSize,
                                resourcesTotal,
                              )}{" "}
                              / {resourcesTotal}
                            </div>
                            <select
                              value={resourcesSize}
                              onChange={(e) => {
                                setResourcesSize(Number(e.target.value));
                                setResourcesPage(0);
                              }}
                              className="h-8 px-2 border rounded text-sm"
                            >
                              <option value={10}>10</option>
                              <option value={20}>20</option>
                              <option value={50}>50</option>
                              <option value={100}>100</option>
                            </select>
                          </div>
                          <div className="flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setResourcesPage((p) => Math.max(0, p - 1))
                              }
                              disabled={resourcesPage === 0}
                            >
                              «
                            </Button>
                            {Array.from({
                              length: Math.ceil(resourcesTotal / resourcesSize),
                            })
                              .map((_, i) => i)
                              .filter((i) => {
                                const totalPages = Math.ceil(
                                  resourcesTotal / resourcesSize,
                                );
                                if (totalPages <= 7) return true;
                                if (i === 0 || i === totalPages - 1)
                                  return true;
                                if (
                                  i >= resourcesPage - 1 &&
                                  i <= resourcesPage + 1
                                )
                                  return true;
                                return false;
                              })
                              .map((i, idx, arr) => {
                                const prevIndex = idx > 0 ? arr[idx - 1] : -1;
                                const showEllipsis =
                                  prevIndex !== -1 && i - prevIndex > 1;

                                return (
                                  <div key={i} className="flex items-center">
                                    {showEllipsis && (
                                      <span className="px-2 text-gray-400">
                                        ...
                                      </span>
                                    )}
                                    <Button
                                      variant={
                                        resourcesPage === i
                                          ? "default"
                                          : "outline"
                                      }
                                      size="sm"
                                      onClick={() => setResourcesPage(i)}
                                      className={
                                        resourcesPage === i
                                          ? "bg-blue-600 text-white"
                                          : ""
                                      }
                                    >
                                      {i + 1}
                                    </Button>
                                  </div>
                                );
                              })}
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() =>
                                setResourcesPage((p) =>
                                  (p + 1) * resourcesSize < resourcesTotal
                                    ? p + 1
                                    : p,
                                )
                              }
                              disabled={
                                (resourcesPage + 1) * resourcesSize >=
                                resourcesTotal
                              }
                            >
                              »
                            </Button>
                          </div>
                        </div>
                      </div>

                      {/* Selected Items Summary */}
                      {selectedResources.length > 0 && (
                        <div className="border rounded-xl bg-gray-50 p-4 mt-4">
                          <div className="text-sm font-semibold mb-3 text-gray-700">
                            Танланган ресурслар:
                          </div>
                          <div className="space-y-2 max-h-[120px] overflow-y-auto">
                            {selectedResources.map((r) => {
                              const qty = r.amount;
                              const price = r.unitPrice || 0;
                              const totalPrice = qty * price;
                              return (
                                <div
                                  key={r.resourceTypeId}
                                  className="flex items-center justify-between text-sm bg-white px-3 py-2 rounded border group"
                                >
                                  <div className="flex items-center gap-2 flex-1">
                                    <span className="font-medium">
                                      {getDisplayName(r.name || "-", 30)}
                                    </span>
                                    <span className="text-gray-500">
                                      {qty.toLocaleString("en-US", {
                                        minimumFractionDigits: 0,
                                        maximumFractionDigits: 3,
                                      })}{" "}
                                      {r.unit || "дона"}
                                    </span>
                                    {price > 0 && (
                                      <>
                                        <span className="text-gray-400">×</span>
                                        <span className="text-gray-500">
                                          {formatNumberWithDecimals(price)}
                                        </span>
                                      </>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-3">
                                    {price > 0 && (
                                      <span className="font-semibold text-blue-600">
                                        ={" "}
                                        {formatNumberWithDecimals(
                                          totalPrice,
                                        )}{" "}
                                      </span>
                                    )}
                                    <button
                                      onClick={() => {
                                        const item = resourcesItems.find(
                                          (i) =>
                                            i.resourceTypeId ===
                                            r.resourceTypeId,
                                        );
                                        if (item) {
                                          toggleResourceSelect(
                                            item.resourceTypeId,
                                            item,
                                          );
                                        }
                                      }}
                                      className="opacity-0 group-hover:opacity-100 transition-opacity text-red-500 hover:text-red-700"
                                      title="Ўчириш"
                                    >
                                      <X size={16} />
                                    </button>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}
                    </div>
                  )}

                  {resourcesOpen && !buildingId && (
                    <div className="p-10 text-center text-gray-500 border-t">
                      Объектни танланг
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
                        Объект номи *
                      </label>
                      <EditableCombobox
                        value={buildingId}
                        options={buildingOptions}
                        onChange={setBuildingId}
                        placeholder="Объектни танланг"
                        searchPlaceholder="Қидириш..."
                        emptyMessage="Топилмади"
                        allowCustomValue={false}
                        disabled={buildingsLoading}
                      />
                      {errors.buildingId && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.buildingId}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Объект бўлими *
                      </label>
                      <EditableCombobox
                        value={buildingSectionId}
                        options={buildingSectionOptions}
                        onChange={setBuildingSectionId}
                        placeholder={
                          buildingId
                            ? "Объект бўлимини танланг"
                            : "Аввал объект танланг"
                        }
                        searchPlaceholder="Қидириш..."
                        emptyMessage={
                          buildingId
                            ? "Топилмади"
                            : "Аввал объект номини танланг"
                        }
                        allowCustomValue={true}
                        disabled={!buildingId || buildingsLoading}
                      />
                      {errors.buildingSectionId && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.buildingSectionId}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Категория, Иш тури */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Категория *
                      </label>
                      <EditableCombobox
                        value={categoryName}
                        options={categoryOptions.map((opt) => ({
                          label: opt.label,
                          value: opt.label,
                        }))}
                        onChange={(val) => {
                          const category = categories.find(
                            (item) => item.name === val,
                          );
                          if (category) {
                            setCategoryId(category.id);
                            setCategoryName(category.name);
                          } else {
                            // Custom value
                            setCategoryName(val);
                            setCategoryId(undefined);
                          }
                        }}
                        placeholder="Категорияни танланг"
                        searchPlaceholder="Қидириш..."
                        emptyMessage="Топилмади"
                        allowCustomValue={true}
                      />
                      {errors.categoryName && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.categoryName}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Иш тури *
                      </label>
                      <EditableCombobox
                        value={workTypeName}
                        options={workTypeOptions.map((opt) => ({
                          label: opt.label,
                          value: opt.label,
                        }))}
                        onChange={(value) => {
                          // Check if it's a work type from the list
                          const workType = workTypes.find(
                            (wt) => wt.name === value,
                          );
                          if (workType) {
                            setWorkTypeName(workType.name);
                            setWorkCode(workType.code);
                            setUnit(workType.unit);
                          } else {
                            // Custom value - user typed new work type name
                            setWorkTypeName(value);
                          }
                        }}
                        placeholder="Иш турини танланг"
                        searchPlaceholder="Қидириш..."
                        emptyMessage="Топилмади"
                        allowCustomValue={true}
                      />
                      {errors.workTypeName && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.workTypeName}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 3: Иш бирлиги, Иш коди */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Иш бирлиги *
                      </label>
                      <EditableCombobox
                        value={unit}
                        options={unitOptions}
                        onChange={handleUnitChange}
                        placeholder="Бирликни танланг"
                        searchPlaceholder="Қидириш..."
                        emptyMessage="Топилмади"
                        allowCustomValue={true}
                      />
                      {errors.unit && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.unit}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Иш коди *
                      </label>
                      <Input
                        value={workCode}
                        onChange={(e) => setWorkCode(e.target.value)}
                        placeholder="Иш коди"
                        className="h-9 text-sm"
                      />
                      {errors.workCode && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.workCode}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 4: Иш миқдори, Бирлик нархи */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Иш миқдори *
                      </label>
                      <Input
                        ref={amountInputRef}
                        type="text"
                        value={amount === 0 ? "" : formatNumberDisplay(amount)}
                        onChange={handleAmountChange}
                        onFocus={handleInputFocus}
                        placeholder="Миқдор"
                        className="h-9 text-sm"
                      />
                      {errors.amount && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.amount}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Бирлик нархи *
                      </label>
                      <Input
                        ref={unitPriceInputRef}
                        type="text"
                        value={
                          unitPrice === 0 ? "" : formatNumberDisplay(unitPrice)
                        }
                        onChange={handleUnitPriceChange}
                        onFocus={handleInputFocus}
                        placeholder="Нарх"
                        className="h-9 text-sm"
                      />
                      {errors.unitPrice && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.unitPrice}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 5: Бошланиш сана, Тугаш сана */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Бошланиш сана *
                      </label>
                      <Input
                        type="date"
                        value={start}
                        onChange={(e) => setStart(e.target.value)}
                        min={getTodayDate()}
                        className="h-9 text-sm"
                      />
                      {errors.start && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.start}
                        </p>
                      )}
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Тугаш сана
                      </label>
                      <Input
                        type="date"
                        value={end}
                        onChange={(e) => setEnd(e.target.value)}
                        min={start || getTodayDate()}
                        className="h-9 text-sm"
                      />
                      {errors.end && (
                        <p className="text-xs text-red-500 mt-1">
                          {errors.end}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Row 6: Умумий сумма (full width) */}
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Умумий сумма
                    </label>
                    <Input
                      value={`${formatNumber(amount * unitPrice)} UZS`}
                      readOnly
                      className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed font-semibold"
                    />
                  </div>

                  {/* Row 7: Изоҳ (full width) */}
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Изоҳ
                    </label>
                    <Textarea
                      value={comment}
                      onChange={(e) => setComment(e.target.value)}
                      placeholder="Қўшимча маълумот..."
                      className="min-h-[80px] text-sm"
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Footer */}
          <div className="flex justify-end items-center gap-3 pt-4 border-t">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={submitting}
            >
              Бекор қилиш
            </Button>
            <Button
              onClick={handleSubmit}
              disabled={!isFormValid || submitting}
              className="bg-[#635bff] hover:bg-[#5548d9] text-white"
            >
              {submitting ? "Сакланилмоқда..." : "Сақлаш"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};
