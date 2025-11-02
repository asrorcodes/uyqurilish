import { useEffect, useState } from "react";
import { Trash2, X, Check, Search, Star, Eye } from "lucide-react";
import { useUnits } from "@/hooks/common/useUnits";
import { useBuildings } from "@/hooks/common/useBuildings";
import { getBuildingSectionsByBuildingId } from "@/shared/common/buildingSectionApi";
import type { ResourceEstimateCreateRequest, ResourceEstimateItem } from "@/features/resource-estimates/types/resourcestimateTypes";
import { useResourceEstimates } from "@/features/resource-estimates/hooks/useResourcestimate";
import { ResourceDeleteDialog } from "@/features/resource-estimates/components/Resourcedeletedialog";
import { updateFavorite } from "@/features/resource-estimates/api/resourcesapi";
import { DataTable } from "@/components/common/DataTable";
import type { DataTableColumn, DataTableAction } from "@/components/common/DataTable/types";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
} from "@/components/ui/dialog";

const All = () => {
  const page = 0;
  const size = 10;

  // Search and filters state
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBuilding, setSelectedBuilding] = useState<string>("all");
  const [selectedSection, setSelectedSection] = useState<string>("all");
  const { buildings } = useBuildings();
  const [sections, setSections] = useState<{ id: number; name: string }[]>([]);

  useEffect(() => {
    const loadSections = async () => {
      if (selectedBuilding !== "all") {
        const res = await getBuildingSectionsByBuildingId(Number(selectedBuilding));
        setSections(res.data || []);
      } else {
        setSections([]);
        setSelectedSection("all");
      }
    };
    loadSections();
  }, [selectedBuilding]);

  // Inline editing states
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<ResourceEstimateCreateRequest | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<ResourceEstimateItem | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectAll, setSelectAll] = useState<boolean>(false);

  // Image modal states
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>("");

  // Hooks
  const { unit } = useUnits();

  // Resources hook - type berilmaydi, hammasi keladi
  const {
    resources,
    totalAmount,
    moneyType,
    updateResource,
    deleteResource,
  } = useResourceEstimates({
    page,
    size,
    search: searchQuery,
    // type yo'q - barcha resurslar
    buildingId: selectedBuilding !== "all" ? Number(selectedBuilding) : undefined,
    buildingSectionId: selectedSection !== "all" ? Number(selectedSection) : undefined,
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
      accessor: "url" as keyof ResourceEstimateItem,
      width: 6,
      render: (url: string) => {
        const hasImage = url && url.trim() !== "";
        
        return (
          <div className="flex items-center justify-center py-1">
            <div
              className="w-[60px] h-[60px] border border-gray-300 rounded-md overflow-hidden relative bg-gray-50 flex items-center justify-center"
            >
              {hasImage ? (
                <>
                  <img
                    src={url}
                    alt="Rasm"
                    className="w-full h-full object-cover cursor-pointer"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleImageClick(url);
                    }}
                  />
                  <div className="absolute inset-0 bg-black bg-opacity-0 hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 hover:opacity-100 cursor-pointer">
                    <Eye className="text-white" size={24} />
                  </div>
                </>
              ) : (
                <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                  <span className="text-2xl text-gray-400">📄</span>
                </div>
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
          <div className="px-2 py-1" title={value}>{value.slice(0, 50)}{value.length > 50 ? "..." : ""}</div>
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
      render: (value) => <div className="px-2 py-1">{value?.toLocaleString() || 0} {moneyType}</div>,
    },
    {
      id: "total",
      label: "Жами",
      accessor: "amount",
      width: 15,
      render: (_, row) => {
        const total = (row.amount || 0) * (row.price || 0);
        return <div className="px-2 py-1 font-semibold">{total.toLocaleString()} {moneyType}</div>;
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
      icon: <Trash2 className="w-4 h-4" />,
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

  // Image click handler
  const handleImageClick = (url: string) => {
    if (!url || url.trim() === "") {
      return;
    }
    setImagePreviewUrl(url);
    setImageModalOpen(true);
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
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 h-[42px]"
            />
          </div>
        </div>

        {/* Building filter */}
        <div className="min-w-[220px]">
          <select
            className="border rounded h-[42px] px-3 text-sm w-full"
            value={selectedBuilding}
            onChange={(e) => setSelectedBuilding(e.target.value)}
          >
            <option value="all">Барча объектлар</option>
            {buildings.map((b) => (
              <option key={b.id} value={b.id.toString()}>
                {b.name}
              </option>
            ))}
          </select>
        </div>

        {/* Section filter */}
        <div className="min-w-[220px]">
          <select
            className="border rounded h-[42px] px-3 text-sm w-full"
            value={selectedSection}
            onChange={(e) => setSelectedSection(e.target.value)}
            disabled={selectedBuilding === "all"}
          >
            <option value="all">Барча бўлимлар</option>
            {sections.map((s) => (
              <option key={s.id} value={s.id.toString()}>
                {s.name}
              </option>
            ))}
          </select>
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

      {/* Image Preview Modal */}
      <Dialog open={imageModalOpen} onOpenChange={setImageModalOpen}>
        <DialogContent className="max-w-4xl">
          <div className="flex justify-center">
            <img
              src={imagePreviewUrl}
              alt="Resource"
              className="max-h-[80vh] rounded-lg"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default All;