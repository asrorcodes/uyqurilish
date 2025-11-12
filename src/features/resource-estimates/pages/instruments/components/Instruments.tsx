import { useState, useEffect, useMemo } from "react";
import { Trash2, X, Check, Search, Star, Package } from "lucide-react";
import { useUnits } from "@/hooks/common/useUnits";
import { DataTable } from "@/components/common/DataTable";
import type { ResourceEstimateCreateRequest, ResourceEstimateItem } from "@/features/resource-estimates/types/resourcestimateTypes";
import { useResourceEstimates } from "@/features/resource-estimates/hooks/useResourcestimate";
import type { DataTableAction, DataTableColumn } from "@/components/common/DataTable/types";
import { ResourceDeleteDialog } from "@/features/resource-estimates/components/Resourcedeletedialog";
import { updateFavorite } from "@/features/resource-estimates/api/resourcesapi";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import { api } from "@/shared/lib/axios";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";
import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import useResourceImageColumn from "@/features/resource-estimates/hooks/useResourceImageColumn";

const Instruments = () => {
  // Filter States
  // localStorage dan filterlarni yuklash (faqat bir marta component mount bo'lganda)
  const getInitialFilters = (): {
    searchQuery: string;
    filterBuildingId: string | null;
    filterSectionId: string | null;
    page: number;
    size: number;
  } => {
    try {
      const saved = localStorage.getItem("resource-estimates-instruments-page-filters");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          searchQuery: parsed.searchQuery || "",
          filterBuildingId: parsed.filterBuildingId || null,
          filterSectionId: parsed.filterSectionId || null,
          page: parsed.page ? Number(parsed.page) : 0,
          size: parsed.size ? Number(parsed.size) : 10,
        };
      }
    } catch (error) {
      console.error("Filterlarni yuklashda xatolik:", error);
    }
    // Fallback to old localStorage for size if exists
    const oldSize = localStorage.getItem("resource-estimates-instruments:pageSize");
    return {
      searchQuery: "",
      filterBuildingId: null,
      filterSectionId: null,
      page: 0,
      size: oldSize ? Number(oldSize) : 10,
    };
  };

  // Bir marta localStorage dan yuklash
  const initialFilters = getInitialFilters();
  const [page, setPage] = useState(initialFilters.page);
  const [size, setSize] = useState(initialFilters.size);
  const [searchQuery, setSearchQuery] = useState(initialFilters.searchQuery);
  const [filterBuildingId, setFilterBuildingId] = useState<string | null>(initialFilters.filterBuildingId);
  const [filterSectionId, setFilterSectionId] = useState<string | null>(initialFilters.filterSectionId);

  // Filterlarni localStorage ga saqlash
  useEffect(() => {
    try {
      const filtersToSave = {
        searchQuery,
        filterBuildingId,
        filterSectionId,
        page,
        size,
      };
      localStorage.setItem("resource-estimates-instruments-page-filters", JSON.stringify(filtersToSave));
      // Eski localStorage key ni ham saqlash (backward compatibility)
      localStorage.setItem("resource-estimates-instruments:pageSize", size.toString());
    } catch (error) {
      console.error("Filterlarni saqlashda xatolik:", error);
    }
  }, [searchQuery, filterBuildingId, filterSectionId, page, size]);

  // Inline editing states
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<ResourceEstimateCreateRequest | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<ResourceEstimateItem | null>(null);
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

  // Hooks
  const { unit } = useUnits();
  const { buildings } = useBuildings();
  const { buildingSection: buildingSections } = useBuildingSection();

  // Resources hook - type=INSTRUMENT
  const {
    resources,
    totalAmount,
    moneyType,
    updateResource,
    deleteResource,
    metadata,
    refetch,
  } = useResourceEstimates({
    page,
    size,
    type: "INSTRUMENT",
    search: searchQuery,
    buildingId: filterBuildingId ? Number(filterBuildingId) : undefined,
    sectionId: filterSectionId ? Number(filterSectionId) : undefined,
  });

  const totalItems = metadata.total || resources.length;
  const totalPages = totalItems ? Math.ceil(totalItems / size) : 1;
  const currentPage = Math.min(page, totalPages - 1);

  const ALL_BUILDINGS_VALUE = "all";
  const ALL_SECTIONS_VALUE = "all";

  const filteredSections = useMemo(() => {
    if (!buildingSections) return [];
    if (!filterBuildingId) return buildingSections;
    return buildingSections.filter(
      (section) => section.buildingId === Number(filterBuildingId)
    );
  }, [buildingSections, filterBuildingId]);

  const { renderCell: renderImageCell, ImageModals } = useResourceImageColumn<ResourceEstimateItem>({
    onUploaded: refetch,
  });

  // ======================================
  // TABLE CONFIGURATION
  // ======================================

  const columns: DataTableColumn<ResourceEstimateItem>[] = [
    {
      id: "favorite",
      label: "",
      accessor: "favorite" as keyof ResourceEstimateItem,
      width: 3,
      render: (_value, row) => (
        <div className="flex items-center justify-center">
          <Star 
          className={`w-4 h-4 cursor-pointer ${
            row.favorite ? "text-yellow-500 fill-yellow-500" : "text-gray-400"
          }`}
          onClick={(e) => {
            e.stopPropagation();
            handleFavoriteToggle(row);
          }}
        />
        </div>
      ),
    },
    {
      id: "image",
      label: "Расм",
      accessor: "url",
      width: 6,
      render: (value, row) => renderImageCell(value, row),
    },
    {
      id: "code",
      label: "Код",
      accessor: "code",
      width: 5,
      render: (value, row) => {
        const isEditing = editingId === row.resourceTypeId;
        return isEditing ? (
          <Input
            value={editingData?.code || ""}
            onChange={(e) =>
              setEditingData({
                ...editingData!,
                code: e.target.value,
              })
            }
            className={`h-8 ${errors.code ? "border-red-500" : ""}`}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <div className="px-2 py-1" title={value}>{value}</div>
        );
      },
    },
    {
      id: "name",
      label: "Инструмент номи",
      accessor: "name",
      width: 30,
      render: (value, row) => {
        const isEditing = editingId === row.resourceTypeId;
        return isEditing ? (
          <Input
            value={editingData?.name || ""}
            onChange={(e) =>
              setEditingData({
                ...editingData!,
                name: e.target.value,
              })
            }
            className={`h-8 ${errors.name ? "border-red-500" : ""}`}
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <div className="px-2 py-1" title={value}>{value.slice(0, 30)}{value.length > 30 ? "..." : ""}</div>
        );
      },
    },
    {
      id: "unit",
      label: "Бирлик",
      accessor: "unit",
      width: 10,
      render: (value, row) => {
        const isEditing = editingId === row.resourceTypeId;
        return isEditing ? (
          <Select
            value={editingData?.unit_id.toString() || "0"}
            onValueChange={(val) =>
              setEditingData({
                ...editingData!,
                unit_id: Number(val),
              })
            }
          >
            <SelectTrigger className={`h-8 ${errors.unit_id ? "border-red-500" : ""}`} onClick={(e) => e.stopPropagation()}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {unit?.map((u: any) => (
                <SelectItem key={u.id} value={u.id.toString()}>
                  {u.code}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        ) : (
          <div className="px-2 py-1">{value}</div>
        );
      },
    },
    {
      id: "amount",
      label: "Миқдор",
      accessor: "amount",
      width: 10,
      render: (value) => <div className="px-2 py-1">{value?.toLocaleString() || 0}</div>,
    },
    {
      id: "price",
      label: "Нарх",
      accessor: "price",
      width: 15,
      render: (value) => <div className="px-2 py-1">{value?.toLocaleString() || 0}</div>,
    },
    {
      id: "total",
      label: "Жами",
      accessor: "amount",
      width: 15,
      render: (_, row) => {
        const total = (row.amount || 0) * (row.price || 0);
        return <div className="px-2 py-1 font-semibold">{total.toLocaleString()}</div>;
      },
    },
  ];

  const actions: DataTableAction<ResourceEstimateItem>[] = [
    {
      label: "Сақлаш",
      icon: <Check className="w-4 h-4 text-green-600" />,
      onClick: (row) => handleSaveEdit(row.resourceTypeId),
      variant: "ghost",
      show: (row) => editingId === row.resourceTypeId,
    },
    {
      label: "Бекор қилиш",
      icon: <X className="w-4 h-4 text-red-600" />,
      onClick: () => handleCancelEdit(),
      variant: "ghost",
      show: (row) => editingId === row.resourceTypeId,
    },
    {
      label: "Ўчириш",
      icon: <Trash2 className="w-4 h-4 text-red-600" />,
      onClick: (row) => handleDeleteClick(row),
      variant: "destructive",
      show: (row) => editingId !== row.resourceTypeId,
    },
  ];

  // ======================================
  // CRUD HANDLERS
  // ======================================

  // Favorite toggle handler
  const handleFavoriteToggle = async (resource: ResourceEstimateItem) => {
    try {
      await updateFavorite("RequiredResourceEntity", resource.resourceTypeId, !resource.favorite);
      // TODO: Update local state or refetch data
      console.log(`Favorite toggled for resource ${resource.resourceTypeId}`);
    } catch (error) {
      console.error("Error toggling favorite:", error);
    }
  };

  // Validatsiya
  const validate = (data: ResourceEstimateCreateRequest): boolean => {
    const newErrors: Record<string, string> = {};

    if (!data.name.trim()) {
      newErrors.name = "Инструмент номи киритилиши шарт";
    }
    if (!data.code.trim()) {
      newErrors.code = "Код киритилиши шарт";
    }
    // category_id API dan kelmaydi, shuning uchun validatsiya qilmaymiz
    if (!data.unit_id || data.unit_id === 0) {
      newErrors.unit_id = "Бирлик танланиши шарт";
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  // Tahrirlashni boshlash
  const handleStartEdit = (resource: ResourceEstimateItem) => {
    setEditingId(resource.resourceTypeId);
    setEditingData({
      name: resource.name,
      code: resource.code,
      category_id: 0, // API dan category_id kelmaydi
      unit_id: resource.unitId,
    });
    setErrors({});
  };

  // Tahrirlashni saqlash
  const handleSaveEdit = async (id: number) => {
    console.log('Save clicked, editingData:', editingData);
    
    if (!editingData) {
      console.log('No editing data');
      return;
    }
    
    const isValid = validate(editingData);
    console.log('Validation result:', isValid, 'Errors:', errors);
    
    if (!isValid) {
      console.log('Validation failed, stopping');
      return;
    }

    console.log('Sending update request with:', editingData);
    const result = await updateResource(id, editingData);
    console.log('Update result:', result);
    
    if (result.success) {
      setEditingId(null);
      setEditingData(null);
      setErrors({});
    } else {
      setErrors({ submit: result.error || "Xatolik yuz berdi" });
    }
  };

  // Tahrirlashni bekor qilish
  const handleCancelEdit = () => {
    setEditingId(null);
    setEditingData(null);
    setErrors({});
  };

  // O'chirish
  const handleDeleteClick = (resource: ResourceEstimateItem) => {
    setSelectedResource(resource);
    setIsDeleteDialogOpen(true);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedResource) return { success: false };
    return await deleteResource(selectedResource.resourceTypeId);
  };

  const handleCloseDeleteDialog = () => {
    setIsDeleteDialogOpen(false);
    setSelectedResource(null);
  };

  return (
    <div>
      {/* Search va Summary - Yonma-yon */}
      <div className="flex gap-3 mb-3">
        {/* Search Input */}
        <div className="flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <Input
              type="text"
              placeholder="Қидирув..."
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setPage(0);
              }}
              className="pl-10 h-[42px]"
            />
          </div>
        </div>

        {/* Building Filter */}
        <div className="w-[100px]">
          <Select
            value={filterBuildingId ?? ALL_BUILDINGS_VALUE}
            onValueChange={(val) => {
              setPage(0);
              setFilterSectionId(null);
              if (val === ALL_BUILDINGS_VALUE) {
                setFilterBuildingId(null);
                return;
              }
              setFilterBuildingId(val);
            }}
          >
            <SelectTrigger className="h-[42px]">
              <SelectValue placeholder="Бино" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_BUILDINGS_VALUE}>Бино</SelectItem>
              {buildings?.map((building: any) => (
                <SelectItem key={building.id} value={building.id.toString()}>
                  {building.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Section Filter */}
        <div className="w-[100px]">
          <Select
            value={filterSectionId ?? ALL_SECTIONS_VALUE}
            onValueChange={(val) => {
              setPage(0);
              if (val === ALL_SECTIONS_VALUE) {
                setFilterSectionId(null);
                return;
              }
              setFilterSectionId(val);
            }}
            disabled={!filteredSections.length}
          >
            <SelectTrigger className="h-[42px]">
              <SelectValue placeholder="Бўлим" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_SECTIONS_VALUE}>Бўлим</SelectItem>
              {filteredSections.map((section) => (
                <SelectItem key={section.id} value={section.id.toString()}>
                  {section.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {/* Size Selector */}
        <div className="flex items-center gap-2">
          <label className="text-sm text-gray-700 whitespace-nowrap">Саҳифада:</label>
          <Select
            value={size.toString()}
            onValueChange={(val) => {
              setSize(Number(val));
              setPage(0);
            }}
          >
            <SelectTrigger className="w-[100px] h-[42px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {[10, 20, 50, 100, 200, 300, 400, 500, 1000, 5000].map((option) => (
                <SelectItem key={option} value={String(option)}>
                  {option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="icon"
            onClick={() => setPage((prev) => Math.max(0, prev - 1))}
            disabled={currentPage === 0}
            className="h-9 w-9"
          >
            ‹
          </Button>
          <span className="text-sm font-medium text-gray-700">
            {totalPages === 0 ? 0 : currentPage + 1}/{Math.max(totalPages, 1)}
          </span>
          <Button
            variant="outline"
            size="icon"
            onClick={() => setPage((prev) => prev + 1)}
            disabled={totalItems === 0 || currentPage >= totalPages - 1}
            className="h-9 w-9"
          >
            ›
          </Button>
          <span className="text-sm text-gray-600">
            {totalItems === 0
              ? "0 / 0"
              : `${currentPage * size + 1}-${Math.min(
                  (currentPage + 1) * size,
                  totalItems
                )} / ${totalItems}`}
          </span>
        </div>

        {/* Summary */}
        <div className="bg-purple-50 border border-purple-200 px-4 py-2 rounded-md flex items-center gap-4 min-w-[300px]">
          <h3 className="text-sm font-medium text-gray-700 whitespace-nowrap">Инструментлар жами сумма:</h3>
          <p className="text-lg font-bold text-purple-600 whitespace-nowrap">
            {totalAmount.toLocaleString()} {moneyType}
          </p>
        </div>

        <Button
          className={`flex items-center gap-2 justify-center ${
            selectedIds.length > 0
              ? "bg-orange-500 hover:bg-orange-600 text-white"
              : "bg-gray-200 text-gray-600"
          }`}
          disabled={selectedIds.length === 0}
          onClick={() => {
            (document.activeElement as HTMLElement | null)?.blur();
            setRequestSource(buildings?.[0]?.id ? String(buildings[0].id) : "");
            const ids = resources
              .filter((item: any) => selectedIds.includes(Number(item.id)))
              .map((item: any) => Number(item.resourceTypeId))
              .filter((id: number) => !!id);

            // Tanlangan resurslarning amount qiymatlarini olish
            const selectedResources = resources.filter((item: any) => selectedIds.includes(Number(item.id)));
            const initialQty: Record<number, number> = {};
            selectedResources.forEach((item: any) => {
              const resourceTypeId = Number(item.resourceTypeId);
              if (resourceTypeId) {
                const amount = Number(item.amount) || 0;
                initialQty[resourceTypeId] = amount;
              }
            });

            if (!ids.length) {
              setRequestItems([]);
              setRequestQty(initialQty);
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
                const qs = ids.map((id: number) => `resourceTypeIds=${id}`).join("&");
                const res = await api.get(`/resources/all/selections?${qs}`);
                const list = res?.data?.data ?? res?.data ?? [];
                const items = Array.isArray(list) ? list : [];
                setRequestItems(items);
                
                // API dan kelgan ma'lumotlar bilan amount qiymatlarini birlashtirish
                const mergedQty: Record<number, number> = { ...initialQty };
                items.forEach((item: any) => {
                  const key = Number(item.id ?? item.resourceTypeId ?? item.resourceId ?? 0);
                  // Agar initialQty da mavjud bo'lsa, uni saqlash, aks holda 0
                  if (!(key in mergedQty)) {
                    mergedQty[key] = 0;
                  }
                });
                setRequestQty(mergedQty);
              } catch (e: any) {
                setRequestError(e?.response?.data?.message || e.message || "Юклашда хатолик");
                setRequestQty(initialQty);
              } finally {
                setRequestLoading(false);
                setRequestDate(getTodayDate());
                setRequestOpen(true);
              }
            })();
          }}
        >
          <Package className="w-4 h-4" /> Resurs so'rash ({selectedIds.length})
        </Button>
      </div>

      {/* Tanlanganlar hisoblagichi */}
      {selectedIds.length > 0 && (
        <div className="bg-purple-50 border border-purple-200 px-3 py-2 rounded-md text-sm text-purple-700">
          Танланган: {selectedIds.length} та
        </div>
      )}

      {/* Error messages */}
      {(errors.submit || errors.name || errors.code || errors.unit_id) && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded mb-4">
          {errors.submit && <div>{errors.submit}</div>}
          {errors.name && <div>• {errors.name}</div>}
          {errors.code && <div>• {errors.code}</div>}
          {errors.unit_id && <div>• {errors.unit_id}</div>}
        </div>
      )}

      {/* DataTable with Inline Editing */}
      <DataTable
        data={resources}
        config={{
          columns,
          actions,
          enablePagination: false,
          enableSelection: true,
          emptyMessage: "Ҳеч қандай инструмент топилмади",
          onRowClick: (row) => {
            if (editingId !== row.resourceTypeId && editingId === null) {
              handleStartEdit(row);
            }
          },
        }}
        selectedRows={selectedIds}
        onSelectRow={(id) => {
          setSelectedIds((prev) => {
            const exists = prev.includes(Number(id));
            const next = exists ? prev.filter((x) => x !== Number(id)) : [...prev, Number(id)];
            setSelectAll(next.length > 0 && next.length === resources.length);
            return next;
          });
        }}
        onSelectAll={(checked) => {
          if (checked) {
            const allIds = resources.map((r) => Number(r.id));
            setSelectedIds(allIds);
            setSelectAll(true);
          } else {
            setSelectedIds([]);
            setSelectAll(false);
          }
        }}
        selectAll={selectAll}
        modifiedRows={editingId !== null ? [editingId] : []}
      />

      <ImageModals />

      <AlertDialog
        open={requestOpen}
        onOpenChange={(open) => {
          setRequestOpen(open);
          if (!open) {
            setRequestItems([]);
            setRequestQty({});
            setRequestError(null);
            setRequestNote("");
            setRequestLoading(false);
            setSubmitLoading(false);
          }
        }}
      >
        <AlertDialogContent className="max-w-3xl overflow-y-auto max-h-[80vh]">
          <AlertDialogHeader>
            <AlertDialogTitle>Инструмент сўраш</AlertDialogTitle>
            <AlertDialogDescription>
              Танланган инструментлар учун сўралган миқдорларни киритинг.
            </AlertDialogDescription>
          </AlertDialogHeader>

          <div className="space-y-2">
            <label className="text-sm font-medium">Манба</label>
            <Select value={requestSource} onValueChange={setRequestSource}>
              <SelectTrigger className="w-60">
                <SelectValue placeholder="Манба танланг" />
              </SelectTrigger>
              <SelectContent>
                {buildings?.map((item: any) => (
                  <SelectItem key={item.id} value={item.id.toString()}>
                    {item.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="mt-4 rounded-lg border overflow-hidden">
            <table className="min-w-full table-auto text-sm">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-2 text-left">Инструмент</th>
                  <th className="px-4 py-2 text-center">Мавжуд миқдор</th>
                  <th className="px-4 py-2 text-center">Сўралаётган миқдор</th>
                </tr>
              </thead>
              <tbody>
                {requestLoading && (
                  <tr>
                    <td className="px-4 py-6 text-center text-gray-500" colSpan={3}>
                      Юкланмоқда...
                    </td>
                  </tr>
                )}
                {requestError && !requestLoading && (
                  <tr>
                    <td className="px-4 py-6 text-center text-red-600" colSpan={3}>
                      {requestError}
                    </td>
                  </tr>
                )}
                {!requestLoading &&
                  !requestError &&
                  (requestItems.length > 0
                    ? requestItems.map((item: any) => {
                        const key = Number(
                          item.id ?? item.resourceTypeId ?? item.resourceId ?? 0
                        );
                        const name =
                          item.materialType ||
                          item.name ||
                          item.resourceTypeName ||
                          "—";
                        const unit = item.unit || item.unitCode || "";
                        const code = item.code || item.resourceCode || "";
                        const available = item.available ?? item.amount ?? 0;
                        return (
                          <tr key={`${key}-${code}`} className="border-t">
                            <td className="px-4 py-3">
                              <div className="font-medium">{name}</div>
                              <div className="text-xs text-gray-500">
                                {unit} • {code}
                              </div>
                            </td>
                            <td className="px-4 py-3 text-center tabular-nums">
                              {available}
                            </td>
                            <td className="px-4 py-3 text-center">
                              <FormattedNumberInput
                                value={requestQty[key] || 0}
                                onChange={(value) => {
                                  setRequestQty((prev) => ({ ...prev, [key]: value }));
                                }}
                                placeholder="Миқдор"
                                className="h-9 w-32 mx-auto text-right"
                                allowDecimals={true}
                                emptyWhenZero={true}
                              />
                            </td>
                          </tr>
                        );
                      })
                    : (
                      <tr>
                        <td
                          className="px-4 py-6 text-center text-gray-500"
                          colSpan={3}
                        >
                          Инструмент танланмаган
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
          </div>

          <div className="mt-4">
            <label className="text-sm font-medium">Изоҳ</label>
            <textarea
              value={requestNote}
              onChange={(e) => setRequestNote(e.target.value)}
              placeholder="Сўров учун қўшимча маълумот киритинг..."
              className="mt-2 w-full h-20 border rounded-md px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-gray-300"
            />
          </div>

          <div className="mt-2">
            <label className="text-sm font-medium">
              Кутилаётган етказиб бериш санаси
            </label>
            <Input
              type="date"
              value={requestDate}
              onChange={(e) => setRequestDate(e.target.value)}
              className="mt-2 w-60"
            />
          </div>

          <AlertDialogFooter className="mt-4">
            <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
            <Button
              onClick={async () => {
                try {
                  setSubmitLoading(true);
                  const sourceItems =
                    requestItems.length > 0
                      ? requestItems
                      : resources.filter((item: any) =>
                          selectedIds.includes(Number(item.id))
                        );

                  const items = sourceItems
                    .map((item: any) => {
                      const key = Number(
                        item.id ?? item.resourceTypeId ?? item.resourceId ?? 0
                      );
                      const amount = Number(requestQty[key] ?? 0);
                      const resourceTypeId = Number(
                        item.resourceTypeId ?? item.id ?? 0
                      );
                      return amount > 0 && resourceTypeId
                        ? { resourceTypeId, amount }
                        : null;
                    })
                    .filter(Boolean) as Array<{ resourceTypeId: number; amount: number }>;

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
                    e?.response?.data?.message || e.message || "Юборишда хатолик"
                  );
                } finally {
                  setSubmitLoading(false);
                }
              }}
              disabled={
                selectedIds.length === 0 || submitLoading || !requestSource
              }
              className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white"
            >
              {submitLoading ? "Юкланмоқда..." : "Юбориш"}
            </Button>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete Confirmation Dialog */}
      <ResourceDeleteDialog
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        resource={selectedResource}
        title="Инструмент"
      />
    </div>
  );
};

export default Instruments;