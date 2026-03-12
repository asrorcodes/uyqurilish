/**
 * Instrumentlar sahifasi: filtrlash, infinite scroll, inline qo‘shish/tahrirlash, o‘chirish,
 * rasm, favorit, resurs so‘rov dialogi. Ma’lumot useInstrumentsData, jadval useInstrumentTableConfig.
 */
import { useState, useMemo, useCallback, useRef, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { updateFavorite } from "@/features/resources/api/favoritesApi";
import { useCategories } from "@/hooks/common/useCategories";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import type {
  InstrumentCreateRequest,
  InstrumentItem,
  InstrumentUpdateRequest,
} from "../types/instrumentTypes";
import {
  instrumentCreate,
  instrumentUpdate,
  instrumentDelete,
} from "../api/instrumentapi";
import { InstrumentDeleteDialog } from "./Instrumentdeletedialog";
import { InstrumentsLoadingState } from "./InstrumentsLoadingState";
import { DataTable } from "@/components/common/DataTable";
import { api } from "@/shared/lib/axios";
import { useAppToast } from "@/components/common/Toast";
import { ColumnVisibilityDialog } from "@/components/common/ColumnVisibilityDialog";
import { useInstrumentColumns } from "../hooks/useInstrumentColumns";
import { useInstrumentTableConfig } from "../hooks/useInstrumentTableConfig";
import { useInstrumentsData } from "../hooks/useInstrumentsData";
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
} from "../../materials/components/MaterialDialog";
import { getResourceTypeById } from "@/features/resources/api/resourceBoardApi";
import { useToast } from "@/hooks/use-toast";
import { showRequisitionSuccessToast } from "@/components/common/RequisitionSuccessToastContent";

