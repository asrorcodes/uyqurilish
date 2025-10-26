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

const Instruments = () => {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<ResourceEstimateItem | null>(null);

  const { categoriesAll } = useCategories();
  const { unit } = useUnits();

  const {
    resources,
    totalAmount,
    moneyType,
    createResource,
    updateResource,
    deleteResource,
  } = useResourceEstimates({ page, size, type: "INSTRUMENT" });

  const columns: DataTableColumn<ResourceEstimateItem>[] = [
    { id: "code", label: "Kod", accessor: "code", width: 120 },
    { id: "name", label: "Instrument nomi", accessor: "name", width: 300 },
    { id: "unit", label: "Birlik", accessor: "unit", width: 100 },
    { id: "amount", label: "Miqdor", accessor: "amount", width: 100, render: (value) => value?.toLocaleString() || "0" },
    { id: "price", label: "Narx", accessor: "price", width: 150, render: (value) => `${value?.toLocaleString() || 0} ${moneyType}` },
    { id: "total", label: "Jami", accessor: "amount", width: 150, render: (_, row) => `${((row.amount || 0) * (row.price || 0)).toLocaleString()} ${moneyType}` },
  ];

  const actions: DataTableAction<ResourceEstimateItem>[] = [
    { label: "Tahrirlash", icon: <Pencil className="w-4 h-4" />, onClick: (row) => { setSelectedResource(row); setIsDialogOpen(true); }, variant: "outline" },
    { label: "O'chirish", icon: <Trash2 className="w-4 h-4" />, onClick: (row) => { setSelectedResource(row); setIsDeleteDialogOpen(true); }, variant: "destructive" },
  ];

  const handleSubmit = async (data: ResourceEstimateCreateRequest) => {
    if (selectedResource) return await updateResource(selectedResource.resourceTypeId, data);
    return await createResource(data);
  };

  const handleDeleteConfirm = async () => {
    if (!selectedResource) return { success: false };
    return await deleteResource(selectedResource.resourceTypeId);
  };

  return (
    <div>
      <div className="bg-purple-50 border border-purple-200 p-4 rounded-lg mb-4">
        <div className="flex justify-between items-center">
          <h3 className="text-lg font-semibold">Instrumentlar jami summa:</h3>
          <p className="text-2xl font-bold text-purple-600">{totalAmount.toLocaleString()} {moneyType}</p>
        </div>
      </div>
      <DataTable data={resources} config={{ columns, actions, enablePagination: false, enableSelection: true, emptyMessage: "Hech qanday instrument topilmadi" }} />
      <ResourceDialog open={isDialogOpen} onClose={() => { setIsDialogOpen(false); setSelectedResource(null); }} onSubmit={handleSubmit} resource={selectedResource} categories={categoriesAll || []} units={unit || []} title="Instrument" />
      <ResourceDeleteDialog open={isDeleteDialogOpen} onClose={() => { setIsDeleteDialogOpen(false); setSelectedResource(null); }} onConfirm={handleDeleteConfirm} resource={selectedResource} title="Instrument" />
    </div>
  );
};

export default Instruments;