import { Plus, Trash2, Save, X, Search } from "lucide-react";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { permissions } from "@/shared/common/permissionApi";
import { Input } from "@/components/ui/input";
import { DataTree } from "@/components/common/TreeTable";
import { ConfirmDialog } from "@/components/common/AlertDialog/ConfirmDialog";
import { useAppToast } from "@/components/common/Toast";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import { useWorkRequest } from "../hooks/useWorkRequest";
import {
  getRequisitionSub,
  createWorkResource,
  updateWorkResource,
  deleteWorkResource,
  getWorkTypes,
  getResourceTypes,
  getChiefStaffs,
  getBuildingSections,
  getRequiredWorks,
  type WorkResourceCreateRequest,
  type WorkResourceUpdateRequest,
  type WorkType,
  type Staff,
  type BuildingSection,
  type RequiredWork,
} from "../api/workRequestApi";
import type { WorkOrder, WorkResource, WorkOrderCreateRequest, WorkOrderUpdateRequest } from "../types";
import type { DataTableConfig } from "@/components/common/DataTable/types";

const WorkRequest = () => {
  const toast = useAppToast();

  // States
  const [page, setPage] = useState(0);
  const [size] = useState(20);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<Record<number, Partial<WorkOrder>>>({});

  // Filter States
  const [searchText, setSearchText] = useState("");
  const [canCreate, setCanCreate] = useState<boolean>(false);

  // Expandable Rows States (Resources - children)
  const [workResources, setWorkResources] = useState<Record<number, WorkResource[]>>({});
  const [loadedDetails, setLoadedDetails] = useState<Record<number, boolean>>({});

  // Resource editing states
  const [modifiedResources, setModifiedResources] = useState<number[]>([]);
  const [editingResources, setEditingResources] = useState<Record<number, Partial<WorkResource>>>({});

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: "single" | "multiple";
    id?: number;
  }>({ open: false, type: "single" });

  // Lookup data states
  const [workTypes, setWorkTypes] = useState<WorkType[]>([]);
  const [resourceTypes, setResourceTypes] = useState<WorkType[]>([]);
  const [chiefStaffs, setChiefStaffs] = useState<Staff[]>([]);
  const [buildingSections, setBuildingSections] = useState<BuildingSection[]>([]);
  const [requiredWorks, setRequiredWorks] = useState<RequiredWork[]>([]);

  // Hooks
  const {
    workOrders,
    loading,
    error,
    metadata,
    createWorkOrder,
    updateWorkOrder,
    deleteWorkOrder,
    refetch,
  } = useWorkRequest({
    page,
    size,
    search: searchText.trim() || undefined,
  });

  // Fetch lookup data on mount
  useEffect(() => {
    const fetchLookupData = async () => {
      try {
        const [workTypesRes, resourceTypesRes, staffsRes, sectionsRes, requiredWorksRes] = await Promise.all([
          getWorkTypes({ size: 1000 }),
          getResourceTypes({ size: 1000 }),
          getChiefStaffs(),
          getBuildingSections({ size: 1000 }),
          getRequiredWorks({ size: 1000 }),
        ]);
        setWorkTypes(workTypesRes.data || []);
        setResourceTypes(resourceTypesRes.data || []);
        setChiefStaffs(staffsRes.data || []);
        setBuildingSections(sectionsRes.data || []);
        setRequiredWorks(requiredWorksRes.data || []);
      } catch (err) {
        console.error("Error fetching lookup data:", err);
      }
    };

    fetchLookupData();
  }, []);

  // Fetch permissions for workrequest (controls Add button visibility)
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const res = await permissions();
        const list = res?.data || [];
        const item = list.find((p: any) => p?.name === "workrequest");
        const isCreate = Boolean(item?.permission?.isCreate);
        setCanCreate(isCreate);
      } catch (e) {
        setCanCreate(false);
      }
    };
    loadPermissions();
  }, []);

  // ======================================
  // OPTIONS
  // ======================================

  const workTypeOptions = workTypes.map((wt) => ({
    label: wt.name,
    value: String(wt.id),
  }));

  const resourceTypeOptions = resourceTypes.map((rt) => ({
    label: rt.name,
    value: String(rt.id),
  }));

  const chiefStaffOptions = chiefStaffs.map((staff) => ({
    label: staff.fullName,
    value: String(staff.id),
  }));

  const buildingSectionOptions = buildingSections.map((section) => ({
    label: section.name,
    value: String(section.id),
  }));

  const requiredWorkOptions = requiredWorks.map((work) => ({
    label: work.workTypeName,
    value: String(work.id),
  }));

  // ======================================
  // WORK ORDER HANDLERS
  // ======================================

  const handleAddNew = () => {
    const existingIds = workOrders.length > 0 ? workOrders.map((w) => w.id) : [0];
    const newId = Math.min(...existingIds, 0) - 1;
    const newWorkOrder: WorkOrder = {
      id: newId,
      workType: "",
      workTypeId: 0,
      bossName: "",
      boosId: 0,
      unit: "",
      unitId: 0,
      amount: 0,
      moneyType: "UZS",
      moneyTypeId: 1,
      unitPrice: 0,
      requisitionStatus: "PENDING",
      buildingName: "",
      buildingId: 0,
      buildingSectionName: null,
      buildingSectionId: null,
      requiredWorkId: 0,
      requiredWorkName: "",
      start: "",
      end: "",
      comment: null,
    };

    setEditingData((prev) => ({ ...prev, [newId]: newWorkOrder }));
    setModifiedRows((prev) => [...prev, newId]);
    toast.success("Янги қатор қўшилди", "Маълумотларни тўлдиринг ва сақланг");
  };

  const handleCellEdit = (
    id: number | string,
    field: keyof WorkOrder,
    value: any
  ) => {
    const numId = typeof id === "string" ? parseInt(id) : id;

    setEditingData((prev) => ({
      ...prev,
      [numId]: {
        ...(prev[numId] || {}),
        [field]: value,
      },
    }));

    if (!modifiedRows.includes(numId)) {
      setModifiedRows((prev) => [...prev, numId]);
    }
  };

  // Universal cell edit handler (work order or resource)
  const handleUniversalCellEdit = (
    id: number | string,
    field: string,
    value: any
  ) => {
    const numId = typeof id === "string" ? parseInt(id) : id;

    // Check if this is a resource ID
    let isResource = false;
    for (const resources of Object.values(workResources)) {
      if (resources.find((r) => r.id === numId)) {
        isResource = true;
        break;
      }
    }

    if (isResource) {
      handleResourceCellEdit(numId, field as keyof WorkResource, value);
    } else {
      handleCellEdit(numId, field as keyof WorkOrder, value);
    }
  };

  const handleSaveRow = async (id: number) => {
    const editedData = editingData[id];
    const originalWorkOrder = workOrders.find((w) => w.id === id);

    if (!editedData) {
      toast.error("Хатолик", "Ўзгаришлар топилмади");
      return;
    }

    const mergedData = { ...originalWorkOrder, ...editedData };

    // Validation
    if (!mergedData.workTypeId || mergedData.workTypeId <= 0) {
      toast.error("Хатолик", "Иш тури мажбурий");
      return;
    }

    if (!mergedData.boosId || mergedData.boosId <= 0) {
      toast.error("Хатолик", "Масъул мажбурий");
      return;
    }

    if (!mergedData.amount || mergedData.amount <= 0) {
      toast.error("Хатолик", "Миқдор мусбат сон бўлиши керак");
      return;
    }

    if (!mergedData.start) {
      toast.error("Хатолик", "Бошланиш санаси мажбурий");
      return;
    }

    if (!mergedData.end) {
      toast.error("Хатолик", "Тугаш санаси мажбурий");
      return;
    }

    if (!mergedData.buildingSectionId) {
      toast.error("Хатолик", "Объект бўлими мажбурий");
      return;
    }

    if (!mergedData.requiredWorkId || mergedData.requiredWorkId <= 0) {
      toast.error("Хатолик", "Асосий иш мажбурий");
      return;
    }

    // Create or Update
    if (id < 0) {
      // New work order
      const createData: WorkOrderCreateRequest = {
        type: "WORK",
        sub: {
          requiredWorkId: mergedData.requiredWorkId,
          items: [
            {
              bossId: mergedData.boosId,
              workTypeId: mergedData.workTypeId,
              startDate: mergedData.start,
              endDate: mergedData.end,
              amount: mergedData.amount,
              moneyTypeId: mergedData.moneyTypeId || 1,
              unitPrice: mergedData.unitPrice || 0,
            },
          ],
        },
      };

      const result = await createWorkOrder(createData);
      if (result.success) {
        toast.success("Муваффақиятли", "Иш сўрови қўшилди");
        setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
        setEditingData((prev) => {
          const newData = { ...prev };
          delete newData[id];
          return newData;
        });
      } else {
        toast.error("Хатолик", result.error || "Қўшишда хатолик");
      }
    } else {
      // Update existing work order
      const updateData: WorkOrderUpdateRequest = {
        workTypeId: mergedData.workTypeId,
        bossName: mergedData.bossName || "",
        boosId: mergedData.boosId,
        unitId: mergedData.unitId || 0,
        amount: mergedData.amount,
        unitPrice: mergedData.unitPrice || 0,
        moneyTypeId: mergedData.moneyTypeId || 1,
        requiredWorkId: mergedData.requiredWorkId || 0,
        requisitionId: id,
        start: mergedData.start,
        end: mergedData.end,
        // status va comment optional, API га юборилмайди
      };

      try {
        const result = await updateWorkOrder(id, updateData);
        if (result.success) {
          toast.success("Муваффақиятли", "Иш сўрови янгиланди");
          setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
          setEditingData((prev) => {
            const newData = { ...prev };
            delete newData[id];
            return newData;
          });
        } else {
          toast.error("Хатолик", result.error || "Янгилашда хатолик");
        }
      } catch (error: any) {
        console.error("Update error:", error);
        const errorMessage =
          error?.response?.data?.message || error.message || "Янгилашда хатолик";
        toast.error("Хатолик", errorMessage);
      }
    }
  };

  const handleCancelEdit = (id: number) => {
    setEditingData((prev) => {
      const newData = { ...prev };
      delete newData[id];
      return newData;
    });
    setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));

    if (id < 0) {
      refetch();
    }
  };

  const handleDeleteClick = (id: number) => {
    if (id < 0) {
      handleCancelEdit(id);
      toast.success("Ўчирилди", "Янги қатор бекор қилинди");
      return;
    }
    setDeleteDialog({ open: true, type: "single", id });
  };



  const confirmDelete = async () => {
    if (deleteDialog.type === "single" && deleteDialog.id) {
      const result = await deleteWorkOrder(deleteDialog.id);
      if (result.success) {
        toast.success("Муваффақиятли", "Иш сўрови ўчирилди");
        setSelectedRows([]);
      } else {
        toast.error("Хатолик", result.error || "Ўчиришда хатолик");
      }
    } else if (deleteDialog.type === "multiple") {
      let successCount = 0;
      for (const id of selectedRows) {
        if (id > 0) {
          const result = await deleteWorkOrder(id);
          if (result.success) successCount++;
        }
      }

      if (successCount > 0) {
        toast.success("Муваффақиятли", `${successCount} та иш сўрови ўчирилди`);
        setSelectedRows([]);
      }
    }
    setDeleteDialog({ open: false, type: "single" });
  };

  const handleRowEdit = (row: WorkOrder) => {
    // @ts-ignore - Check if resource
    if (row.isResource) {
      handleResourceRowEdit(row as unknown as WorkResource);
      return;
    }

    if (modifiedRows.includes(row.id)) {
      return;
    }

    if (row.id < 0) {
      return;
    }

    setModifiedRows((prev) => [...prev, row.id]);
    setEditingData((prev) => ({
      ...prev,
      [row.id]: { ...row },
    }));
  };

  const handleResourceRowEdit = (resource: WorkResource) => {
    if (modifiedResources.includes(resource.id)) {
      return;
    }

    if (resource.id < 0) {
      return;
    }

    setModifiedResources((prev) => [...prev, resource.id]);
    setEditingResources((prev) => ({
      ...prev,
      [resource.id]: { ...resource },
    }));
  };

  // Toggle expand/collapse work resources (lazy loading - faqat ochilganda yuklash)
  const handleToggleExpand = async (workOrderId: number | string) => {
    const numId = typeof workOrderId === "string" ? parseInt(workOrderId) : workOrderId;
    
    // WorkOrder dan requisitionId ni olish
    const workOrder = workOrders.find((wo) => wo.id === numId);
    const requisitionId = workOrder?.requisitionId || workOrder?.id || numId;

    // Agar allaqachon yuklangan bo'lsa, qayta yuklamaslik
    // DataTree komponenti dropdown ochilganda onExpand chaqiradi
    if (loadedDetails[requisitionId]) {
      return;
    }

    try {
      // Faqat dropdown ochilganda GET /requisitions/{requisitionId}/sub endpoint'iga so'rov yuborish
      const response = await getRequisitionSub(requisitionId);
      
      // Response'dan WorkResource[] ga transform qilish
      const resources: WorkResource[] = [];
      
      (response.data || []).forEach((group) => {
        (group.items || []).forEach((item) => {
          resources.push({
            id: item.id,
            resourceTypeId: item.resourceTypeId,
            resourceTypeName: item.name,
            unitPrice: item.unitPrice || 0,
            amount: item.madeAmount || item.requestAmount || 0,
            moneyTypeId: item.moneyType ? (item.moneyType === "UZS" ? 1 : 2) : 1,
            moneyType: item.moneyType || "UZS",
            workOrderId: numId,
            isResource: true,
          });
        });
      });

      setWorkResources((prev) => ({
        ...prev,
        [numId]: resources,
      }));

      // Yuklangan ma'lumotlar cache qilindi (requisitionId bo'yicha)
      setLoadedDetails((prev) => ({ ...prev, [requisitionId]: true }));
    } catch (error: any) {
      console.error("Error loading work resources:", error);
      toast.error("Хатолик", error?.response?.data?.message || error.message || "Ресурсларни юклашда хатолик");
    }
  };

  // ======================================
  // RESOURCE HANDLERS
  // ======================================

  const handleAddResourceToWorkOrder = (workOrderId: number) => {
    const allResources = Object.values(workResources).flat();
    const newResourceId = Math.min(...allResources.map((r) => r.id), 0) - 1;

    const newResource: WorkResource = {
      id: newResourceId,
      resourceTypeId: 0,
      unitPrice: 0,
      amount: 0,
      moneyTypeId: 1,
      moneyType: "UZS",
      workOrderId: workOrderId,
      isResource: true,
    };

    setWorkResources((prev) => ({
      ...prev,
      [workOrderId]: [...(prev[workOrderId] || []), newResource],
    }));

    setEditingResources((prev) => ({ ...prev, [newResourceId]: newResource }));
    setModifiedResources((prev) => [...prev, newResourceId]);

    toast.success("Янги ресурс қўшилди", "Маълумотларни тўлдиринг ва сақланг");
  };

  const handleResourceCellEdit = (
    resourceId: number,
    field: keyof WorkResource,
    value: any
  ) => {
    setEditingResources((prev) => ({
      ...prev,
      [resourceId]: {
        ...(prev[resourceId] || {}),
        [field]: value,
      },
    }));

    if (!modifiedResources.includes(resourceId)) {
      setModifiedResources((prev) => [...prev, resourceId]);
    }
  };

  const handleSaveResource = async (resource: WorkResource) => {
    const editedData = editingResources[resource.id];

    if (!editedData) {
      toast.error("Хатолик", "Ўзгаришлар топилмади");
      return;
    }

    const mergedData: WorkResource = { ...resource, ...editedData };

    // Validation
    if (!mergedData.resourceTypeId || mergedData.resourceTypeId <= 0) {
      toast.error("Хатолик", "Ресурс тури мажбурий");
      return;
    }

    if (!mergedData.amount || mergedData.amount <= 0) {
      toast.error("Хатолик", "Миқдор мусбат сон бўлиши керак");
      return;
    }

    if (!mergedData.unitPrice || mergedData.unitPrice <= 0) {
      toast.error("Хатолик", "Нарх мусбат сон бўлиши керак");
      return;
    }

    try {
      if (resource.id < 0) {
        // Create new resource
        const createData: WorkResourceCreateRequest = {
          resourceTypeId: mergedData.resourceTypeId,
          unitPrice: mergedData.unitPrice,
          amount: mergedData.amount,
          moneyTypeId: mergedData.moneyTypeId,
          workOrderId: mergedData.workOrderId!,
        };

        await createWorkResource(createData);
        toast.success("Муваффақиятли", "Ресурс қўшилди");

        // WorkOrder dan requisitionId ni olish
        const workOrder = workOrders.find((wo) => wo.id === mergedData.workOrderId);
        const requisitionId = workOrder?.requisitionId || workOrder?.id || mergedData.workOrderId!;

        // Reload resources using GET /requisitions/{requisitionId}/sub endpoint
        const response = await getRequisitionSub(requisitionId);
        const resources: WorkResource[] = [];
        
        (response.data || []).forEach((group) => {
          (group.items || []).forEach((item) => {
            resources.push({
              id: item.id,
              resourceTypeId: item.resourceTypeId,
              resourceTypeName: item.name,
              unitPrice: item.unitPrice || 0,
              amount: item.madeAmount || item.requestAmount || 0,
              moneyTypeId: item.moneyType ? (item.moneyType === "UZS" ? 1 : 2) : 1,
              moneyType: item.moneyType || "UZS",
              workOrderId: mergedData.workOrderId!,
              isResource: true,
            });
          });
        });

        setWorkResources((prev) => ({
          ...prev,
          [mergedData.workOrderId!]: resources,
        }));
      } else {
        // Update existing resource
        const updateData: WorkResourceUpdateRequest = {
          resourceTypeId: mergedData.resourceTypeId,
          unitPrice: mergedData.unitPrice,
          amount: mergedData.amount,
          moneyTypeId: mergedData.moneyTypeId,
          workOrderId: mergedData.workOrderId!,
        };

        await updateWorkResource(resource.id, updateData);
        toast.success("Муваффақиятли", "Ресурс янгиланди");

        // WorkOrder dan requisitionId ni olish
        const workOrder = workOrders.find((wo) => wo.id === mergedData.workOrderId);
        const requisitionId = workOrder?.requisitionId || workOrder?.id || mergedData.workOrderId!;

        // Reload resources using GET /requisitions/{requisitionId}/sub endpoint
        const response = await getRequisitionSub(requisitionId);
        const resources: WorkResource[] = [];
        
        (response.data || []).forEach((group) => {
          (group.items || []).forEach((item) => {
            resources.push({
              id: item.id,
              resourceTypeId: item.resourceTypeId,
              resourceTypeName: item.name,
              unitPrice: item.unitPrice || 0,
              amount: item.madeAmount || item.requestAmount || 0,
              moneyTypeId: item.moneyType ? (item.moneyType === "UZS" ? 1 : 2) : 1,
              moneyType: item.moneyType || "UZS",
              workOrderId: mergedData.workOrderId!,
              isResource: true,
            });
          });
        });

        setWorkResources((prev) => ({
          ...prev,
          [mergedData.workOrderId!]: resources,
        }));
      }

      // Clear editing state
      setModifiedResources((prev) => prev.filter((id) => id !== resource.id));
      setEditingResources((prev) => {
        const newData = { ...prev };
        delete newData[resource.id];
        return newData;
      });
    } catch (error: any) {
      console.error("Resource save error:", error);
      const errorMessage =
        error?.response?.data?.message || error.message || "Сақлашда хатолик";
      toast.error("Хатолик", errorMessage);
    }
  };

  const handleCancelResourceEdit = (resource: WorkResource) => {
    setEditingResources((prev) => {
      const newData = { ...prev };
      delete newData[resource.id];
      return newData;
    });
    setModifiedResources((prev) => prev.filter((id) => id !== resource.id));

    if (resource.id < 0 && resource.workOrderId) {
      setWorkResources((prev) => ({
        ...prev,
        [resource.workOrderId!]:
          prev[resource.workOrderId!]?.filter((r) => r.id !== resource.id) || [],
      }));
    }
  };

  const handleDeleteResource = async (resource: WorkResource) => {
    if (resource.id < 0) {
      handleCancelResourceEdit(resource);
      toast.success("Ўчирилди", "Янги ресурс бекор қилинди");
      return;
    }

    try {
      await deleteWorkResource(resource.id);
      toast.success("Муваффақиятли", "Ресурс ўчирилди");

      // Reload resources using GET /requisitions/{requisitionId}/sub endpoint
      if (resource.workOrderId) {
        // WorkOrder dan requisitionId ni olish
        const workOrder = workOrders.find((wo) => wo.id === resource.workOrderId);
        const requisitionId = workOrder?.requisitionId || workOrder?.id || resource.workOrderId;
        
        const response = await getRequisitionSub(requisitionId);
        const resources: WorkResource[] = [];
        
        (response.data || []).forEach((group) => {
          (group.items || []).forEach((item) => {
            resources.push({
              id: item.id,
              resourceTypeId: item.resourceTypeId,
              resourceTypeName: item.name,
              unitPrice: item.unitPrice || 0,
              amount: item.madeAmount || item.requestAmount || 0,
              moneyTypeId: item.moneyType ? (item.moneyType === "UZS" ? 1 : 2) : 1,
              moneyType: item.moneyType || "UZS",
              workOrderId: resource.workOrderId!,
              isResource: true,
            });
          });
        });

        setWorkResources((prev) => ({
          ...prev,
          [resource.workOrderId!]: resources,
        }));
      }
    } catch (error: any) {
      console.error("Resource delete error:", error);
      const errorMessage =
        error?.response?.data?.message || error.message || "Ўчиришда хатолик";
      toast.error("Хатолик", errorMessage);
    }
  };

  // Get display data with children (work resources)
  const displayData = workOrders.map((workOrder) => {
    const edited = editingData[workOrder.id];
    const workOrderData = edited ? { ...workOrder, ...edited } : workOrder;

    // Add children if resources were loaded
    const resources = workResources[workOrder.id];
    if (resources !== undefined) {
      return {
        ...workOrderData,
        children: resources.map((resource) => {
          const resourceEdited = editingResources[resource.id];
          const resourceData = resourceEdited
            ? { ...resource, ...resourceEdited }
            : resource;

          // Find resource type name
          const resourceType = resourceTypes.find((rt) => rt.id === resourceData.resourceTypeId);

          return {
            ...resourceData,
            id: resource.id,
            resourceTypeId: resourceData.resourceTypeId,
            resourceTypeName: resourceData.resourceTypeName || resourceType?.name,
            unitPrice: resourceData.unitPrice,
            amount: resourceData.amount,
            moneyTypeId: resourceData.moneyTypeId,
            moneyType: resourceData.moneyType,
            workOrderId: resource.workOrderId || workOrder.id,
            isResource: true,
          };
        }),
      };
    }

    return workOrderData;
  });

  const newRows = Object.entries(editingData)
    .filter(([id]) => Number(id) < 0)
    .map(([id, data]) => ({ id: Number(id), ...data } as WorkOrder));

  const allDisplayData = [...newRows, ...displayData];

  // ======================================
  // TABLE CONFIG
  // ======================================

  const tableConfig: DataTableConfig<WorkOrder> = {
    columns: [
      {
        id: "workType",
        label: "Иш тури",
        accessor: "workType",
        width: 20,
        editable: true,
        render: (value, row) => {
          // @ts-ignore
          const isResource = row.isResource;
          const isEditing = isResource 
            ? modifiedResources.includes(row.id)
            : modifiedRows.includes(row.id);

          if (isEditing) {
            if (isResource) {
              // Resources uchun resourceTypeId
              const editResourceTypeId = (editingResources[row.id] as any)?.resourceTypeId ?? (row as any).resourceTypeId;

              return (
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableCombobox
                    value={String(editResourceTypeId || "")}
                    options={resourceTypeOptions}
                    onChange={(newValue) => {
                      const resourceType = resourceTypes.find((rt) => rt.id === Number(newValue));
                      if (resourceType) {
                        handleUniversalCellEdit(row.id, "resourceTypeId", resourceType.id);
                        handleUniversalCellEdit(row.id, "resourceTypeName", resourceType.name);
                      }
                    }}
                    placeholder="Ресурс турини танланг"
                    searchPlaceholder="Қидириш..."
                    emptyMessage="Топилмади"
                    allowCustomValue={false}
                  />
                </div>
              );
            } else {
              // Work Orders uchun workTypeId
              const editWorkTypeId = editingData[row.id]?.workTypeId ?? row.workTypeId;

              return (
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableCombobox
                    value={String(editWorkTypeId || "")}
                    options={workTypeOptions}
                    onChange={(newValue) => {
                      const workType = workTypes.find((wt) => wt.id === Number(newValue));
                      if (workType) {
                        handleUniversalCellEdit(row.id, "workTypeId", workType.id);
                        handleUniversalCellEdit(row.id, "workType", workType.name);
                        // Also set unit info
                        handleUniversalCellEdit(row.id, "unit", workType.unit);
                        handleUniversalCellEdit(row.id, "unitId", workType.unit_id);
                      }
                    }}
                    placeholder="Иш турини танланг"
                    searchPlaceholder="Қидириш..."
                    emptyMessage="Топилмади"
                    allowCustomValue={false}
                  />
                </div>
              );
            }
          }

          return (
            <span 
              className="cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block truncate"
              onClick={(e) => {
                e.stopPropagation();
                // @ts-ignore
                if (isResource) {
                  handleResourceRowEdit(row as unknown as WorkResource);
                } else {
                  handleRowEdit(row);
                }
              }}
              title={value || ""}
            >
              {/* @ts-ignore */}
              {isResource ? ((row as any).resourceTypeName || "-") : (value || "-")}
            </span>
          );
        },
      },
      {
        id: "status",
        label: "Статус",
        accessor: "status",
        width: 12,
        editable: false,
        render: (value, row) => {
          // @ts-ignore
          const isResource = row.isResource;
          
          // Faqat work order lar uchun (resource lar uchun emas)
          if (isResource) {
            return null;
          }

          const statusValue = value || row.status || "-";
          
          // Status badge uchun ranglar
          const getStatusColor = (status: string) => {
            const statusUpper = (status || "").toUpperCase();
            if (statusUpper.includes("PENDING") || statusUpper.includes("KUTILMOQDA")) {
              return "bg-amber-50 text-amber-700 border-amber-200";
            }
            if (statusUpper.includes("APPROVED") || statusUpper.includes("TASDIQLANDI") || statusUpper.includes("ACCEPTED")) {
              return "bg-green-50 text-green-700 border-green-200";
            }
            if (statusUpper.includes("REJECTED") || statusUpper.includes("RAD ETILDI")) {
              return "bg-red-50 text-red-700 border-red-200";
            }
            if (statusUpper.includes("COMPLETED") || statusUpper.includes("TUGALLANDI")) {
              return "bg-blue-50 text-blue-700 border-blue-200";
            }
            return "bg-gray-50 text-gray-700 border-gray-200";
          };

          return (
            <span
              className={`inline-block px-2.5 py-1 text-xs font-medium rounded border ${getStatusColor(statusValue)}`}
            >
              {statusValue}
            </span>
          );
        },
        show: (row) => {
          // @ts-ignore
          return !row.isResource; // Faqat ota qatorlar uchun
        },
      },
      {
        id: "bossName",
        label: "Масъул",
        accessor: "bossName",
        width: 10,
        editable: true,
        render: (value, row) => {
          // @ts-ignore
          const isResource = row.isResource;
          const isEditing = isResource 
            ? modifiedResources.includes(row.id)
            : modifiedRows.includes(row.id);

          if (isEditing) {
            const editBoosId = isResource
              ? ((editingResources[row.id] as any)?.boosId ?? row.boosId)
              : (editingData[row.id]?.boosId ?? row.boosId);

            return (
              <div onClick={(e) => e.stopPropagation()}>
                <EditableCombobox
                  value={String(editBoosId || "")}
                  options={chiefStaffOptions}
                  onChange={(newValue) => {
                    const staff = chiefStaffs.find((s) => s.id === Number(newValue));
                    if (staff) {
                      handleUniversalCellEdit(row.id, "boosId", staff.id);
                      handleUniversalCellEdit(row.id, "bossName", staff.fullName);
                    }
                  }}
                  placeholder="Масъулни танланг"
                  searchPlaceholder="Қидириш..."
                  emptyMessage="Топилмади"
                  allowCustomValue={false}
                />
              </div>
            );
          }

          return (
            <span 
              className="cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block"
              onClick={(e) => {
                e.stopPropagation();
                // @ts-ignore
                if (isResource) {
                  handleResourceRowEdit(row as unknown as WorkResource);
                } else {
                  handleRowEdit(row);
                }
              }}
            >
              {value || "-"}
            </span>
          );
        },
        show: (row) => {
          // @ts-ignore
          return !row.isResource; // Фақат ота қаторлар учун
        },
      },
      {
        id: "requiredWorkName",
        label: "Асосий иш",
        accessor: "requiredWorkName",
        width: 15,
        editable: true,
        render: (value, row) => {
          // @ts-ignore
          const isResource = row.isResource;
          const isEditing = isResource 
            ? modifiedResources.includes(row.id)
            : modifiedRows.includes(row.id);

          if (isEditing) {
            const editRequiredWorkId = isResource
              ? ((editingResources[row.id] as any)?.requiredWorkId ?? row.requiredWorkId)
              : (editingData[row.id]?.requiredWorkId ?? row.requiredWorkId);

            return (
              <div onClick={(e) => e.stopPropagation()}>
                <EditableCombobox
                  value={String(editRequiredWorkId || "")}
                  options={requiredWorkOptions}
                  onChange={(newValue) => {
                    const work = requiredWorks.find((w) => w.id === Number(newValue));
                    if (work) {
                      handleUniversalCellEdit(row.id, "requiredWorkId", work.id);
                      handleUniversalCellEdit(row.id, "requiredWorkName", work.workTypeName);
                    }
                  }}
                  placeholder="Асосий ишни танланг"
                  searchPlaceholder="Қидириш..."
                  emptyMessage="Топилмади"
                  allowCustomValue={false}
                />
              </div>
            );
          }

          return (
            <span 
              className="cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block truncate"
              onClick={(e) => {
                e.stopPropagation();
                // @ts-ignore
                if (isResource) {
                  handleResourceRowEdit(row as unknown as WorkResource);
                } else {
                  handleRowEdit(row);
                }
              }}
              title={value || ""}
            >
              {value || "-"}
            </span>
          );
        },
        show: (row) => {
          // @ts-ignore
          return !row.isResource; // Фақат ота қаторлар учун
        },
      },
      {
        id: "buildingName",
        label: "Объект / Бўлим",
        accessor: "buildingName",
        width: 12,
        editable: true,
        render: (value, row) => {
          // @ts-ignore
          const isResource = row.isResource;
          const isEditing = isResource 
            ? modifiedResources.includes(row.id)
            : modifiedRows.includes(row.id);

          if (isEditing) {
            const editBuildingSectionId = isResource
              ? ((editingResources[row.id] as any)?.buildingSectionId ?? row.buildingSectionId)
              : (editingData[row.id]?.buildingSectionId ?? row.buildingSectionId);

            return (
              <div onClick={(e) => e.stopPropagation()}>
                <EditableCombobox
                  value={String(editBuildingSectionId || "")}
                  options={buildingSectionOptions}
                  onChange={(newValue) => {
                    const section = buildingSections.find((s) => s.id === Number(newValue));
                    if (section) {
                      handleUniversalCellEdit(row.id, "buildingSectionId", section.id);
                      handleUniversalCellEdit(row.id, "buildingSectionName", section.name);
                      // Note: buildingName might need to be fetched separately if not in section
                    }
                  }}
                  placeholder="Бўлимни танланг"
                  searchPlaceholder="Қидириш..."
                  emptyMessage="Топилмади"
                  allowCustomValue={false}
                />
              </div>
            );
          }

          const sectionName = row.buildingSectionName;
          return (
            <div 
              className="cursor-pointer hover:bg-gray-100 px-2 py-1 rounded"
              onClick={(e) => {
                e.stopPropagation();
                // @ts-ignore
                if (isResource) {
                  handleResourceRowEdit(row as unknown as WorkResource);
                } else {
                  handleRowEdit(row);
                }
              }}
            >
              <div className="font-medium">{value || "-"}</div>
              {sectionName && (
                <div className="text-xs text-gray-500">{sectionName}</div>
              )}
            </div>
          );
        },
        show: (row) => {
          // @ts-ignore
          return !row.isResource; // Фақат ота қаторлар учун
        },
      },
      {
        id: "amount",
        label: "Миқдор",
        accessor: "amount",
        width: 10,
        editable: true,
        render: (value, row) => {
          // @ts-ignore
          const isResource = row.isResource;
          const isEditing = isResource 
            ? modifiedResources.includes(row.id)
            : modifiedRows.includes(row.id);

          if (isEditing) {
            const editValue = isResource
              ? (editingResources[row.id]?.amount ?? value ?? 0)
              : (editingData[row.id]?.amount ?? value ?? 0);

            return (
              <Input
                type="number"
                value={editValue}
                onChange={(e) => handleUniversalCellEdit(row.id, "amount", Number(e.target.value))}
                className="w-full h-8 text-xs"
                placeholder="Миқдор"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          // @ts-ignore
          if (row.isResource) {
            return (
              <span 
                className="font-medium cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block"
                onClick={(e) => {
                  e.stopPropagation();
                  handleResourceRowEdit(row as unknown as WorkResource);
                }}
              >
                {value || 0}
              </span>
            );
          }

          return (
            <span 
              className="font-medium cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block"
              onClick={(e) => {
                e.stopPropagation();
                handleRowEdit(row);
              }}
            >
              {value || 0} {row.unit}
            </span>
          );
        },
      },
      {
        id: "unitPrice",
        label: "Бирлик нархи",
        accessor: "unitPrice",
        width: 10,
        editable: true,
        render: (value, row) => {
          // @ts-ignore
          const isResource = row.isResource;
          const isEditing = isResource 
            ? modifiedResources.includes(row.id)
            : modifiedRows.includes(row.id);

          if (isEditing) {
            const editValue = isResource
              ? (editingResources[row.id]?.unitPrice ?? value ?? 0)
              : (editingData[row.id]?.unitPrice ?? value ?? 0);

            return (
              <Input
                type="number"
                value={editValue}
                onChange={(e) => handleUniversalCellEdit(row.id, "unitPrice", Number(e.target.value))}
                className="w-full h-8 text-xs"
                placeholder="Нарх"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          return (
            <span 
              className="font-medium cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block"
              onClick={(e) => {
                e.stopPropagation();
                // @ts-ignore
                if (isResource) {
                  handleResourceRowEdit(row as unknown as WorkResource);
                } else {
                  handleRowEdit(row);
                }
              }}
            >
              {value ? value.toLocaleString() : "0"} {row.moneyType}
            </span>
          );
        },
      },
      {
        id: "start",
        label: "Бошланиш",
        accessor: "start",
        width: 10,
        editable: true,
        render: (value, row) => {
          // @ts-ignore
          const isResource = row.isResource;
          const isEditing = isResource 
            ? modifiedResources.includes(row.id)
            : modifiedRows.includes(row.id);

          if (isEditing) {
            const editValue = isResource
              ? ((editingResources[row.id] as any)?.start || value || "")
              : (editingData[row.id]?.start || value || "");

            return (
              <Input
                type="date"
                value={editValue}
                onChange={(e) => handleUniversalCellEdit(row.id, "start", e.target.value)}
                className="w-full h-8 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          return (
            <span 
              className="cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block"
              onClick={(e) => {
                e.stopPropagation();
                // @ts-ignore
                if (isResource) {
                  handleResourceRowEdit(row as unknown as WorkResource);
                } else {
                  handleRowEdit(row);
                }
              }}
            >
              {value || "-"}
            </span>
          );
        },
        show: (row) => {
          // @ts-ignore
          return !row.isResource; // Фақат ота қаторлар учун
        },
      },
      {
        id: "end",
        label: "Тугаш",
        accessor: "end",
        width: 10,
        editable: true,
        render: (value, row) => {
          // @ts-ignore
          const isResource = row.isResource;
          const isEditing = isResource 
            ? modifiedResources.includes(row.id)
            : modifiedRows.includes(row.id);

          if (isEditing) {
            const editValue = isResource
              ? ((editingResources[row.id] as any)?.end || value || "")
              : (editingData[row.id]?.end || value || "");

            return (
              <Input
                type="date"
                value={editValue}
                onChange={(e) => handleUniversalCellEdit(row.id, "end", e.target.value)}
                className="w-full h-8 text-xs"
                onClick={(e) => e.stopPropagation()}
              />
            );
          }

          return (
            <span 
              className="cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block"
              onClick={(e) => {
                e.stopPropagation();
                // @ts-ignore
                if (isResource) {
                  handleResourceRowEdit(row as unknown as WorkResource);
                } else {
                  handleRowEdit(row);
                }
              }}
            >
              {value || "-"}
            </span>
          );
        },
        show: (row) => {
          // @ts-ignore
          return !row.isResource; // Фақат ота қаторлар учун
        },
      },
    ],
    actions: [
      {
        label: "Ресурс қўшиш",
        icon: <Plus size={16} />,
        variant: "outline",
        onClick: (row) => {
          handleAddResourceToWorkOrder(row.id);
        },
        show: (row) => {
          // @ts-ignore
          return !row.isResource && workResources[row.id] !== undefined;
        },
      },
      {
        label: "Сақлаш",
        icon: <Save size={16} />,
        variant: "default",
        onClick: (row) => {
          // @ts-ignore
          if (row.isResource) {
            handleSaveResource(row as unknown as WorkResource);
          } else {
            handleSaveRow(row.id);
          }
        },
        show: (row) => {
          // @ts-ignore
          if (row.isResource) {
            return modifiedResources.includes(row.id);
          }
          return modifiedRows.includes(row.id);
        },
      },
      {
        label: "Бекор қилиш",
        icon: <X size={16} />,
        variant: "outline",
        onClick: (row) => {
          // @ts-ignore
          if (row.isResource) {
            handleCancelResourceEdit(row as unknown as WorkResource);
          } else {
            handleCancelEdit(row.id);
          }
        },
        show: (row) => {
          // @ts-ignore
          if (row.isResource) {
            return modifiedResources.includes(row.id);
          }
          return modifiedRows.includes(row.id);
        },
      },
      {
        label: "Ўчириш",
        icon: <Trash2 size={16} />,
        variant: "destructive",
        onClick: (row) => {
          // @ts-ignore
          if (row.isResource) {
            handleDeleteResource(row as unknown as WorkResource);
          } else {
            handleDeleteClick(row.id);
          }
        },
        show: (row) => {
          // @ts-ignore
          if (row.isResource) {
            return !modifiedResources.includes(row.id);
          }
          return !modifiedRows.includes(row.id);
        },
      },
    ],
    enableSelection: true,
    enablePagination: true,
    itemsPerPage: size,
    onRowClick: handleRowEdit,
  };

  // ======================================
  // RENDER
  // ======================================

  if (loading && workOrders.length === 0) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Юкланмоқда...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold mb-2">Хатолик юз берди</p>
          <p>{error}</p>
          <Button onClick={refetch} className="mt-4">
            Қайта юклаш
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Navbar */}
      <div className="bg-white border-b shadow-sm py-3 px-4">
        <div className="flex justify-between items-center gap-3">
          {/* Left side - Search */}
          <div className="flex gap-2 items-center">
            <div className="relative w-[400px]">
          <Search
            className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400"
            size={16}
          />
          <Input
            placeholder="Қидириш..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
            className="pl-9 h-9"
          />
            </div>
        </div>

          {/* Right side - Add Button (permission-based) */}
          <div className="flex items-center gap-3">
            {canCreate && (
              <Button
                onClick={handleAddNew}
                className="flex items-center gap-2 bg-[#635bff] hover:bg-[#7200e0] text-white h-9"
              >
                <Plus size={16} />
                Янги қўшиш
              </Button>
            )}
          </div>
        </div>
      </div>

     

      {/* Table */}
      <DataTree
        data={allDisplayData}
        config={tableConfig}
        selectedRows={selectedRows}
        onCellEdit={handleUniversalCellEdit}
        onExpand={handleToggleExpand}
        modifiedRows={[...modifiedRows, ...modifiedResources]}
      />

      {/* Pagination */}
      {metadata.total > size && (
        <div className="bg-white border-t px-4 py-3 flex items-center justify-between">
          <div className="text-sm text-gray-600">
            {page * size + 1}-{Math.min((page + 1) * size, metadata.total)} /{" "}
            {metadata.total}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={page === 0}
            >
              Олдинги
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setPage((p) => p + 1)}
              disabled={(page + 1) * size >= metadata.total}
            >
              Кейинги
            </Button>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ишончингиз комилми?"
        description={
          deleteDialog.type === "single"
            ? "Иш сўрови ўчирилади. Бу амални қайтариб бўлмайди."
            : `${selectedRows.length} та иш сўрови ўчирилади. Бу амални қайтариб бўлмайди.`
        }
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    </div>
  );
};

export default WorkRequest;
