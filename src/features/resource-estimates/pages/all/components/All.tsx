import { useState, useEffect, useMemo } from "react";
import { Trash2, X, Check, Search, Star } from "lucide-react";
import { useUnits } from "@/hooks/common/useUnits";
import { useBuildings } from "@/hooks/common/useBuildings";
import { useBuildingSection } from "@/hooks/common/useBuildingSection";
import type { ResourceEstimateCreateRequest, ResourceEstimateItem } from "@/features/resource-estimates/types/resourcestimateTypes";
import { useResourceEstimates } from "@/features/resource-estimates/hooks/useResourcestimate";
import { ResourceDeleteDialog } from "@/features/resource-estimates/components/Resourcedeletedialog";
import { updateFavorite } from "@/features/resource-estimates/api/resourcesapi";
import useResourceImageColumn from "@/features/resource-estimates/hooks/useResourceImageColumn";
import { DataTable } from "@/components/common/DataTable";
import type { DataTableColumn, DataTableAction } from "@/components/common/DataTable/types";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const All = () => {
  // Filter States
  // localStorage dan filterlarni yuklash (faqat bir marta component mount bo'lganda)
  const getInitialFilters = (): {
    searchQuery: string;
    buildingId: string | null;
    sectionId: string | null;
    page: number;
    size: number;
  } => {
    try {
      const saved = localStorage.getItem("resource-estimates-all-page-filters");
      if (saved) {
        const parsed = JSON.parse(saved);
        return {
          searchQuery: parsed.searchQuery || "",
          buildingId: parsed.buildingId || null,
          sectionId: parsed.sectionId || null,
          page: parsed.page ? Number(parsed.page) : 0,
          size: parsed.size ? Number(parsed.size) : 10,
        };
      }
    } catch (error) {
      console.error("Filterlarni yuklashda xatolik:", error);
    }
    // Fallback to old localStorage for size if exists
    const oldSize = localStorage.getItem("resource-estimates:pageSize");
    return {
      searchQuery: "",
      buildingId: null,
      sectionId: null,
      page: 0,
      size: oldSize ? Number(oldSize) : 10,
    };
  };

  // Bir marta localStorage dan yuklash
  const initialFilters = getInitialFilters();
  const [page, setPage] = useState(initialFilters.page);
  const [size, setSize] = useState(initialFilters.size);
  const [searchQuery, setSearchQuery] = useState(initialFilters.searchQuery);
  const [buildingId, setBuildingId] = useState<string | null>(initialFilters.buildingId);
  const [sectionId, setSectionId] = useState<string | null>(initialFilters.sectionId);

  // Filterlarni localStorage ga saqlash
  useEffect(() => {
    try {
      const filtersToSave = {
        searchQuery,
        buildingId,
        sectionId,
        page,
        size,
      };
      localStorage.setItem("resource-estimates-all-page-filters", JSON.stringify(filtersToSave));
      // Eski localStorage key ni ham saqlash (backward compatibility)
      localStorage.setItem("resource-estimates:pageSize", size.toString());
    } catch (error) {
      console.error("Filterlarni saqlashda xatolik:", error);
    }
  }, [searchQuery, buildingId, sectionId, page, size]);

  // Inline editing states
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<ResourceEstimateCreateRequest | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<ResourceEstimateItem | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);

  // Hooks
  const { unit } = useUnits();
  const { buildings } = useBuildings();
  const { buildingSection: buildingSections } = useBuildingSection();

  // Resources hook - type berilmaydi, hammasi keladi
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
    search: searchQuery,
    buildingId: buildingId ? Number(buildingId) : undefined,
    sectionId: sectionId ? Number(sectionId) : undefined,
    // type yo'q - barcha resurslar
  });

  const totalItems = metadata.total || resources.length;
  const totalPages = totalItems ? Math.ceil(totalItems / size) : 1;
  const currentPage = Math.min(page, totalPages - 1);

  const ALL_BUILDINGS_VALUE = "all";
  const ALL_SECTIONS_VALUE = "all";

  const filteredSections = useMemo(() => {
    if (!buildingSections) return [];
    if (!buildingId) return buildingSections;
    return buildingSections.filter(
      (section) => section.buildingId === Number(buildingId)
    );
  }, [buildingSections, buildingId]);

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
      label: "Номи",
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
      newErrors.name = "Ном киритилиши шарт";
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
      {/* Search, Size Selector va Summary */}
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
            value={buildingId ?? ALL_BUILDINGS_VALUE}
            onValueChange={(val) => {
              setPage(0);
              setSectionId(null);
              if (val === ALL_BUILDINGS_VALUE) {
                setBuildingId(null);
                return;
              }
              setBuildingId(val);
            }}
          >
            <SelectTrigger className="h-[42px]">
              <SelectValue placeholder="Бино" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value={ALL_BUILDINGS_VALUE}>Бино</SelectItem>
              {buildings?.map((building) => (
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
            value={sectionId ?? ALL_SECTIONS_VALUE}
            onValueChange={(val) => {
              setPage(0);
              if (val === ALL_SECTIONS_VALUE) {
                setSectionId(null);
                return;
              }
              setSectionId(val);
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
        <div className="bg-blue-50 border border-blue-200 px-4 py-2 rounded-md flex items-center gap-4 min-w-[300px]">
          <h3 className="text-sm font-medium text-gray-700 whitespace-nowrap">Жами сумма:</h3>
          <p className="text-lg font-bold text-blue-600 whitespace-nowrap">
            {totalAmount.toLocaleString()} {moneyType}
          </p>
        </div>
      </div>

      {/* Tanlanganlar hisoblagichi */}
      {selectedIds.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 px-3 py-2 rounded-md text-sm text-blue-700">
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
          emptyMessage: "Ҳеч қандай ресурс топилмади",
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

      {/* Delete Confirmation Dialog */}
      <ResourceDeleteDialog
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        resource={selectedResource}
        title="Ресурс"
      />
      <ImageModals />
    </div>
  );
};

export default All;