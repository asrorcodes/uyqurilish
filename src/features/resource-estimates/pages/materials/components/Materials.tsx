import { useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import { useCategories } from "@/hooks/common/useCategories";
import { useUnits } from "@/hooks/common/useUnits";
import { DataTable } from "@/components/common/DataTable";
import type { ResourceEstimateCreateRequest, ResourceEstimateItem } from "@/features/resource-estimates/types/resourcestimateTypes";
import { useResourceEstimates } from "@/features/resource-estimates/hooks/useResourcestimate";
import type { DataTableAction, DataTableColumn } from "@/features/employees/types";
import { ResourceDialog } from "@/features/resource-estimates/components/Resourcedialog";
import { ResourceDeleteDialog } from "@/features/resource-estimates/components/Resourcedeletedialog";
const Materials = () => {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);

  // Dialog states
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedResource, setSelectedResource] =
    useState<ResourceEstimateItem | null>(null);

  // Hooks
  const { categoriesAll } = useCategories();
  const { unit } = useUnits();

  // Resources hook - type=MATERIAL
  const {
    resources,
    loading,
    error,
    totalAmount,
    moneyType,
    createResource,
    updateResource,
    deleteResource,
  } = useResourceEstimates({
    page,
    size,
    type: "MATERIAL",
  });

  // Table columns
  const columns: DataTableColumn<ResourceEstimateItem>[] = [
    {
      id: "code",
      label: "Kod",
      accessor: "code",
      width: 120,
    },
    {
      id: "name",
      label: "Material nomi",
      accessor: "name",
      width: 300,
    },
    {
      id: "unit",
      label: "Birlik",
      accessor: "unit",
      width: 100,
    },
    {
      id: "amount",
      label: "Miqdor",
      accessor: "amount",
      width: 100,
      render: (value) => value?.toLocaleString() || "0",
    },
    {
      id: "price",
      label: "Narx",
      accessor: "price",
      width: 150,
      render: (value) => `${value?.toLocaleString() || 0} ${moneyType}`,
    },
    {
      id: "total",
      label: "Jami",
      accessor: "amount",
      width: 150,
      render: (_, row) =>
        `${((row.amount || 0) * (row.price || 0)).toLocaleString()} ${
          moneyType
        }`,
    },
  ];

  const actions: DataTableAction<ResourceEstimateItem>[] = [
    {
      label: "Tahrirlash",
      icon: <Pencil className="w-4 h-4" />,
      onClick: (row) => handleEdit(row),
      variant: "outline",
    },
    {
      label: "O'chirish",
      icon: <Trash2 className="w-4 h-4" />,
      onClick: (row) => handleDeleteClick(row),
      variant: "destructive",
    },
  ];

  // CRUD handlers
  const handleEdit = (resource: ResourceEstimateItem) => {
    setSelectedResource(resource);
    setIsDialogOpen(true);
  };

  const handleDeleteClick = (resource: ResourceEstimateItem) => {
    setSelectedResource(resource);
    setIsDeleteDialogOpen(true);
  };

  const handleSubmit = async (data: ResourceEstimateCreateRequest) => {
    if (selectedResource) {
      return await updateResource(selectedResource.resourceTypeId, data);
    } else {
      return await createResource(data);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!selectedResource) return { success: false };
    return await deleteResource(selectedResource.resourceTypeId);
  };

  const handleCloseDialog = () => {
    setIsDialogOpen(false);
    setSelectedResource(null);
  };

  const handleCloseDeleteDialog = () => {
    setIsDeleteDialogOpen(false);
    setSelectedResource(null);
  };

  return (
    <div>
      {/* Summary */}
      <div className="bg-green-50 border border-green-200 p-4 rounded-lg mb-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold">Materiallar jami summa:</h3>
          <p className="text-2xl font-bold text-green-600">
            {totalAmount.toLocaleString()} {moneyType}
          </p>
        </div>
      </div>

      {/* Data Table */}
      <DataTable
        data={resources}
        config={{
          columns,
          actions,
          enablePagination: false,
          enableSelection: true,
          emptyMessage: "Hech qanday material topilmadi",
        }}
      />

      {/* Create/Edit Dialog */}
      <ResourceDialog
        open={isDialogOpen}
        onClose={handleCloseDialog}
        onSubmit={handleSubmit}
        resource={selectedResource}
        categories={categoriesAll || []}
        units={unit || []}
        title="Material"
      />

      {/* Delete Confirmation Dialog */}
      <ResourceDeleteDialog
        open={isDeleteDialogOpen}
        onClose={handleCloseDeleteDialog}
        onConfirm={handleDeleteConfirm}
        resource={selectedResource}
        title="Material"
      />
    </div>
  );
};

export default Materials;