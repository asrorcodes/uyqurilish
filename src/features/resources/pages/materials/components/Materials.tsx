import {
  useState,
  useMemo,
  useCallback,
  useRef,
  useLayoutEffect,
  useEffect,
} from "react";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Trash2,
  X,
  Check,
  Star,
  Eye,
  Upload,
} from "lucide-react";
import { updateFavorite } from "@/features/resource-estimates/api/resourcesapi";
import { useCategories } from "@/hooks/common/useCategories";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useUnits } from "@/hooks/common/useUnits";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import type { MaterialCreateRequest, MaterialItem } from "../types/material";
import { useMaterials } from "../hooks/useMaterial";
import { MaterialDeleteDialog } from "./MaterialDeleteDialog";
import { DataTable } from "@/components/common/DataTable";
import { api } from "@/shared/lib/axios";
import { useAppToast } from "@/components/common/Toast";
import { ColumnVisibilityDialog } from "@/components/common/ColumnVisibilityDialog";
import { useMaterialColumns } from "../hooks/useMaterialColumns";
import { permissions } from "@/shared/common/permissionApi";
import { ResourceFilterBar } from "@/features/resources/components/ResourceFilterBar";
import { ResourceRequestDialog } from "@/features/resources/components/ResourceRequestDialog";
import { ImageUploadDialog } from "@/features/resources/components/ImageUploadDialog";
import { ImagePreviewDialog } from "@/features/resources/components/ImagePreviewDialog";

