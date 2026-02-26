/**
 * Materiallar sahifasi: filtrlash, infinite scroll, inline qo‘shish/tahrirlash, o‘chirish,
 * rasm, favorit, resurs so‘rov dialogi. Ma’lumot useMaterialsData, jadval useMaterialTableConfig.
 */
import { useState, useMemo, useCallback, useRef, useEffect, memo } from "react";
import { Loader2 } from "lucide-react";
import { updateFavorite } from "@/features/resources/api/favoritesApi";
import { useCategories } from "@/hooks/common/useCategories";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import type {
  MaterialItem,
  MaterialCreateRequest,
  MaterialUpdateRequest,
} from "../types/material";
import {
  materialCreate,
  materialUpdate,
  materialDelete,
} from "../api/materialApi";
import { MaterialDeleteDialog } from "./MaterialDeleteDialog";
import { MaterialsLoadingState } from "./MaterialsLoadingState";
import { DataTable } from "@/components/common/DataTable";
import { api } from "@/shared/lib/axios";
import { useAppToast } from "@/components/common/Toast";
import { RequisitionSuccessToastContent } from "@/components/common/RequisitionSuccessToastContent";
import { useToast } from "@/hooks/use-toast";
import { ColumnVisibilityDialog } from "@/components/common/ColumnVisibilityDialog";
import { useMaterialColumns } from "../hooks/useMaterialColumns";
import { useMaterialTableConfig } from "../hooks/useMaterialTableConfig";
import { useMaterialsData } from "../hooks/useMaterialsData";
import { ResourceFilterBar } from "@/features/resources/components/ResourceFilterBar";
import { ResourceRequestDialog } from "@/features/resources/components/ResourceRequestDialog";
import { ImageUploadDialog } from "@/features/resources/components/ImageUploadDialog";
import { ImagePreviewDialog } from "@/features/resources/components/ImagePreviewDialog";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import {
  MaterialDialog,
  type MaterialFormValues,
  type MaterialInitialValues,
} from "./MaterialDialog";
import { getResourceTypeById } from "@/features/resources/api/resourceBoardApi";