function getTodayDate() {
  const today = new Date();
  const year = today.getFullYear();
  const month = String(today.getMonth() + 1).padStart(2, "0");
  const day = String(today.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

const Instruments = () => {
  const toast = useAppToast();
  const { user } = useAuthStore();
  const { toast: toastWithNode } = useToast();


  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const data = useInstrumentsData({ scrollRootRef: scrollContainerRef });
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
  } = data;

  const { categoriesAll } = useCategories();
  const { buildings } = useUserBuildings();
  const { unit } = useUnits();

  const [canCreate, setCanCreate] = useState(false);
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newInstrument, setNewInstrument] = useState<InstrumentCreateRequest>({
    name: "",
    code: "",
    category: "",
    unit: "",
    type: "INSTRUMENT",
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] =
    useState<InstrumentCreateRequest | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedInstrument, setSelectedInstrument] =
    useState<InstrumentItem | null>(null);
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
  const [selectedImageRow, setSelectedImageRow] =
    useState<InstrumentItem | null>(null);
  const [imageDeleteLoading, setImageDeleteLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [formDialogOpen, setFormDialogOpen] = useState(false);
  const [formMode, setFormMode] = useState<"create" | "edit">("create");
  const [formInitialValues, setFormInitialValues] =
    useState<Partial<MaterialInitialValues>>();
  const [selectedMaterial, setSelectedMaterial] =
    useState<InstrumentItem | null>(null);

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

  const canCreateByRole = useMemo(
    () =>
      user?.roles?.some((r) => ["ADMIN", "WAREHOUSEMAN", "PTO"].includes(r)) ??
      false,
    [user?.roles],
  );
  useEffect(() => {
    setCanCreate(canCreateByRole);
  }, [canCreateByRole]);

  const tableData = useMemo(
    () =>
      isAddingNew
        ? ([
            {
              id: "new" as any,
              favorite: false,
              code: newInstrument.code,
              materialType: newInstrument.name,
              categoryName: "",
              unit: "",
              amount: 0,
              price: 0,
              moneyType: "",
              sourceName: "",
              createdAt: "",
              resourceTypeId: 0,
            } as unknown as InstrumentItem,
            ...allData,
          ] as InstrumentItem[])
        : allData,
    [isAddingNew, newInstrument.code, newInstrument.name, allData],
  );

  const createInstrument = useCallback(
    async (payload: InstrumentCreateRequest) => {
      try {
        await instrumentCreate(payload);
        refetch();
        return { success: true };
      } catch (err: any) {
        console.error("Create Error:", err);
        return { success: false, error: err.message };
      }
    },
    [refetch],
  );

  const updateInstrument = useCallback(
    async (id: number, payload: InstrumentCreateRequest) => {
      try {
        await instrumentUpdate(id, payload);
        refetch();
        return { success: true };
      } catch (err: any) {
        console.error("Update Error:", err);
        return { success: false, error: err.message };
      }
    },
    [refetch],
  );

  const deleteInstrument = useCallback(
    async (id: number) => {
      try {
        await instrumentDelete(id);
        refetch();
        return { success: true };
      } catch (err: any) {
        console.error("Delete Error:", err);
        return { success: false, error: err.message };
      }
    },
    [refetch],
  );

  const handleFavoriteToggle = useCallback(
    async (instrument: InstrumentItem) => {
      try {
        await updateFavorite(
          "ResourceTypeEntity",
          instrument.resourceTypeId,
          !Boolean(instrument.favorite),
        );
        refetch();
      } catch {}
    },
    [refetch],
  );

  // ======================================
  // IMAGE HANDLERS
  // ======================================
  const handleImageClick = useCallback((url: string, row: InstrumentItem) => {
    if (!url || url.trim() === "") return;
    setSelectedImageRow(row);
    setImagePreviewUrl(url);
    setImageModalOpen(true);
  }, []);

  const handleImageUploadClick = useCallback((row: InstrumentItem) => {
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
  const validate = useCallback((data: InstrumentCreateRequest): boolean => {
    const newErrors: Record<string, string> = {};

    if (!data.name.trim()) {
      newErrors.name = "Инструмент номи киритилиши шарт";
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

  // Yangi qator qo'shishni boshlash
  // const handleStartAddNew = useCallback(() => {
  //   setIsAddingNew(true);
  //   setEditingId(null);
  //   setNewInstrument({
  //     name: "",
  //     code: "",
  //     category: "",
  //     unit: "",
  //     type: "INSTRUMENT",
  //   });
  //   setErrors({});
  // }, []);

  // Yangi instrumentni saqlash
  const handleSaveNew = useCallback(async () => {
    if (!validate(newInstrument)) return;

    const result = await createInstrument(newInstrument);
    if (result.success) {
      setIsAddingNew(false);
      setNewInstrument({
        name: "",
        code: "",
        category: "",
        unit: "",
        type: "INSTRUMENT",
      });
      setErrors({});
      refetch();
    } else {
      setErrors({ submit: result.error || "Хатолик юз берди" });
    }
  }, [newInstrument, validate, createInstrument, refetch]);

  // Yangi instrumentni bekor qilish
  const handleCancelNew = useCallback(() => {
    setIsAddingNew(false);
    setNewInstrument({
      name: "",
      code: "",
      category: "",
      unit: "",
      type: "INSTRUMENT",
    });
    setErrors({});
  }, []);

  // Tahrirlashni boshlash
  // const handleStartEdit = useCallback((instrument: InstrumentItem) => {
  //   setEditingId(instrument.resourceTypeId);
  //   setEditingData({
  //     name: instrument.materialType,
  //     code: instrument.code,
  //     category: "",
  //     unit: instrument.unit || "",
  //     type: "INSTRUMENT",
  //   });
  //   setIsAddingNew(false);
  //   setErrors({});
  // }, []);

  // Tahrirlashni saqlash
  const handleSaveEdit = useCallback(
    async (id: number) => {
      if (!editingData || !validate(editingData)) return;

      const result = await updateInstrument(id, editingData);
      if (result.success) {
        setEditingId(null);
        setEditingData(null);
        setErrors({});
        refetch();
      } else {
        setErrors({ submit: result.error || "Хатолик юз берди" });
      }
    },
    [editingData, validate, updateInstrument, refetch],
  );

  // Tahrirlashni bekor qilish
  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setEditingData(null);
    setErrors({});
  }, []);

  // O'chirish
  const handleDeleteClick = useCallback((instrument: InstrumentItem) => {
    setSelectedInstrument(instrument);
    setIsDeleteDialogOpen(true);
  }, []);

  // const handleRowClick = useCallback(
  //   (row: InstrumentItem) => {
  //     if ((row as any).id === "new") return;
  //     const isEditing = editingId === (row as any).resourceTypeId;
  //     if (!isEditing && editingId === null) handleStartEdit(row);
  //   },
  //   [editingId, handleStartEdit]
  // );

  const handleOpenEdit = async (instrument: InstrumentItem) => {
    setSelectedMaterial(instrument);
    setFormMode("edit");
    try {
      const data = await getResourceTypeById(instrument.id);

      // id orqali categorydan name topamiz
      const categoryName =
        categoriesAll?.find((c: any) => c.id === data.category_id)?.name ?? "";

      setFormInitialValues({
        name: data.name,
        code: data.code,
        category: categoryName,
        unit: instrument.unit,
        comment: data.comment ?? "",
      });
    } catch (e) {
      toast.error("Хатолик", "Маълумот юклашда хатолик юз берди");
      return;
    }
    setFormDialogOpen(true);
  };

  const handleOpenCreate = () => {
    setFormMode("create");
    setFormInitialValues(undefined);
    setFormDialogOpen(true);
  };

  const config = useInstrumentTableConfig({
    user,
    canRequestResource: canCreate,
    editingId,
    editingData,
    setEditingData,
    newInstrument,
    setNewInstrument,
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
        const allIds = allData.map((m) => Number(m.id));
        setSelectedIds(allIds);
        setSelectAll(true);
      } else {
        setSelectedIds([]);
        setSelectAll(false);
      }
    },
    [allData],
  );

  // 1. COLUMNS - alohida useMemo
  // Column visibility and ordering
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useInstrumentColumns(config.columns);

  const handleDeleteConfirm = async () => {
    if (!selectedInstrument) return { success: false };
    const result = await deleteInstrument(selectedInstrument.resourceTypeId);
    if (result.success) refetch();
    return result;
  };

  const handleCloseDeleteDialog = () => {
    setIsDeleteDialogOpen(false);
    setSelectedInstrument(null);
  };

  // Handle request button click
  const handleRequestButtonClick = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    setRequestSource(selectedBuilding !== "all" ? selectedBuilding : "");
    // Build resourceTypeIds from selected rows
    const ids = allData
      .filter((item: any) => selectedIds.includes(Number(item.id)))
      .map((item: any) => Number(item.resourceTypeId))
      .filter((v: any) => !!v);

    if (!ids.length) {
      setRequestItems([]);
      setRequestQty({});
      setRequestError(null);
      setRequestLoading(false);
      setRequestDate(getTodayDate());
      setRequestOpen(true);
      return;
    }

    (async () => {
      try {
        setRequestLoading(true);
        setRequestError(null);
        setRequestItems([]);
        setRequestQty({});
        const qs = ids.map((id: number) => `resourceTypeIds=${id}`).join("&");
        const res = await api.get(`/resources/all/selections?${qs}`);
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
  }, [selectedBuilding, selectedIds, allData]);

  // Handle request submit
  const handleRequestSubmit = useCallback(async () => {
    try {
      setSubmitLoading(true);
      const sourceItems =
        requestItems.length > 0
          ? requestItems
          : allData.filter((item: any) =>
              selectedIds.includes(Number(item.id)),
            );

      const items = sourceItems
        .map((item: any) => {
          const key = Number(
            item.id ?? item.resourceTypeId ?? item.resourceId ?? 0,
          );
          const amount = Number(requestQty[key] ?? 0);
          const resourceTypeId = Number(item.resourceTypeId ?? item.id ?? 0);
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
          items,
        },
        path: "/resource-board/requests",
      };

      const res = await api.post<{ data: number }>("/requisitions", {
        ...payload,
        path: "/resource-board/requests",
      });
      showRequisitionSuccessToast(toastWithNode, res.data.data);
      setRequestOpen(false);
      setRequestItems([]);
      setRequestQty({});
      setRequestNote("");
      setRequestDate(getTodayDate());
      setRequestSource("");
      setSelectedIds([]);
      setSelectAll(false);
    } catch (e: any) {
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
  ]);

  // Handle request dialog close
  const handleRequestDialogClose = useCallback((open: boolean) => {
    setRequestOpen(open);
    if (!open) {
      setRequestItems([]);
      setRequestQty({});
      setRequestError(null);
      setRequestNote("");
      setRequestLoading(false);
      setSubmitLoading(false);
      setRequestSource("");
    }
  }, []);

  const handleSubmit = async (values: MaterialFormValues) => {
    if (formMode === "create") {
      const data: InstrumentCreateRequest = {
        name: values.name,
        code: values.code,
        category: values.category,
        unit: values.unit,
        type: "INSTRUMENT",
        ...(values.comment != null && values.comment !== ""
          ? { comment: values.comment }
          : {}),
      };
      const res = await createInstrument(data);
      if (res.success) {
        toast.success("Муваффақиятли", "Инструмент яратилди");
      } else {
        toast.error(
          "Хатолик",
          res.error ?? "Инструмент яратишда хатолик юз берди",
        );
      }
    } else {
      const data: InstrumentUpdateRequest = {
        name: values.name,
        code: values.code,
        category: values.category,
        unit: values.unit,
        type: "INSTRUMENT",
        ...(values.comment != null && values.comment !== ""
          ? { comment: values.comment }
          : {}),
      };
      const res = await updateInstrument(selectedMaterial?.id!, data);
      if (res.success) {
        toast.success("Муваффақиятли", "Инструмент янгиланди");
      } else {
        toast.error(
          "Хатолик",
          res.error ?? "Инструмент янгилашда хатолик юз берди",
        );
      }
    }
  };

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

  // ======================================
  // RENDER
  // ======================================
  const isForeman = user?.roles?.includes("FOREMAN") ?? false;
  const isPTO = user?.roles?.includes("PTO") ?? false;
  return (
    <div className="w-full flex flex-col">
      {/* Filters */}
      <div ref={filtersRef} className="sticky top-0 z-10 bg-white">
        <ResourceFilterBar
          isForeman={isForeman}
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          searchPlaceholder="Инструментларни қидириш..."
          selectedBuilding={selectedBuilding}
          selectedCategory={selectedCategory}
          selectedUnit={selectedUnit}
          onBuildingChange={handleBuildingChange}
          onCategoryChange={handleCategoryChange}
          onUnitChange={handleUnitChange}
          buildingOptions={buildingOptions}
          categoryOptions={categoryOptionsForFilter}
          unitOptions={unitOptionsForFilter}
          onAddClick={handleOpenCreate}
          isAddingNew={isAddingNew}
          addButtonLabel="Инструмент қўшиш"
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
        <InstrumentsLoadingState />
      ) : (
        <>
          {/* DataTable — scroll container ref infinite scroll uchun */}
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
              modifiedRows={editingId !== null ? [editingId] : []}
              storageKey="instruments-table-widths"
              visibleColumns={
                visibleColumns.length > 0 ? visibleColumns : undefined
              }
              fullWidth={isPTO}
              columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              currentSorts={sorts}
              rowClassName={(row: InstrumentItem) => {
                return (row as any).red
                  ? "bg-red-50 hover:bg-red-100 text-red-900"
                  : "";
              }}
            />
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
              storageKey="instruments-table-columns"
            />
          )}
        </>
      )}

      {/* Request Dialog */}
      <ResourceRequestDialog
        open={requestOpen}
        onOpenChange={handleRequestDialogClose}
        title="Инструмент сўраш"
        description="Танланган инструментлар учун сўралган миқдорларни киритинг."
        itemLabel="Инструмент"
        requestSource={requestSource}
        onSourceChange={setRequestSource}
        buildingOptions={buildingOptions}
        requestItems={requestItems}
        requestQty={requestQty}
        onQtyChange={(key, value) => {
          setRequestQty((prev) => ({ ...prev, [key]: value }));
        }}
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
      <InstrumentDeleteDialog
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        instrument={selectedInstrument}
      />

      {/* Image Preview Dialog */}
      <ImagePreviewDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        imageUrl={imagePreviewUrl}
        alt="Инструмент расми"
        onDelete={handleImageDelete}
        onChangeImage={handlePreviewChangeImage}
        deleteLoading={imageDeleteLoading}
      />

      {/* Image Upload Dialog */}
      <ImageUploadDialog
        open={imageUploadDialogOpen}
        onOpenChange={(open) => {
          setImageUploadDialogOpen(open);
          if (!open) {
            setImageFile(null);
            setSelectedImageRow(null);
          }
        }}
        imageFile={imageFile}
        onFileSelect={handleImageFileSelect}
        onUpload={handleImageUpload}
        resourceType="instrument"
      />

      <MaterialDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        mode={formMode}
        type="INSTRUMENT"
        initialValues={formInitialValues}
        categoryOptions={categoryOptionsForFilter}
        unitOptions={unitOptions}
        onSubmit={handleSubmit}
      />
    </div>
  );
};

export default Instruments;