const Materials = () => {
  // ======================================
  // STATE MANAGEMENT
  // ======================================
  // Permission state
  const [canCreate, setCanCreate] = useState<boolean>(false);

  // Filter States (localStorage'da saqlanmaydi)
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearchQuery, setDebouncedSearchQuery] = useState("");
  const [selectedBuilding, setSelectedBuilding] = useState<string>("all");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedUnit, setSelectedUnit] = useState<string>("all");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Debounce search query - API so'rovlarni kamaytirish uchun
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearchQuery(searchQuery);
      setPage(0); // Reset to first page when search changes
    }, 500); // 500ms debounce delay

    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Sort States
  const [sorts, setSorts] = useState<
    Array<{ field: string; direction: "asc" | "desc" }>
  >([]);

  // Column visibility dialog
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  // Inline editing states
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newMaterial, setNewMaterial] = useState<MaterialCreateRequest>({
    name: "",
    code: "",
    category_id: 0,
    unit_id: 0,
  });
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<MaterialCreateRequest | null>(
    null
  );
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedMaterial, setSelectedMaterial] = useState<MaterialItem | null>(
    null
  );
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [requestSource, setRequestSource] = useState<string>("");
  const [requestNote, setRequestNote] = useState<string>("");
  const getTodayDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  };
  const [requestDate, setRequestDate] = useState<string>(getTodayDate());
  const [requestQty, setRequestQty] = useState<Record<number, number>>({});
  const [requestLoading, setRequestLoading] = useState(false);
  const [requestError, setRequestError] = useState<string | null>(null);
  const [requestItems, setRequestItems] = useState<any[]>([]);
  const [submitLoading, setSubmitLoading] = useState(false);

  // Image states
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");
  const [imageUploadDialogOpen, setImageUploadDialogOpen] = useState(false);
  const [selectedImageRow, setSelectedImageRow] = useState<MaterialItem | null>(
    null
  );
  const [imageFile, setImageFile] = useState<File | null>(null);

  // ======================================
  // HOOKS
  // ======================================
  const { categoriesAll } = useCategories();
  const { buildings } = useBuildings();
  const { unit } = useUnits();
  const toast = useAppToast();

  // Memoize filter options to prevent unnecessary re-renders
  const buildingOptions = useMemo(
    () =>
      buildings?.map((item: any) => ({
        id: item.id,
        name: item.name,
        value: item.id.toString(),
      })) || [],
    [buildings]
  );

  const categoryOptions = useMemo(
    () =>
      categoriesAll?.map((cat: any) => ({
        id: cat.id,
        name: cat.name,
        value: cat.id.toString(),
      })) || [],
    [categoriesAll]
  );

  const unitOptions = useMemo(
    () =>
      unit?.map((u: any) => ({
        id: u.id,
        name: u.code,
        code: u.code,
        value: u.id.toString(),
      })) || [],
    [unit]
  );

  // Load permissions for resourcerequest
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const res = await permissions();
        const list = res?.data || [];
        const item = list.find((p: any) => p?.name === "resourcerequest");
        setCanCreate(Boolean(item?.permission?.isCreate));
      } catch (e) {
        setCanCreate(false);
      }
    };
    loadPermissions();
  }, []);

  // Materials hook with filters
  const {
    materials,
    loading,
    metadata,
    createMaterial,
    updateMaterial,
    deleteMaterial,
    refetch,
  } = useMaterials({
    page,
    size,
    search: debouncedSearchQuery, // Use debounced search instead
    type: "MATERIAL",
    sourceId: selectedBuilding !== "all" ? Number(selectedBuilding) : undefined,
    workCategoryId:
      selectedCategory !== "all" ? Number(selectedCategory) : undefined,
    unitId: selectedUnit !== "all" ? Number(selectedUnit) : undefined,
    sorts: sorts.length > 0 ? sorts : undefined,
  });

  // DataTable uchun ko'rsatish ma'lumotlari (yangi qatorni ham ichiga qo'shamiz)
  const tableData = useMemo<MaterialItem[]>(() => {
    return isAddingNew
      ? ([
          {
            id: "new" as any,
            favorite: false,
            code: newMaterial.code,
            materialType: newMaterial.name,
            categoryName: "",
            unit: "",
            amount: 0,
            price: 0,
            moneyType: "",
            sourceName: "",
            createdAt: "",
            resourceTypeId: 0,
          } as unknown as MaterialItem,
          ...materials,
        ] as MaterialItem[])
      : materials;
  }, [isAddingNew, newMaterial.code, newMaterial.name, materials]);

  // ======================================
  // CRUD HANDLERS (config dan oldin yaratilishi kerak)
  // ======================================
  // Favorite toggle handler
  const handleFavoriteToggle = useCallback(
    async (material: MaterialItem) => {
      try {
        await updateFavorite(
          "ResourceTypeEntity",
          material.resourceTypeId,
          !Boolean(material.favorite)
        );
        await refetch();
      } catch (e) {
        // swallow
      }
    },
    [refetch]
  );

  // ======================================
  // IMAGE HANDLERS
  // ======================================
  const handleImageClick = useCallback((url: string) => {
    if (!url || url.trim() === "") {
      return;
    }
    setImagePreviewUrl(url);
    setImageModalOpen(true);
  }, []);

  const handleImageUploadClick = useCallback((row: MaterialItem) => {
    setSelectedImageRow(row);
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
    if (!data.category_id || data.category_id === 0) {
      newErrors.category_id = "Категория танланиши шарт";
    }
    if (!data.unit_id || data.unit_id === 0) {
      newErrors.unit_id = "Бирлик танланиши шарт";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  }, []);

  // Yangi qator qo'shishni boshlash
  const handleStartAddNew = useCallback(() => {
    setIsAddingNew(true);
    setEditingId(null);
    setNewMaterial({
      name: "",
      code: "",
      category_id: 0,
      unit_id: 0,
    });
    setErrors({});
  }, []);

  // Yangi materialni saqlash
  const handleSaveNew = useCallback(async () => {
    if (!validate(newMaterial)) return;

    const result = await createMaterial(newMaterial);
    if (result.success) {
      setIsAddingNew(false);
      setNewMaterial({ name: "", code: "", category_id: 0, unit_id: 0 });
      setErrors({});
    } else {
      setErrors({ submit: result.error || "Хатолик юз берди" });
    }
  }, [newMaterial, validate, createMaterial]);

  // Yangi materialni bekor qilish
  const handleCancelNew = useCallback(() => {
    setIsAddingNew(false);
    setNewMaterial({ name: "", code: "", category_id: 0, unit_id: 0 });
    setErrors({});
  }, []);

  // Tahrirlashni boshlash
  const handleStartEdit = useCallback((material: MaterialItem) => {
    setEditingId(material.resourceTypeId);
    setEditingData({
      name: material.materialType,
      code: material.code,
      category_id: material.categoryId,
      unit_id: material.unitId,
    });
    setIsAddingNew(false);
    setErrors({});
  }, []);

  // Tahrirlashni saqlash
  const handleSaveEdit = useCallback(
    async (id: number) => {
      if (!editingData || !validate(editingData)) return;

      const result = await updateMaterial(id, editingData);
      if (result.success) {
        setEditingId(null);
        setEditingData(null);
        setErrors({});
      } else {
        setErrors({ submit: result.error || "Хатолик юз берди" });
      }
    },
    [editingData, validate, updateMaterial]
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

  // Handle sort change
  const handleSortChange = useCallback(
    (newSorts: Array<{ field: string; direction: "asc" | "desc" }>) => {
      setSorts(newSorts);
      setPage(0); // Reset to first page when sorting changes
    },
    []
  );

  // Memoize row click handler
  const handleRowClick = useCallback(
    (row: MaterialItem) => {
      if ((row as any).id === ("new" as any)) return;
      const isEditing = editingId === (row as any).resourceTypeId;
      if (!isEditing && editingId === null) {
        handleStartEdit(row as any);
      }
    },
    [editingId, handleStartEdit]
  );

  // Memoize select handlers
  const handleSelectRow = useCallback(
    (id: number | string) => {
      if (id === ("new" as any)) return;
      setSelectedIds((prev) => {
        const exists = prev.includes(Number(id));
        const next = exists
          ? prev.filter((x) => x !== Number(id))
          : [...prev, Number(id)];
        setSelectAll(
          next.length > 0 && next.length === materials.length
        );
        return next;
      });
    },
    [materials.length]
  );

  const handleSelectAll = useCallback(
    (checked: boolean) => {
      if (checked) {
        const allIds = materials.map((m) => Number(m.id));
        setSelectedIds(allIds);
        setSelectAll(true);
      } else {
        setSelectedIds([]);
        setSelectAll(false);
      }
    },
    [materials]
  );

  const config: DataTableConfig<MaterialItem> = useMemo(
    () => ({
      columns: [
        {
          id: "favorite",
          label: "",
          accessor: "favorite" as any,
          width: 5,
          sortable: true,
          render: (_value, row) => (
            <div className="flex items-center justify-center">
              {(row as any).id === ("new" as any) ? null : (
                <Star
                  className={`w-4 h-4 cursor-pointer ${
                    row.favorite
                      ? "text-yellow-500 fill-yellow-500"
                      : "text-gray-400"
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFavoriteToggle(row as any);
                  }}
                />
              )}
            </div>
          ),
        },
        {
          id: "image",
          label: "Расм",
          accessor: "url" as any,
          width: 6,
          render: (url: string, row: MaterialItem) => {
            const hasImage = url && url.trim() !== "";
            return (
              <div className="flex items-center justify-center py-1">
                <div
                  className="w-[60px] h-[60px] border border-gray-300 rounded-md overflow-hidden cursor-pointer group relative bg-gray-50 flex items-center justify-center"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (hasImage) {
                      handleImageClick(url);
                    } else {
                      handleImageUploadClick(row);
                    }
                  }}
                >
                  {hasImage ? (
                    <>
                      <img
                        src={url}
                        alt="Rasm"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                        <Eye className="text-white" size={24} />
                      </div>
                    </>
                  ) : (
                    <>
                      <Upload className="text-gray-400" size={24} />
                      <div className="absolute inset-0 bg-gray-200 bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                        <Upload className="text-gray-600" size={24} />
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          },
        },
        {
          id: "code",
          label: "Код",
          accessor: "code",
          width: 10,
          sortable: true,
          render: (v, row) => {
            const isNew = (row as any).id === ("new" as any);
            const isEditing = editingId === (row as any).resourceTypeId;
            if (isNew) {
              return (
                <Input
                  value={newMaterial.code}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setNewMaterial({ ...newMaterial, code: e.target.value })
                  }
                  className={`h-8 ${errors.code ? "border-red-500" : ""}`}
                  placeholder="Код"
                />
              );
            }
            if (isEditing) {
              return (
                <Input
                  value={editingData?.code || ""}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setEditingData({ ...editingData!, code: e.target.value })
                  }
                  className={`h-8 ${errors.code ? "border-red-500" : ""}`}
                />
              );
            }
            return <div className="px-2 py-1">{v}</div>;
          },
        },
        {
          id: "materialType",
          label: "Материал номи",
          accessor: "materialType",
          width: 50,
          sortable: true,
          render: (v, row) => {
            const isNew = (row as any).id === ("new" as any);
            const isEditing = editingId === (row as any).resourceTypeId;
            if (isNew) {
              return (
                <Input
                  value={newMaterial.name}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setNewMaterial({ ...newMaterial, name: e.target.value })
                  }
                  className={`h-8 ${errors.name ? "border-red-500" : ""}`}
                  placeholder="Материал номи"
                />
              );
            }
            if (isEditing) {
              return (
                <Input
                  value={editingData?.name || ""}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setEditingData({ ...editingData!, name: e.target.value })
                  }
                  className={`h-8 ${errors.name ? "border-red-500" : ""}`}
                />
              );
            }
            return (
              <div className="px-2 py-1" title={v}>
                {String(v).slice(0, 30)}
                {String(v).length > 30 ? "..." : ""}
              </div>
            );
          },
        },
        {
          id: "categoryName",
          label: "Категория",
          accessor: "categoryName",
          width: 15,
          sortable: false,
          render: (_v, row) => {
            const isNew = (row as any).id === ("new" as any);
            const isEditing = editingId === (row as any).resourceTypeId;
            if (isNew) {
              return (
                <Select
                  value={newMaterial.category_id.toString()}
                  onValueChange={(value) =>
                    setNewMaterial({
                      ...newMaterial,
                      category_id: Number(value),
                    })
                  }
                >
                  <SelectTrigger
                    className={`h-8 ${
                      errors.category_id ? "border-red-500" : ""
                    }`}
                  >
                    <SelectValue placeholder="Танланг" />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOptions.map((cat) => (
                      <SelectItem key={cat.id} value={cat.value}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              );
            }
            if (isEditing) {
              return (
                <Select
                  value={editingData?.category_id.toString() || "0"}
                  onValueChange={(value) =>
                    setEditingData({
                      ...editingData!,
                      category_id: Number(value),
                    })
                  }
                >
                  <SelectTrigger
                    className={`h-8 ${
                      errors.category_id ? "border-red-500" : ""
                    }`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOptions.map((cat) => (
                      <SelectItem key={cat.id} value={cat.value}>
                        {cat.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              );
            }
            return <div className="px-2 py-1">{(row as any).categoryName}</div>;
          },
        },
        {
          id: "unit",
          label: "Бирлик",
          accessor: "unit",
          width: 10,
          sortable: false,
          render: (_v, row) => {
            const isNew = (row as any).id === ("new" as any);
            const isEditing = editingId === (row as any).resourceTypeId;
            if (isNew) {
              return (
                <Select
                  value={newMaterial.unit_id.toString()}
                  onValueChange={(value) =>
                    setNewMaterial({ ...newMaterial, unit_id: Number(value) })
                  }
                >
                  <SelectTrigger
                    className={`h-8 ${errors.unit_id ? "border-red-500" : ""}`}
                  >
                    <SelectValue placeholder="Танланг" />
                  </SelectTrigger>
                  <SelectContent>
                    {unitOptions.map((u) => (
                      <SelectItem key={u.id} value={u.value}>
                        {u.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              );
            }
            if (isEditing) {
              return (
                <Select
                  value={editingData?.unit_id.toString() || "0"}
                  onValueChange={(value) =>
                    setEditingData({ ...editingData!, unit_id: Number(value) })
                  }
                >
                  <SelectTrigger
                    className={`h-8 ${errors.unit_id ? "border-red-500" : ""}`}
                  >
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {unitOptions.map((u) => (
                      <SelectItem key={u.id} value={u.value}>
                        {u.code}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              );
            }
            return <div className="px-2 py-1">{(row as any).unit}</div>;
          },
        },
        {
          id: "amount",
          label: "Миқдор",
          accessor: "amount",
          width: 10,
          sortable: true,
          render: (v) => (
            <div className="px-2 py-1">{v.toLocaleString() || 0}</div>
          ),
        },
        {
          id: "price",
          label: "Нарх",
          accessor: "price",
          width: 10,
          sortable: true,
          render: (v) => (
            <div className="px-2 py-1">{v.toLocaleString() || 0}</div>
          ),
        },
        {
          id: "totalPrice",
          label: "Умумий нарх",
          accessor: "amount",
          width: 12,
          sortable: false,
          render: (_v, r) => (
            <div className="px-2 py-1">
              {(
                ((r as any).amount || 0) * ((r as any).price || 0)
              ).toLocaleString()}
            </div>
          ),
        },
        {
          id: "sourceName",
          label: "Манба",
          accessor: "sourceName",
          width: 15,
          sortable: false,
          render: (v) => <div className="px-2 py-1">{v}</div>,
        },
        {
          id: "createdAt",
          label: "Яратилган",
          accessor: "createdAt",
          width: 10,
          sortable: true,
          render: (v) => (
            <div className="px-2 py-1">
              {v && v !== "9999-12-31T00:00:00"
                ? new Date(v).toLocaleDateString("uz-UZ")
                : "-"}
            </div>
          ),
        },
      ],
      actions: [
        {
          label: "Сақлаш",
          icon: <Check className="w-4 h-4 text-green-600" />,
          onClick: () => handleSaveNew(),
          show: (row) => (row as any).id === ("new" as any),
          variant: "ghost",
        },
        {
          label: "Бекор қилиш",
          icon: <X className="w-4 h-4 text-red-600" />,
          onClick: () => handleCancelNew(),
          show: (row) => (row as any).id === ("new" as any),
          variant: "ghost",
        },
        {
          label: "Сақлаш",
          icon: <Check className="w-4 h-4 text-green-600" />,
          onClick: (row) => handleSaveEdit((row as any).resourceTypeId),
          show: (row) => editingId === (row as any).resourceTypeId,
          variant: "ghost",
        },
        {
          label: "Бекор қилиш",
          icon: <X className="w-4 h-4 text-red-600" />,
          onClick: () => handleCancelEdit(),
          show: (row) => editingId === (row as any).resourceTypeId,
          variant: "ghost",
        },
        {
          label: "Ўчириш",
          icon: <Trash2 className="w-4 h-4 text-red-600" />,
          onClick: (row) => handleDeleteClick(row as any),
          show: (row) =>
            editingId !== (row as any).resourceTypeId &&
            (row as any).id !== ("new" as any),
          variant: "destructive",
        },
      ],
      enableSelection: true,
      enablePagination: false,
      emptyMessage: "Ҳеч қандай материал топилмади",
      onSortChange: handleSortChange,
      onRowClick: handleRowClick,
    }),
    [
      handleSortChange,
      editingId,
      errors,
      newMaterial,
      editingData,
      categoriesAll,
      unit,
      handleFavoriteToggle,
      handleImageClick,
      handleImageUploadClick,
      handleSaveNew,
      handleCancelNew,
      handleSaveEdit,
      handleCancelEdit,
      handleDeleteClick,
      handleStartEdit,
      handleRowClick,
      categoryOptions,
      unitOptions,
    ]
  );

  // Column visibility and ordering
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useMaterialColumns(config.columns);

  // Refs for measuring filter height
  const filtersRef = useRef<HTMLDivElement>(null);
  const [tableHeight, setTableHeight] = useState<string>("calc(100vh)");

  // Calculate table height based on filter height
  useLayoutEffect(() => {
    const calculateHeight = () => {
      if (!filtersRef.current) {
        // If ref is not ready, use default calculation
        const defaultHeight = window.innerHeight - 250; // Approximate header + filter heights
        setTableHeight(`${Math.max(400, defaultHeight)}px`);
        return;
      }

      const headerHeight = 56; // MainLayout header height (approximately)
      const filtersHeight = filtersRef.current.offsetHeight;
      const padding = 32; // Total padding

      const availableHeight =
        window.innerHeight - headerHeight - filtersHeight - padding;
      setTableHeight(`${Math.max(400, availableHeight)}px`);
    };

    // Calculate after a short delay to ensure ref is ready
    const timeoutId = setTimeout(() => {
      calculateHeight();
    }, 0);

    // Observe window resize
    window.addEventListener("resize", calculateHeight);

    // Observe filters height changes using ResizeObserver
    const resizeObserver = new ResizeObserver(() => {
      calculateHeight();
    });

    // Use setTimeout to ensure ref is mounted before observing
    const observeTimeoutId = setTimeout(() => {
      if (filtersRef.current) {
        resizeObserver.observe(filtersRef.current);
      }
    }, 0);

    return () => {
      clearTimeout(timeoutId);
      clearTimeout(observeTimeoutId);
      window.removeEventListener("resize", calculateHeight);
      resizeObserver.disconnect();
    };
  }, []);

  const handleDeleteConfirm = async () => {
    if (!selectedMaterial) return { success: false };
    return await deleteMaterial(selectedMaterial.resourceTypeId);
  };

  const handleCloseDeleteDialog = () => {
    setIsDeleteDialogOpen(false);
    setSelectedMaterial(null);
  };

  // Handle request button click
  const handleRequestButtonClick = useCallback(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    // Build resourceTypeIds from selected rows
    const ids = materials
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
        const qs = ids
          .map((id: number) => `resourceTypeIds=${id}`)
          .join("&");
        const res = await api.get(
          `/resources/all/selections?${qs}`
        );
        const list = res?.data?.data ?? res?.data ?? [];
        setRequestItems(Array.isArray(list) ? list : []);
      } catch (e: any) {
        setRequestError(
          e?.response?.data?.message ||
            e.message ||
            "Юклашда хатолик"
        );
      } finally {
        setRequestLoading(false);
        setRequestDate(getTodayDate());
        setRequestOpen(true);
      }
    })();
  }, [selectedIds, materials]);

  // Handle request submit
  const handleRequestSubmit = useCallback(async () => {
    try {
      setSubmitLoading(true);
      const items = (
        requestItems.length
          ? requestItems
          : materials.filter((m: any) =>
              selectedIds.includes(Number(m.id))
            )
      )
        .map((m: any) => {
          const key = Number(
            m.id ?? m.resourceTypeId ?? m.resourceId ?? 0
          );
          const amount = Number(requestQty[key] ?? 0);
          const resourceTypeId = Number(
            m.resourceTypeId ?? m.id ?? 0
          );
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
      };

      await api.post("/requisitions", payload);
      console.log("✅ Submitted requisition", payload);
      setRequestOpen(false);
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
        e?.response?.data?.message ||
          e.message ||
          "Юборишда хатолик"
      );
    } finally {
      setSubmitLoading(false);
    }
  }, [requestItems, requestQty, requestSource, requestDate, requestNote, materials, selectedIds]);

  // Handle request dialog close
  const handleRequestDialogClose = useCallback((open: boolean) => {
    setRequestOpen(open);
    if (!open) {
      setRequestItems([]);
      setRequestQty({});
      setRequestNote("");
      setRequestDate(getTodayDate());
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
        }
      );
      toast.success("Muvaffaqiyatli", "Rasm yuklandi");
      setImageUploadDialogOpen(false);
      setImageFile(null);
      setSelectedImageRow(null);
      refetch();
    } catch (error: any) {
      console.error("Upload error:", error);
      const errorMessage =
        error?.response?.data?.message || "Rasm yuklashda xatolik";
      toast.error("Xatolik", errorMessage);
    }
  }, [selectedImageRow, imageFile, toast, refetch]);

  // Handle image file select with validation
  const handleImageFileSelect = useCallback((file: File | null) => {
    if (file) {
      if (file.size > 1024 * 1024) {
        toast.error("Xatolik", "Rasm hajmi 1MB dan katta bo'lmasligi kerak");
        return;
      }
      setImageFile(file);
    } else {
      setImageFile(null);
    }
  }, [toast]);

  const handleBuildingChange = useCallback((value: string) => {
    setSelectedBuilding(value);
    setPage(0);
  }, []);

  const handleCategoryChange = useCallback((value: string) => {
    setSelectedCategory(value);
    setPage(0);
  }, []);

  const handleUnitChange = useCallback((value: string) => {
    setSelectedUnit(value);
    setPage(0);
  }, []);

  // ======================================
  // IMPORT/EXPORT HANDLERS
  // ======================================
  // const handleImport = () => {
  //   // Import logikasi - file upload va API ga yuborish
  //   // TODO: Implement import functionality
  // };

  // const handleExport = () => {
  //   // Export logikasi - Excel yoki CSV formatda yuklab olish
  //   // TODO: Implement export functionality
  // };

  // ======================================
  // RENDER
  // ======================================
  return (
    <div className="w-full flex flex-col">
      {/* Filters */}
      <div ref={filtersRef}>
        <ResourceFilterBar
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
          categoryOptions={categoryOptions}
          unitOptions={unitOptions}
          onAddClick={handleStartAddNew}
          isAddingNew={isAddingNew}
          addButtonLabel="Материал қўшиш"
          canCreate={canCreate}
          selectedCount={selectedIds.length}
          onRequestClick={handleRequestButtonClick}
          onSettingsClick={() => setColumnVisibilityDialogOpen(true)}
          page={page}
          size={size}
          total={metadata?.total || 0}
          onPageChange={setPage}
          onSizeChange={setSize}
        />
      </div>

      {/* Error message */}
      {errors.submit && (
        <div className="flex-shrink-0 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {errors.submit}
        </div>
      )}

      {/* Loading */}
      {loading && materials.length === 0 ? (
        <div className="flex-shrink-0 w-full h-96 flex items-center justify-center">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Юкланмоқда...</p>
          </div>
        </div>
      ) : (
        <>
          {/* DataTable */}
          <div
            className="overflow-y-auto overflow-x-hidden flex-shrink-0"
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
              storageKey="materials-table-widths"
              visibleColumns={
                visibleColumns.length > 0 ? visibleColumns : undefined
              }
              columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
              onVisibleColumnsChange={onVisibleColumnsChange}
              onColumnOrderChange={onColumnOrderChange}
              currentSorts={sorts}
            />
          </div>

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
        alt="Material"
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
        resourceType="material"
      />
    </div>
  );
};

export default Materials;