function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const Materials = memo(function Materials() {
  const toast = useAppToast();
  const { toast: toastWithNode } = useToast();
  const { user } = useAuthStore();

  // ========== Data (filters + infinite list) ==========
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const data = useMaterialsData({ scrollRootRef: scrollContainerRef });
  const {
    searchQuery,
    setSearchQuery,
    selectedBuilding,
    selectedCategory,
    selectedUnit,
    sorts,
    allData,
    loading,
    loadingMore,
    hasMore,
    totalCount,
    observerRef,
    refetch,
    handleBuildingChange,
    handleCategoryChange,
    handleUnitChange,
    handleSortChange,
    error,
    retryLoadMore,
  } = data;

  const { categoriesAll } = useCategories();
  const { buildings } = useUserBuildings();
  const { unit } = useUnits();

  const [canCreate, setCanCreate] = useState(false);
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newMaterial, setNewMaterial] = useState<MaterialCreateRequest>({
    name: "",
    code: "",
    category: "",
    unit: "",
    type: "MATERIAL",
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<MaterialCreateRequest | null>(
    null,
  );
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialItem | null>(
    null,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestSource, setRequestSource] = useState("");
  const [requestNote, setRequestNote] = useState("");
  const [requestDate, setRequestDate] = useState<string>(getTodayDate());
  const [requestQty, setRequestQty] = useState<Record<number, number>>({});
  const [requestLoading, setRequestLoading] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestItems, setRequestItems] = useState<any[]>([]);
  const [submitLoading, setSubmitLoading] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [imageUploadDialogOpen, setImageUploadDialogOpen] = useState(false);
  const [selectedImageRow, setSelectedImageRow] = useState<MaterialItem | null>(
    null,
  );
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imageDeleteLoading, setImageDeleteLoading] = useState(false);
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [formInitialValues, setFormInitialValues] =
    useState<Partial<MaterialInitialValues>>();

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 0,
    },
  );

  const buildingOptions = useMemo(
    () =>
      buildings?.map((item: any) => ({
        id: item.id,
        name:
          typeof item.name === "string"
            ? item.name
            : String(item.name || item.id || ""),
        value: item.id.toString(),
      })) ?? [],
    [buildings],
  );

  const categoryOptionsForFilter = useMemo(
    () =>
      categoriesAll?.map((cat: any) => ({
        id: cat.id,
        name: cat.name,
        value: cat.id.toString(),
        label: cat.name,
      })) ?? [],
    [categoriesAll],
  );

  const unitOptionsForFilter = useMemo(
    () =>
      unit?.map((u: any) => ({
        id: u.id,
        name: u.code,
        code: u.code,
        value: u.id.toString(),
      })) ?? [],
    [unit],
  );

  const unitOptions = useMemo(
    () => unit?.map((u: any) => ({ label: u.code, value: u.code })) ?? [],
    [unit],
  );

  const categoryOptions = useMemo(
    () =>
      categoriesAll?.map((c: any) => ({
        value: c.name,
        label: c.name,
      })) ?? [],
    [categoriesAll],
  );

  const canCreateByRole = useMemo(
    () =>
      user?.roles?.some((r) => ["ADMIN", "WAREHOUSEMAN", "PTO"].includes(r)) ??
      false,
    [user?.roles],
  );
  useEffect(() => {
    setCanCreate(canCreateByRole);
  }, [canCreateByRole]);

  const createMaterial = useCallback(
    async (data: MaterialCreateRequest) => {
      try {
        await materialCreate(data);
        refetch();
        return { success: true };
      } catch (err: any) {
        console.error("Create Error:", err);
        return { success: false, error: err.message };
      }
    },
    [refetch],
  );

  const updateMaterial = useCallback(
    async (id: number, data: MaterialUpdateRequest) => {
      try {
        await materialUpdate(id, data);
        refetch();
        return { success: true };
      } catch (err: any) {
        console.error("Update Error:", err);
        return { success: false, error: err.message };
      }
    },
    [refetch],
  );

  const deleteMaterial = useCallback(async (id: number) => {
    try {
      await materialDelete(id);
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      return { success: false, error: err.message };
    }
  }, []);

  const handleSubmit = useCallback(
    async (values: MaterialFormValues) => {
      if (formMode === "create") {
        const data: MaterialCreateRequest = {
          name: values.name,
          code: values.code,
          category: values.category,
          unit: values.unit,
          type: "MATERIAL",
          ...(values.comment != null && values.comment !== ""
            ? { comment: values.comment }
            : {}),
        };
        const res = await createMaterial(data);
        if (res.success) {
          toast.success("Муваффақиятли", "Техника яратилди");
        } else {
          toast.error(
            "Хатолик",
            res.error ?? "Техника яратишда хатолик юз берди",
          );
        }
      } else {
        const data: MaterialUpdateRequest = {
          name: values.name,
          code: values.code,
          category: values.category,
          unit: values.unit,
          type: "MATERIAL",
          ...(values.comment != null && values.comment !== ""
            ? { comment: values.comment }
            : {}),
        };
        const res = await updateMaterial(selectedMaterial?.id!, data);
        if (res.success) {
          toast.success("Муваффақиятли", "Техника янгиланди");
        } else {
          toast.error(
            "Хатолик",
            res.error ?? "Техника янгилашда хатолик юз берди",
          );
        }
      }
    },
    [formMode, selectedMaterial?.id, toast, createMaterial, updateMaterial],
  );

  // ========== Table data (new row + list) ==========
  const tableData = useMemo<MaterialItem[]>(() => {
    return isAddingNew
      ? ([
          {
            id: "new" as any,
            materialType: newMaterial.name,
            code: newMaterial.code,
            unit: "",
            planAmount: 0,
            usedAmount: 0,
            amount: 0,
            progressAmount: 0,
            pendingAmount: 0,
            planRestAmount: 0,
            resourceTypeId: 0,
            unitId: 0,
            url: "",
            favorite: false,
          } as unknown as MaterialItem,
          ...allData,
        ] as MaterialItem[])
      : allData;
  }, [isAddingNew, newMaterial.code, newMaterial.name, allData]);

  // ======================================
  // CRUD HANDLERS (config dan oldin yaratilishi kerak)
  // ======================================
  const handleFavoriteToggle = useCallback(
    async (material: MaterialItem) => {
      try {
        await updateFavorite(
          "ResourceTypeEntity",
          material.resourceTypeId,
          !Boolean(material.favorite),
        );
        refetch();
      } catch {}
    },
    [refetch],
  );

  // ======================================
  // IMAGE HANDLERS
  // ======================================
  const handleImageClick = useCallback((url: string, row: MaterialItem) => {
    if (!url || url.trim() === "") return;
    setSelectedImageRow(row);
    setImagePreviewUrl(url);
    setImageModalOpen(true);
  }, []);

  const handleImageUploadClick = useCallback((row: MaterialItem) => {
    setSelectedImageRow(row);
    setImageUploadDialogOpen(true);
  }, []);

  const handleImageDelete = useCallback(async () => {
    if (!selectedImageRow?.resourceTypeId) return;
    setImageDeleteLoading(true);
    try {
      await api.delete(
        `/images?type=ResourceTypeEntity&id=${selectedImageRow.resourceTypeId}`,
      );
      toast.success("Муваффақиятли", "Расм ўчирилди");
      setImageModalOpen(false);
      setSelectedImageRow(null);
      refetch();
    } catch (e: any) {
      toast.error(
        "Хатолик",
        e?.response?.data?.message ?? "Расм ўчиришда хатолик",
      );
    } finally {
      setImageDeleteLoading(false);
    }
  }, [selectedImageRow, toast, refetch]);

  const handlePreviewChangeImage = useCallback(() => {
    setImageModalOpen(false);
    setImageUploadDialogOpen(true);
  }, []);

  // Validatsiya
  const validate = useCallback((data: MaterialCreateRequest): boolean => {
    const newErrors: Record<string, string> = {};

    if (!data.name.trim()) {
      newErrors.name = "Материал номи киритилиши шарт";
    }
    if (!data.code.trim()) {
      newErrors.code = "Код киритилиши шарт";
    }
    if (!data.category || !data.category.trim()) {
      newErrors.category = "Категория танланиши шарт";
    }
    if (!data.unit || !data.unit.trim()) {
      newErrors.unit = "Бирлик танланиши шарт";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, []);

  const handleOpenCreate = useCallback(() => {
    setFormMode("create");
    setFormInitialValues(undefined);
    setFormDialogOpen(true);
  }, []);

  const handleOpenEdit = useCallback(
    async (material: MaterialItem) => {
      setSelectedMaterial(material);
      setFormMode("edit");
      try {
        const data = await getResourceTypeById(material.id);
        const categoryName =
          categoriesAll?.find((c: any) => c.id === data.category_id)?.name ??
          "";

        setFormInitialValues({
          name: data.name,
          code: data.code,
          category: categoryName,
          unit: material.unit,
          comment: data.comment ?? "",
        });
      } catch (e) {
        toast.error("Хатолик", "Маълумот юклашда хатолик юз берди");
        return;
      }
      setFormDialogOpen(true);
    },
    [categoriesAll, toast],
  );

  // Yangi qator qo'shishni boshlash
  const handleStartAddNew = useCallback(() => {
    setEditingId(null);
    setNewMaterial({
      name: "",
      code: "",
      category: "",
      unit: "",
      type: "MATERIAL",
    });
    setErrors({});
    handleOpenCreate();
  }, [handleOpenCreate]);

  // Yangi materialni saqlash
  const handleSaveNew = useCallback(async () => {
    if (!validate(newMaterial)) return;

    const result = await createMaterial(newMaterial);
    if (result.success) {
      setIsAddingNew(false);
      setNewMaterial({
        name: "",
        code: "",
        category: "",
        unit: "",
        type: "MATERIAL",
      });
      setErrors({});
      refetch();
    } else {
      setErrors({ submit: result.error || "Хатолик юз берди" });
    }
  }, [newMaterial, validate, createMaterial, refetch]);

  // Yangi materialni bekor qilish
  const handleCancelNew = useCallback(() => {
    setIsAddingNew(false);
    setNewMaterial({
      name: "",
      code: "",
      category: "",
      unit: "",
      type: "MATERIAL",
    });
    setErrors({});
  }, []);

  // Tahrirlashni boshlash
  // const handleStartEdit = useCallback((material: MaterialItem) => {
  //   setEditingId(material.resourceTypeId);
  //   setEditingData({
  //     name: material.materialType,
  //     code: material.code,
  //     category: "",
  //     unit: material.unit || "",
  //     type: "MATERIAL",
  //   });
  //   setIsAddingNew(false);
  //   setErrors({});
  // }, []);

  // Tahrirlashni saqlash
  const handleSaveEdit = useCallback(
    async (id: number) => {
      if (!editingData || !validate(editingData)) return;

      const result = await updateMaterial(id, editingData);
      if (result.success) {
        setEditingId(null);
        setEditingData(null);
        setErrors({});
        refetch();
      } else {
        setErrors({ submit: result.error || "Хатолик юз берди" });
      }
    },
    [editingData, validate, updateMaterial, refetch],
  );

  // Tahrirlashni bekor qilish
  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setEditingData(null);
    setErrors({});
  }, []);

  // O'chirish
  const handleDeleteClick = useCallback((material: MaterialItem) => {
    setSelectedMaterial(material);
    setIsDeleteDialogOpen(true);
  }, []);

  // const handleRowClick = useCallback(
  //   (row: MaterialItem) => {
  //     if ((row as any).id === "new") return;
  //     handleStartEdit(row);
  //   },
  //   [handleStartEdit],
  // );

  const config = useMaterialTableConfig({
    user,
    canRequestResource: canCreate,
    editingId,
    editingData,
    setEditingData,
    newMaterial,
    setNewMaterial,
    errors,
    unitOptions,
    handleFavoriteToggle,
    handleImageClick,
    handleImageUploadClick,
    handleSaveNew,
    handleCancelNew,
    handleSaveEdit,
    handleCancelEdit,
    handleDeleteClick,
    handleSortChange,
    onRowClick: handleOpenEdit,
  });

  const handleSelectRow = useCallback(
    (id: number | string) => {
      if (id === ("new" as any)) return;
      setSelectedIds((prev) => {
        const exists = prev.includes(Number(id));
        const next = exists
          ? prev.filter((x) => x !== Number(id))
          : [...prev, Number(id)];
        setSelectAll(next.length > 0 && next.length === allData.length);
        return next;
      });
    },
    [allData.length],
  );

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      if (checked) {
        const allIds = allData.map((m) => Number(m.resourceTypeId));
        setSelectedIds(allIds);
        setSelectAll(true);
      } else {
        setSelectedIds([]);
        setSelectAll(false);
      }
    },
    [allData],
  );

  // Column visibility and ordering
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useMaterialColumns(config.columns);

  const handleDeleteConfirm = useCallback(async () => {
    if (!selectedMaterial) return { success: false };
    const result = await deleteMaterial(selectedMaterial.resourceTypeId);
    if (result.success) refetch();
    return result;
  }, [selectedMaterial, deleteMaterial, refetch]);

  const handleCloseDeleteDialog = useCallback(() => {
    setIsDeleteDialogOpen(false);
    setSelectedMaterial(null);
  }, []);

  const modifiedRows = useMemo<number[]>(
    () => (editingId !== null ? [editingId] : []),
    [editingId],
  );

  const handleRequestQtyChange = useCallback((key: number, value: number) => {
    setRequestQty((prev) => ({ ...prev, [key]: value }));
  }, []);

  const handleSourceChange = useCallback(
    (value: string) => {
      setRequestSource(value?.toString() ?? "");
      const ids = allData
        .filter((m: any) => selectedIds.includes(Number(m.id)))
        .map((m: any) => Number(m.resourceTypeId))
        .filter((v: any) => !!v);

      if (!ids.length) return;

      (async () => {
        try {
          setRequestLoading(true);
          setRequestError(null);
          // Qayta yuklash boshlandi
          const qs = ids.map((id: number) => `resourceTypeIds=${id}`).join("&");
          const res = await api.get(`/resources/all?${qs}&sourceId=${value}`);
          const list = res?.data?.data ?? res?.data ?? [];
          list.map((item: any) => {
            const key = Number(
              item.id ?? item.resourceTypeId ?? item.resourceId ?? 0,
            );
            if (requestQty[key] === undefined) {
              const defaultQty = Math.max(0, item.planRestAmount ?? 0);
              handleRequestQtyChange(key, defaultQty);
            }
          });
          setRequestItems(Array.isArray(list) ? list : []);
        } catch (e: any) {
          setRequestError(
            e?.response?.data?.message || e.message || "Юклашда хатолик",
          );
        } finally {
          setRequestLoading(false);
        }
      })();
    },
    [allData, selectedIds],
  );

  const handleImageUploadDialogOpenChange = useCallback((open: boolean) => {
    setImageUploadDialogOpen(open);
    if (!open) {
      setImageFile(null);
      setSelectedImageRow(null);
    }
  }, []);

  // Handle request button click
  const handleRequestButtonClick = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    // Build resourceTypeIds from selected rows
    const ids = allData
      .filter((m: any) => selectedIds.includes(Number(m.id)))
      .map((m: any) => Number(m.resourceTypeId))
      .filter((v: any) => !!v);
    if (!ids.length) {
      setRequestDate(getTodayDate());
      setRequestOpen(true);
      return;
    }
    // Fetch selection details
    (async () => {
      try {
        setRequestLoading(true);
        setRequestError(null);
        setRequestItems([]);
        const qs = ids.map((id: number) => `resourceTypeIds=${id}`).join("&");
        const sourceQuery = requestSource ? `&sourceId=${requestSource}` : "";
        const res = await api.get(`/resources/all?${qs}${sourceQuery}`);
        const list = res?.data?.data ?? res?.data ?? [];
        setRequestItems(Array.isArray(list) ? list : []);
      } catch (e: any) {
        setRequestError(
          e?.response?.data?.message || e.message || "Юклашда хатолик",
        );
      } finally {
        setRequestLoading(false);
        setRequestDate(getTodayDate());
        setRequestOpen(true);
      }
    })();
  }, [selectedIds, allData]);

  // Handle request submit
  const handleRequestSubmit = useCallback(async () => {
    try {
      setSubmitLoading(true);
      const items = (
        requestItems.length
          ? requestItems
          : allData.filter((m: any) => selectedIds.includes(Number(m.id)))
      )
        .map((m: any) => {
          const key = Number(m.id ?? m.resourceTypeId ?? m.resourceId ?? 0);
          const amount = Number(requestQty[key] ?? 0);
          const resourceTypeId = Number(m.resourceTypeId ?? m.id ?? 0);
          return amount > 0 && resourceTypeId
            ? { resourceTypeId, amount }
            : null;
        })
        .filter(Boolean) as Array<{
        resourceTypeId: number;
        amount: number;
      }>;

      const payload = {
        type: "REQUEST_MATERIAL" as const,
        sub: {
          sourceId: Number(requestSource) || 0,
          date: requestDate || undefined,
          comment: requestNote ?? "",
          items: items,
        },
      };

      const res = await api.post<{ data: number }>("/requisitions", payload);
      const requisitionId = res.data?.data ?? res.data;
      setRequestOpen(false);
      toastWithNode({
        title: "Заявка юборилди",
        description: (
          <RequisitionSuccessToastContent requisitionId={requisitionId} />
        ),
        variant: "success",
        duration: 6000,
      });
      setRequestItems([]);
      setRequestQty({});
      setRequestNote("");
      setRequestDate(getTodayDate());
      // Clear selection after successful submit
      setSelectedIds([]);
      setSelectAll(false);
    } catch (e: any) {
      console.error("❌ Submit requisition error", e);
      setRequestError(
        e?.response?.data?.message || e.message || "Юборишда хатолик",
      );
    } finally {
      setSubmitLoading(false);
    }
  }, [
    requestItems,
    requestQty,
    requestSource,
    requestDate,
    requestNote,
    allData,
    selectedIds,
    toastWithNode,
  ]);

  // Handle request dialog close
  const handleRequestDialogClose = useCallback((open: boolean) => {
    setRequestOpen(open);
    if (!open) {
      setRequestItems([]);
      setRequestQty({});
      setRequestNote("");
      setRequestDate(getTodayDate());
      setRequestSource("");
    }
  }, []);

  // Handle image upload
  const handleImageUpload = useCallback(async () => {
    if (!selectedImageRow || !imageFile) {
      toast.error("Xatolik", "Rasm tanlang");
      return;
    }

    const formData = new FormData();
    formData.append("image", imageFile);

    try {
      await api.put(
        `/images?type=ResourceTypeEntity&id=${selectedImageRow.resourceTypeId}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        },
      );
      toast.success("Muvaffaqiyatli", "Rasm yuklandi");
      setImageUploadDialogOpen(false);
      setImageFile(null);
      setSelectedImageRow(null);
      refetch();
    } catch (error: any) {
      console.error("Upload error:", error);
      toast.error(
        "Xatolik",
        error?.response?.data?.message ?? "Rasm yuklashda xatolik",
      );
    }
  }, [selectedImageRow, imageFile, toast, refetch]);

  // Handle image file select with validation
  const handleImageFileSelect = useCallback(
    (file: File | null) => {
      if (file) {
        if (file.size > 1024 * 1024) {
          toast.error("Xatolik", "Rasm hajmi 1MB dan katta bo'lmasligi kerak");
          return;
        }
        setImageFile(file);
      } else {
        setImageFile(null);
      }
    },
    [toast],
  );

  const isForeman = useMemo(
    () => user?.roles?.includes("FOREMAN") ?? false,
    [user?.roles],
  );

  return (
    <div className="w-full flex flex-col">
      {/* Filters */}
      <div ref={filtersRef} className="sticky top-0 z-10 bg-white">
        <ResourceFilterBar
          isForeman={isForeman}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Материалларни қидириш..."
          selectedBuilding={selectedBuilding}
          selectedCategory={selectedCategory}
          selectedUnit={selectedUnit}
          onBuildingChange={handleBuildingChange}
          onCategoryChange={handleCategoryChange}
          onUnitChange={handleUnitChange}
          buildingOptions={buildingOptions}
          categoryOptions={categoryOptionsForFilter}
          unitOptions={unitOptionsForFilter}
          onAddClick={handleStartAddNew}
          isAddingNew={isAddingNew}
          addButtonLabel="Материал қўшиш"
          canCreate={canCreate}
          selectedCount={selectedIds.length}
          onRequestClick={handleRequestButtonClick}
          onSettingsClick={() => setColumnVisibilityDialogOpen(true)}
          page={undefined}
          size={undefined}
          total={undefined}
          onPageChange={undefined}
          onSizeChange={undefined}
        />
      </div>

      {/* Error message */}
      {errors.submit && (
        <div className="flex-shrink-0 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {errors.submit}
        </div>
      )}

      {loading && allData.length === 0 ? (
        <MaterialsLoadingState />
      ) : (
        <>
          {error && (
            <div className="flex items-center justify-between bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-2">
              <span className="text-sm">{error}</span>
              <div className="flex gap-2">
                {allData.length > 0 && (
                  <button
                    onClick={retryLoadMore}
                    className="text-xs underline hover:no-underline"
                  >
                    Qayta urinish
                  </button>
                )}
                <button
                  onClick={refetch}
                  className="text-xs underline hover:no-underline"
                >
                  Qayta yuklash
                </button>
              </div>
            </div>
          )}
          {/* DataTable — scroll container ref observer uchun (infinite scroll) */}
          <div
            ref={scrollContainerRef}
            className="overflow-y-auto overflow-x-auto flex-shrink-0"
            style={{ height: tableHeight }}
          >
            <DataTable
              data={tableData}
              config={config}
              selectedRows={selectedIds}
              onSelectRow={handleSelectRow}
              onSelectAll={handleSelectAll}
              selectAll={selectAll}
              modifiedRows={modifiedRows}
              storageKey="materials-table-widths"
              visibleColumns={
                visibleColumns.length > 0 ? visibleColumns : undefined
              }
              columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              currentSorts={sorts}
            />
            {/* Loading more indicator and observer target - faqat scroll qilinganda */}
            {hasMore && !loading && allData.length > 0 && (
              <div
                ref={observerRef}
                className="flex items-center justify-center py-4 min-h-[60px]"
              >
                {loadingMore && (
                  <div className="flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin text-[#635bff]" />
                    <span className="text-sm text-gray-600">Юкланмоқда...</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer with total count */}
          {totalCount > 0 && (
            <div className="border-t border-gray-200 bg-white/80 backdrop-blur-sm px-6 py-4">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  Кўрсатилмоқда:{" "}
                  <span className="font-semibold text-gray-900">
                    {allData.length}
                  </span>{" "}
                  /{" "}
                  <span className="font-semibold text-gray-900">
                    {totalCount}
                  </span>
                </div>
                {!hasMore && allData.length > 0 && (
                  <div className="text-xs text-gray-500">
                    Барча маълумотлар кўрсатилди
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Column Visibility Dialog */}
          {visibleColumns.length > 0 && columnOrder.length > 0 && (
            <ColumnVisibilityDialog
              open={columnVisibilityDialogOpen}
              onOpenChange={setColumnVisibilityDialogOpen}
              columns={config.columns}
              visibleColumns={visibleColumns}
              columnOrder={columnOrder}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              storageKey="materials-table-columns"
            />
          )}
        </>
      )}

      {/* Request Dialog */}
      <ResourceRequestDialog
        open={requestOpen}
        onOpenChange={handleRequestDialogClose}
        title="Материал сўраш"
        description="Ҳар бир материал учун сўралган миқдорни киритинг."
        itemLabel="Материал"
        requestSource={requestSource}
        onSourceChange={handleSourceChange}
        buildingOptions={buildingOptions}
        requestItems={requestItems}
        requestQty={requestQty}
        onQtyChange={handleRequestQtyChange}
        requestLoading={requestLoading}
        requestError={requestError}
        requestNote={requestNote}
        onNoteChange={setRequestNote}
        requestDate={requestDate}
        onDateChange={setRequestDate}
        onSubmit={handleRequestSubmit}
        submitLoading={submitLoading}
        selectedCount={selectedIds.length}
      />

      {/* Delete Confirmation Dialog */}
      <MaterialDeleteDialog
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        material={selectedMaterial}
      />

      {/* Image Preview Dialog */}
      <ImagePreviewDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        imageUrl={imagePreviewUrl}
        alt="Материал расми"
        onDelete={handleImageDelete}
        onChangeImage={handlePreviewChangeImage}
        deleteLoading={imageDeleteLoading}
      />

      {/* Image Upload Dialog */}
      <ImageUploadDialog
        open={imageUploadDialogOpen}
        onOpenChange={handleImageUploadDialogOpenChange}
        imageFile={imageFile}
        onFileSelect={handleImageFileSelect}
        onUpload={handleImageUpload}
        resourceType="material"
      />

      <MaterialDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        mode={formMode}
        type="MATERIAL"
        initialValues={formInitialValues}
        categoryOptions={categoryOptions}
        unitOptions={unitOptions}
        onSubmit={handleSubmit}
        selectedMaterial={formMode === "edit" ? selectedMaterial : null}
        onDelete={
          formMode === "edit" && selectedMaterial
            ? () => {
                setFormDialogOpen(false);
                setIsDeleteDialogOpen(true);
              }
            : undefined
        }
      />
    </div>
  );
});

export default Materials;
