/**
 * Texnikalar sahifasi: filtrlash, infinite scroll, inline qo‘shish/tahrirlash, o‘chirish, rasm, favorit.
 * Ma’lumot useTechnologiesData, jadval useTechniqueTableConfig orqali.
 */
import { useState, useMemo, useCallback, useRef } from "react";
import { Loader2 } from "lucide-react";
import { updateFavorite } from "@/features/resources/api/favoritesApi";
import { useCategories } from "@/hooks/common/useCategories";
import { useUserBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import type {
  TechniqueCreateRequest,
  TechniqueItem,
  TechniqueUpdateRequest,
} from "../types/techniqueTypes";
import {
  techniqueCreate,
  techniqueUpdate,
  techniqueDelete,
} from "../api/techniqueapi";
import { DataTable } from "@/components/common/DataTable";
import { useAppToast } from "@/components/common/Toast";
import { api } from "@/shared/lib/axios";
import { ColumnVisibilityDialog } from "@/components/common/ColumnVisibilityDialog";
import { useTechniqueColumns } from "../hooks/useTechniqueColumns";
import { useTechniqueTableConfig } from "../hooks/useTechniqueTableConfig";
import { useTechnologiesData } from "../hooks/useTechnologiesData";
import { TechnologiesLoadingState } from "./TechnologiesLoadingState";
import { ResourceFilterBar } from "@/features/resources/components/ResourceFilterBar";
import { ImageUploadDialog } from "@/features/resources/components/ImageUploadDialog";
import { ImagePreviewDialog } from "@/features/resources/components/ImagePreviewDialog";
import { useDynamicHeight } from "@/hooks/useDynamicHeight";
import { MaterialDeleteDialog } from "../../materials/components/MaterialDeleteDialog";
import { useAuthStore } from "@/features/auth/store/useAuthStore";
import {
  MaterialDialog,
  type MaterialFormValues,
  type MaterialInitialValues,
} from "../../materials/components/MaterialDialog";
import { getResourceTypeById } from "@/features/resources/api/resourceBoardApi";

const Technologies = () => {
  const toast = useAppToast();
  const { user } = useAuthStore();

  // ========== Data (filters + infinite list) ==========
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const data = useTechnologiesData({ scrollRootRef: scrollContainerRef });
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

  const buildingOptions = useMemo(
    () =>
      buildings?.map((item: any) => ({
        id: item.id,
        name: item.name,
        value: item.id.toString(),
      })) ?? [],
    [buildings],
  );
  const categoryOptionsForSelect = useMemo(
    () =>
      categoriesAll?.map((cat: any) => ({
        id: cat.id,
        name: cat.name,
        value: cat.id.toString(),
        label: cat.name,
      })) ?? [],
    [categoriesAll],
  );
  const unitOptionsForSelect = useMemo(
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
    () =>
      unit?.map((u: any) => ({
        value: u.code,
        label: u.code,
      })) ?? [],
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

  // ========== Add / edit / delete / image state ==========
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newTechnique, setNewTechnique] = useState<TechniqueCreateRequest>({
    name: "",
    code: "",
    category: "",
    unit: "",
    type: "TECHNIQUE",
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<TechniqueCreateRequest | null>(
    null,
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState(false);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [imageUploadDialogOpen, setImageUploadDialogOpen] = useState(false);
  const [selectedImageRow, setSelectedImageRow] =
    useState<TechniqueItem | null>(null);
  const [imageDeleteLoading, setImageDeleteLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedMaterial, setSelectedMaterial] =
    useState<TechniqueItem | null>(null);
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

  const tableData = useMemo(
    () =>
      isAddingNew
        ? ([
            {
              id: "new" as any,
              favorite: false,
              code: newTechnique.code,
              materialType: newTechnique.name,
              categoryName: "",
              unit: "",
              amount: 0,
              price: 0,
              moneyType: "",
              sourceName: "",
              createdAt: "",
              resourceTypeId: 0,
            } as unknown as TechniqueItem,
            ...allData,
          ] as TechniqueItem[])
        : allData,
    [isAddingNew, newTechnique.code, newTechnique.name, allData],
  );

  const handleSubmit = async (values: MaterialFormValues) => {
    if (formMode === "create") {
      const data: TechniqueCreateRequest = {
        name: values.name,
        code: values.code,
        category: values.category,
        unit: values.unit,
        type: "TECHNIQUE",
      };
      const res = await createTechnique(data);
      if (res.success) {
        toast.success("Муваффақиятли", " Техника яратилди");
      } else {
        toast.error(
          "Хатолик",
          res.error ?? "Техника яратишда хатолик юз берди",
        );
      }
    } else {
      const data: TechniqueUpdateRequest = {
        name: values.name,
        code: values.code,
        category: values.category,
        unit: values.unit,
        type: "TECHNIQUE",
      };
      const res = await updateTechnique(selectedMaterial?.id!, data);
      if (res.success) {
        toast.success("Муваффақиятли", "Техника янгиланди");
      } else {
        toast.error(
          "Хатолик",
          res.error ?? "Техника янгилашда хатолик юз берди",
        );
      }
    }
  };

  const handleOpenEdit = async (instrument: TechniqueItem) => {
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

  const createTechnique = useCallback(
    async (payload: TechniqueCreateRequest) => {
      try {
        await techniqueCreate(payload);
        refetch();
        return { success: true };
      } catch (err: any) {
        console.error("Create Error:", err);
        return { success: false, error: err.message };
      }
    },
    [refetch],
  );

  const updateTechnique = useCallback(
    async (id: number, payload: TechniqueCreateRequest) => {
      try {
        await techniqueUpdate(id, payload as any);
        refetch();
        return { success: true };
      } catch (err: any) {
        console.error("Update Error:", err);
        return { success: false, error: err.message };
      }
    },
    [refetch],
  );

  const deleteTechnique = useCallback(
    async (id: number) => {
      try {
        await techniqueDelete(id);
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
    async (item: TechniqueItem) => {
      try {
        await updateFavorite(
          "ResourceTypeEntity",
          item.resourceTypeId,
          !Boolean(item.favorite),
        );
        refetch();
      } catch {}
    },
    [refetch],
  );

  // ========== Image handlers ==========
  const handleImageClick = useCallback((url: string, row: TechniqueItem) => {
    if (!url || url.trim() === "") return;
    setSelectedImageRow(row);
    setImagePreviewUrl(url);
    setImageModalOpen(true);
  }, []);

  const handleImageUploadClick = useCallback((row: TechniqueItem) => {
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

  const validate = useCallback((data: TechniqueCreateRequest): boolean => {
    const newErrors: Record<string, string> = {};
    if (!data.name.trim()) newErrors.name = "Техника номи киритилиши шарт";
    if (!data.code.trim()) newErrors.code = "Код киритилиши шарт";
    if (!data.category || !data.category.trim())
      newErrors.category = "Категория танланиши шарт";
    if (!data.unit || !data.unit.trim())
      newErrors.unit = "Бирлик танланиши шарт";
    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, []);

  // const handleStartAddNew = useCallback(() => {
  //   setIsAddingNew(true);
  //   setEditingId(null);
  //   setNewTechnique({
  //     name: "",
  //     code: "",
  //     category: "",
  //     unit: "",
  //     type: "TECHNIQUE",
  //   });
  //   setErrors({});
  // }, []);

  const handleSaveNew = useCallback(async () => {
    if (!validate(newTechnique)) return;
    const result = await createTechnique(newTechnique);
    if (result.success) {
      setIsAddingNew(false);
      setNewTechnique({
        name: "",
        code: "",
        category: "",
        unit: "",
        type: "TECHNIQUE",
      });
      setErrors({});
    } else {
      setErrors({ submit: result.error || "Хатолик юз берди" });
    }
  }, [newTechnique, validate, createTechnique]);

  const handleCancelNew = useCallback(() => {
    setIsAddingNew(false);
    setNewTechnique({
      name: "",
      code: "",
      category: "",
      unit: "",
      type: "TECHNIQUE",
    });
    setErrors({});
  }, []);

  // const handleStartEdit = useCallback((item: TechniqueItem) => {
  //   setEditingId(item.resourceTypeId);
  //   setEditingData({
  //     name: item.materialType,
  //     code: item.code,
  //     category: "",
  //     unit: item.unit || "",
  //     type: "TECHNIQUE",
  //   });
  //   setIsAddingNew(false);
  //   setErrors({});
  // }, []);

  const handleSaveEdit = useCallback(
    async (id: number) => {
      if (!editingData || !validate(editingData)) return;
      const result = await updateTechnique(id, editingData);
      if (result.success) {
        setEditingId(null);
        setEditingData(null);
        setErrors({});
      } else {
        setErrors({ submit: result.error || "Хатолик юz berdi" });
      }
    },
    [editingData, validate, updateTechnique],
  );

  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setEditingData(null);
    setErrors({});
  }, []);

  const handleDeleteClick = useCallback((item: TechniqueItem) => {
    setSelectedMaterial(item);
    setIsDeleteDialogOpen(true);
  }, []);

  const handleDeleteConfirm = async () => {
    if (!selectedMaterial) return { success: false };
    return await deleteTechnique(selectedMaterial.resourceTypeId);
  };

  const handleCloseDeleteDialog = () => {
    setIsDeleteDialogOpen(false);
    setSelectedMaterial(null);
  };

  // const handleRowClick = useCallback(
  //   (row: TechniqueItem) => {
  //     if ((row as any).id === "new") return;
  //     const isEditing = editingId === (row as any).resourceTypeId;
  //     if (!isEditing && editingId === null) handleStartEdit(row);
  //   },
  //   [editingId, handleStartEdit],
  // );

  const config = useTechniqueTableConfig({
    user,
    canRequestResource: false,
    editingId,
    editingData,
    setEditingData,
    newTechnique,
    setNewTechnique,
    errors,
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

  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useTechniqueColumns(config.columns);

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
        { headers: { "Content-Type": "multipart/form-data" } },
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
          searchPlaceholder="Технологияларни қидириш..."
          selectedBuilding={selectedBuilding}
          selectedCategory={selectedCategory}
          selectedUnit={selectedUnit}
          onBuildingChange={handleBuildingChange}
          onCategoryChange={handleCategoryChange}
          onUnitChange={handleUnitChange}
          buildingOptions={buildingOptions}
          categoryOptions={categoryOptionsForSelect}
          unitOptions={unitOptionsForSelect}
          onAddClick={handleOpenCreate}
          isAddingNew={isAddingNew}
          addButtonLabel="Техника қўшиш"
          canCreate={false}
          selectedCount={selectedIds.length}
          onRequestClick={() => {}}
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
        <TechnologiesLoadingState />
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
              storageKey="technologies-table-widths"
              visibleColumns={
                visibleColumns.length > 0 ? visibleColumns : undefined
              }
              fullWidth={isPTO}
              columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              currentSorts={sorts}
              rowClassName={(row: TechniqueItem) => {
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
              storageKey="technologies-table-columns"
            />
          )}
        </>
      )}

      {/* Image Preview Dialog */}
      <ImagePreviewDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        imageUrl={imagePreviewUrl}
        alt="Техника расми"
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
        resourceType="technique"
      />

      {/* Delete Confirmation Dialog */}
      <MaterialDeleteDialog
        type="TECHNIQUE"
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        material={selectedMaterial}
      />

      <MaterialDialog
        open={formDialogOpen}
        onOpenChange={setFormDialogOpen}
        mode={formMode}
        type="TECHNIQUE"
        initialValues={formInitialValues}
        categoryOptions={categoryOptions}
        unitOptions={unitOptions}
        onSubmit={handleSubmit}
      />
    </div>
  );
};

export default Technologies;
