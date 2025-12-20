import { Plus, Trash2, Save, X, Search, Settings2 } from 'lucide-react';
import { useState, useEffect, useMemo, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { permissions } from '@/shared/common/permissionApi';
import { Input } from '@/components/ui/input';
import { DataTree } from '@/components/common/TreeTable';
import { ConfirmDialog } from '@/components/common/AlertDialog/ConfirmDialog';
import { useAppToast } from '@/components/common/Toast';
import { EditableCombobox } from '@/components/common/EditableCombobox';
import { ColumnVisibilityDialog } from '@/components/common/ColumnVisibilityDialog';
import { WorkOrderCreateDialog } from './WorkOrderCreateDialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { useWorkRequestColumns } from '../hooks/useWorkRequestColumns';
import { useWorkRequest } from '../hooks/useWorkRequest';
import {
  getWorkResources,
  createWorkResource,
  updateWorkResource,
  deleteWorkResource,
  getWorkTypes,
  getResourceTypes,
  getChiefStaffs,
  getBuildingSections,
  updateRequisitionStatus,
  type WorkResourceCreateRequest,
  type WorkResourceUpdateRequest,
  type WorkType,
  type Staff,
  type BuildingSection,
} from '../api/workRequestApi';
import type {
  WorkOrder,
  WorkResource,
  WorkOrderCreateRequest,
  WorkOrderUpdateRequest,
} from '../types';
import type { DataTableConfig } from '@/components/common/DataTable/types';
import { TablePagination } from '@/components/common/TablePagination';
import { useDynamicHeight } from '@/hooks/useDynamicHeight';

const WorkRequest = () => {
  const toast = useAppToast();

  // States
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(20);
  const [selectedRows, setSelectedRows] = useState<number[]>([]);
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<
    Record<number, Partial<WorkOrder>>
  >({});

  // Filter States
  const [searchText, setSearchText] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [canCreate, setCanCreate] = useState<boolean>(false);
  const [canUpdate, setCanUpdate] = useState<boolean>(false);
  const [canUpdateStatus, setCanUpdateStatus] = useState<boolean>(false);
  const [canDelete, setCanDelete] = useState<boolean>(false);

  // Expandable Rows States (Resources - children)
  const [workResources, setWorkResources] = useState<
    Record<number, WorkResource[]>
  >({});

  // Resource editing states
  const [modifiedResources, setModifiedResources] = useState<number[]>([]);
  const [editingResources, setEditingResources] = useState<
    Record<number, Partial<WorkResource>>
  >({});

  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    type: 'single' | 'multiple';
    id?: number;
  }>({ open: false, type: 'single' });

  // Column visibility dialog
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] =
    useState(false);

  // Create dialog state
  const [createDialogOpen, setCreateDialogOpen] = useState(false);

  // Lookup data states
  const [workTypes, setWorkTypes] = useState<WorkType[]>([]);
  const [resourceTypes, setResourceTypes] = useState<WorkType[]>([]);
  const [chiefStaffs, setChiefStaffs] = useState<Staff[]>([]);
  const [buildingSections, setBuildingSections] = useState<BuildingSection[]>(
    []
  );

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
    status:
      selectedStatus && selectedStatus !== 'all' ? selectedStatus : undefined,
  });

  // Fetch lookup data on mount
  useEffect(() => {
    const fetchLookupData = async () => {
      try {
        const [workTypesRes, resourceTypesRes, staffsRes, sectionsRes] =
          await Promise.all([
            getWorkTypes({ size: 10 }),
            getResourceTypes({ size: 10 }),
            getChiefStaffs(),
            getBuildingSections({ size: 10 }),
          ]);
        setWorkTypes(workTypesRes.data || []);
        setResourceTypes(resourceTypesRes.data || []);
        setChiefStaffs(staffsRes.data || []);
        setBuildingSections(sectionsRes.data || []);
      } catch (err) {
        console.error('Error fetching lookup data:', err);
      }
    };

    fetchLookupData();
  }, []);

  // Fetch permissions for workrequest (controls Add button visibility, editing, status editing, and delete)
  useEffect(() => {
    const loadPermissions = async () => {
      try {
        const res = await permissions();
        const list = res?.data || [];
        const item = list.find((p: any) => p?.name === 'workrequest');
        const isCreate = Boolean(item?.permission?.isCreate);
        const isUpdate = Boolean(item?.permission?.isUpdate);
        const isUpdateStatus = Boolean(item?.permission?.isUpdateStatus);
        const isDelete = Boolean(item?.permission?.isDelete);

        console.log('WorkRequest Permissions:', {
          isCreate,
          isUpdate,
          isUpdateStatus,
          isDelete,
          item,
        });

        setCanCreate(isCreate);
        setCanUpdate(isUpdate);
        setCanUpdateStatus(isUpdateStatus);
        setCanDelete(isDelete);
      } catch (e) {
        console.error('Error loading permissions:', e);
        setCanCreate(false);
        setCanUpdate(false);
        setCanUpdateStatus(false);
        setCanDelete(false);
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

  // ======================================
  // WORK ORDER HANDLERS
  // ======================================

  const handleAddNew = () => {
    setCreateDialogOpen(true);
  };

  const handleCreateSubmit = async (data: WorkOrderCreateRequest) => {
    const result = await createWorkOrder(data);
    if (result.success) {
      toast.success('Муваффақиятли', 'Иш сўрови қўшилди');
      refetch();
    }
    return result;
  };

  const handleCellEdit = (
    id: number | string,
    field: keyof WorkOrder,
    value: any
  ) => {
    const numId = typeof id === 'string' ? parseInt(id) : id;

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
    const numId = typeof id === 'string' ? parseInt(id) : id;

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
      toast.error('Хатолик', 'Ўзгаришлар топилмади');
      return;
    }

    const mergedData = { ...originalWorkOrder, ...editedData };

    // Validation
    if (!mergedData.workTypeId || mergedData.workTypeId <= 0) {
      toast.error('Хатолик', 'Иш тури мажбурий');
      return;
    }

    if (!mergedData.boosId || mergedData.boosId <= 0) {
      toast.error('Хатолик', 'Масъул мажбурий');
      return;
    }

    if (!mergedData.amount || mergedData.amount <= 0) {
      toast.error('Хатолик', 'Миқдор мусбат сон бўлиши керак');
      return;
    }

    if (!mergedData.start) {
      toast.error('Хатолик', 'Бошланиш санаси мажбурий');
      return;
    }

    if (!mergedData.end) {
      toast.error('Хатолик', 'Тугаш санаси мажбурий');
      return;
    }

    if (!mergedData.buildingSectionId) {
      toast.error('Хатолик', 'Объект бўлими мажбурий');
      return;
    }

    // Update existing work order
    if (id > 0) {
      // Update existing work order
      // Endpoint: /foreman/works/orders/{id} - id yuborish kerak
      const updateData: WorkOrderUpdateRequest = {
        workTypeId: mergedData.workTypeId,
        bossName: mergedData.bossName || '',
        boosId: mergedData.boosId,
        unitId: mergedData.unitId || 0,
        amount: mergedData.amount,
        unitPrice: mergedData.unitPrice || 0,
        moneyTypeId: mergedData.moneyTypeId || 1,
        requiredWorkId: mergedData.requiredWorkId || 0,
        requisitionId:
          originalWorkOrder?.requisitionId || originalWorkOrder?.id || id,
        start: mergedData.start,
        end: mergedData.end,
        status:
          mergedData.status ||
          mergedData.requisitionStatus ||
          originalWorkOrder?.status ||
          originalWorkOrder?.requisitionStatus,
        comment: mergedData.comment || originalWorkOrder?.comment || null,
      };

      try {
        const result = await updateWorkOrder(id, updateData);
        if (result.success) {
          toast.success('Муваффақиятли', 'Иш сўрови янгиланди');
          setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
          setEditingData((prev) => {
            const newData = { ...prev };
            delete newData[id];
            return newData;
          });
        } else {
          toast.error('Хатолик', result.error || 'Янгилашда хатолик');
        }
      } catch (error: any) {
        console.error('Update error:', error);
        const errorMessage =
          error?.response?.data?.message ||
          error.message ||
          'Янгилашда хатолик';
        toast.error('Хатолик', errorMessage);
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
      toast.success('Ўчирилди', 'Янги қатор бекор қилинди');
      return;
    }
    setDeleteDialog({ open: true, type: 'single', id });
  };

  // Handle status update
  const handleStatusUpdate = async (
    requisitionId: number,
    newStatus: string
  ) => {
    try {
      await updateRequisitionStatus(requisitionId, newStatus);
      toast.success('Муваффақиятли', 'Статус янгиланди');
      // Refetch data to get updated status
      refetch();
    } catch (error: any) {
      console.error('Status update error:', error);
      const errorMessage =
        error?.response?.data?.message ||
        error.message ||
        'Статусни янгилашда хатолик';
      toast.error('Хатолик', errorMessage);
    }
  };

  const confirmDelete = async () => {
    if (deleteDialog.type === 'single' && deleteDialog.id) {
      const result = await deleteWorkOrder(deleteDialog.id);
      if (result.success) {
        toast.success('Муваффақиятли', 'Иш сўрови ўчирилди');
        setSelectedRows([]);
      } else {
        toast.error('Хатолик', result.error || 'Ўчиришда хатолик');
      }
    } else if (deleteDialog.type === 'multiple') {
      let successCount = 0;
      for (const id of selectedRows) {
        if (id > 0) {
          const result = await deleteWorkOrder(id);
          if (result.success) successCount++;
        }
      }

      if (successCount > 0) {
        toast.success('Муваффақиятли', `${successCount} та иш сўрови ўчирилди`);
        setSelectedRows([]);
      }
    }
    setDeleteDialog({ open: false, type: 'single' });
  };

  const handleRowEdit = (row: WorkOrder) => {
    // Check permission for update
    if (!canUpdate) {
      return;
    }

    if (
      row.requisitionStatus === 'REJECTED' ||
      row.requisitionStatus === 'ACCEPTED'
    ) {
      return;
    }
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

    setModifiedRows(() => [row.id]);
    setEditingData(() => ({
      [row.id]: { ...row },
    }));
  };

  const handleResourceRowEdit = (resource: WorkResource) => {
    // Check permission for update
    if (!canUpdate) {
      return;
    }

    if (
      resource.requisitionStatus === 'REJECTED' ||
      resource.requisitionStatus === 'ACCEPTED'
    ) {
      return;
    }

    if (modifiedResources.includes(resource.id)) {
      return;
    }

    if (resource.id < 0) {
      return;
    }

    setModifiedResources(() => [resource.id]);
    setEditingResources(() => ({
      [resource.id]: { ...resource },
    }));
  };

  // Toggle expand/collapse work resources
  const handleToggleExpand = async (workOrderId: number | string) => {
    const numId =
      typeof workOrderId === 'string' ? parseInt(workOrderId) : workOrderId;

    // Find the work order to get requisitionId
    const workOrder = workOrders.find((wo) => wo.id === numId);
    const requisitionId = workOrder?.requisitionId || workOrder?.id || numId;

    if (!workResources[numId]) {
      try {
        const response = await getWorkResources(requisitionId);
        const resourcesWithWorkOrderId = (response.data || []).map(
          (resource: WorkResource) => ({
            ...resource,
            workOrderId: numId,
          })
        );
        setWorkResources((prev) => ({
          ...prev,
          [numId]: resourcesWithWorkOrderId,
        }));
      } catch (error) {
        console.error('Error loading work resources:', error);
        toast.error('Хатолик', 'Ресурсларни юклашда хатолик');
      }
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
      moneyType: 'UZS',
      workOrderId: workOrderId,
      isResource: true,
      requisitionStatus: 'PENDING',
    };

    setWorkResources((prev) => ({
      ...prev,
      [workOrderId]: [...(prev[workOrderId] || []), newResource],
    }));

    setEditingResources((prev) => ({ ...prev, [newResourceId]: newResource }));
    setModifiedResources((prev) => [...prev, newResourceId]);

    toast.success('Янги ресурс қўшилди', 'Маълумотларни тўлдиринг ва сақланг');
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
      toast.error('Хатолик', 'Ўзгаришлар топилмади');
      return;
    }

    const mergedData: WorkResource = { ...resource, ...editedData };

    // Validation
    if (!mergedData.resourceTypeId || mergedData.resourceTypeId <= 0) {
      toast.error('Хатолик', 'Ресурс тури мажбурий');
      return;
    }

    if (!mergedData.amount || mergedData.amount <= 0) {
      toast.error('Хатолик', 'Миқдор мусбат сон бўлиши керак');
      return;
    }

    if (!mergedData.unitPrice || mergedData.unitPrice <= 0) {
      toast.error('Хатолик', 'Нарх мусбат сон бўлиши керак');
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
        toast.success('Муваффақиятли', 'Ресурс қўшилди');

        // Reload resources - use requisitionId if available
        const workOrder = workOrders.find(
          (wo) => wo.id === mergedData.workOrderId
        );
        const requisitionId =
          workOrder?.requisitionId || mergedData.workOrderId!;
        const response = await getWorkResources(requisitionId);
        const resourcesWithWorkOrderId = (response.data || []).map(
          (r: WorkResource) => ({
            ...r,
            workOrderId: mergedData.workOrderId!,
          })
        );
        setWorkResources((prev) => ({
          ...prev,
          [mergedData.workOrderId!]: resourcesWithWorkOrderId,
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
        toast.success('Муваффақиятли', 'Ресурс янгиланди');

        // Reload resources - use requisitionId if available
        const workOrder = workOrders.find(
          (wo) => wo.id === mergedData.workOrderId
        );
        const requisitionId =
          workOrder?.requisitionId || mergedData.workOrderId!;
        const response = await getWorkResources(requisitionId);
        const resourcesWithWorkOrderId = (response.data || []).map(
          (r: WorkResource) => ({
            ...r,
            workOrderId: mergedData.workOrderId!,
          })
        );
        setWorkResources((prev) => ({
          ...prev,
          [mergedData.workOrderId!]: resourcesWithWorkOrderId,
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
      console.error('Resource save error:', error);
      const errorMessage =
        error?.response?.data?.message || error.message || 'Сақлашда хатолик';
      toast.error('Хатолик', errorMessage);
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
          prev[resource.workOrderId!]?.filter((r) => r.id !== resource.id) ||
          [],
      }));
    }
  };

  const handleDeleteResource = async (resource: WorkResource) => {
    if (resource.id < 0) {
      handleCancelResourceEdit(resource);
      toast.success('Ўчирилди', 'Янги ресурс бекор қилинди');
      return;
    }

    try {
      await deleteWorkResource(resource.id);
      toast.success('Муваффақиятли', 'Ресурс ўчирилди');

      // Reload resources - use requisitionId if available
      if (resource.workOrderId) {
        const workOrder = workOrders.find(
          (wo) => wo.id === resource.workOrderId
        );
        const requisitionId = workOrder?.requisitionId || resource.workOrderId;
        const response = await getWorkResources(requisitionId);
        const resourcesWithWorkOrderId = (response.data || []).map(
          (r: WorkResource) => ({
            ...r,
            workOrderId: resource.workOrderId!,
          })
        );
        setWorkResources((prev) => ({
          ...prev,
          [resource.workOrderId!]: resourcesWithWorkOrderId,
        }));
      }
    } catch (error: any) {
      console.error('Resource delete error:', error);
      const errorMessage =
        error?.response?.data?.message || error.message || 'Ўчиришда хатолик';
      toast.error('Хатолик', errorMessage);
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
          const resourceType = resourceTypes.find(
            (rt) => rt.id === resourceData.resourceTypeId
          );

          return {
            ...resourceData,
            id: resource.id,
            resourceTypeId: resourceData.resourceTypeId,
            resourceTypeName:
              resourceData.resourceTypeName || resourceType?.name,
            unit: resourceData.unit || '', // Иш бирлиги
            unitId: resourceData.unitId || 0,
            unitPrice: resourceData.unitPrice,
            amount: resourceData.amount,
            moneyTypeId: resourceData.moneyTypeId,
            moneyType: resourceData.moneyType,
            workOrderId: resource.workOrderId || workOrder.id,
            isResource: true,
            code: resourceData.code || '', // Resource code
            sourceFromName: resourceData.sourceFromName || null, // Source name
            sourceFromId: resourceData.sourceFromId || 0, // Source ID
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

  const tableConfig: DataTableConfig<WorkOrder> = useMemo(
    () => ({
      columns: [
        {
          id: 'code',
          label: 'Код',
          accessor: 'workCode' as keyof WorkOrder,
          width: 10,
          editable: false,
          render: (_value, row) => {
            // @ts-ignore
            const isResource = row.isResource;

            if (isResource) {
              // For resources, show code
              const code = (row as any).code || '-';
              return (
                <span className="font-mono text-xs text-gray-600">{code}</span>
              );
            }

            // For work orders, show workCode
            const workCode = (row as any).workCode || '-';
            return (
              <span className="font-mono text-xs text-gray-600">
                {workCode}
              </span>
            );
          },
        },
        {
          id: 'workType',
          label: 'Иш тури',
          accessor: 'workType',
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
                const editResourceTypeId =
                  (editingResources[row.id] as any)?.resourceTypeId ??
                  (row as any).resourceTypeId;

                return (
                  <div onClick={(e) => e.stopPropagation()}>
                    <EditableCombobox
                      value={String(editResourceTypeId || '')}
                      options={resourceTypeOptions}
                      onChange={(newValue) => {
                        const resourceType = resourceTypes.find(
                          (rt) => rt.id === Number(newValue)
                        );
                        if (resourceType) {
                          handleUniversalCellEdit(
                            row.id,
                            'resourceTypeId',
                            resourceType.id
                          );
                          handleUniversalCellEdit(
                            row.id,
                            'resourceTypeName',
                            resourceType.name
                          );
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
                const editWorkTypeId =
                  editingData[row.id]?.workTypeId ?? row.workTypeId;

                return (
                  <div onClick={(e) => e.stopPropagation()}>
                    <EditableCombobox
                      value={String(editWorkTypeId || '')}
                      options={workTypeOptions}
                      onChange={(newValue) => {
                        const workType = workTypes.find(
                          (wt) => wt.id === Number(newValue)
                        );
                        if (workType) {
                          handleUniversalCellEdit(
                            row.id,
                            'workTypeId',
                            workType.id
                          );
                          handleUniversalCellEdit(
                            row.id,
                            'workType',
                            workType.name
                          );
                          // Also set unit info
                          handleUniversalCellEdit(
                            row.id,
                            'unit',
                            workType.unit
                          );
                          handleUniversalCellEdit(
                            row.id,
                            'unitId',
                            workType.unit_id
                          );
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

            // Get display value
            const displayValue = isResource
              ? (row as any).resourceTypeName || '-'
              : value || '-';

            // Slice long text to 50 characters
            const maxLength = 30;
            const truncatedValue =
              typeof displayValue === 'string' &&
              displayValue.length > maxLength
                ? displayValue.slice(0, maxLength) + '...'
                : displayValue;

            return (
              <span
                className="cursor-pointer hover:bg-gray-100 px-2 py-1 rounded block truncate"
                onClick={(e) => {
                  e.stopPropagation();
                  // @ts-ignore
                  if (isResource) {
                  } else {
                    handleRowEdit(row);
                  }
                }}
                title={displayValue || ''}
              >
                {truncatedValue}
              </span>
            );
          },
        },
        {
          id: 'amount',
          label: 'Миқдор',
          accessor: 'amount',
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
                ? editingResources[row.id]?.amount ?? value ?? 0
                : editingData[row.id]?.amount ?? value ?? 0;

              return (
                <Input
                  type="number"
                  value={editValue}
                  onChange={(e) =>
                    handleUniversalCellEdit(
                      row.id,
                      'amount',
                      Number(e.target.value)
                    )
                  }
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
                {Number(value).toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 3,
                }) || 0}
              </span>
            );
          },
        },
        {
          id: 'unitPrice',
          label: 'Бирлик нархи',
          accessor: 'unitPrice',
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
                ? editingResources[row.id]?.unitPrice ?? value ?? 0
                : editingData[row.id]?.unitPrice ?? value ?? 0;

              return (
                <Input
                  type="number"
                  value={editValue}
                  onChange={(e) =>
                    handleUniversalCellEdit(
                      row.id,
                      'unitPrice',
                      Number(e.target.value)
                    )
                  }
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
                {value
                  ? value.toLocaleString('en-US', {
                      minimumFractionDigits: 0,
                      maximumFractionDigits: 3,
                    })
                  : '0'}
              </span>
            );
          },
        },
        {
          id: 'total',
          label: 'Умумий сумма',
          accessor: 'amount',
          width: 12,
          editable: false,
          render: (_value, row) => {
            // @ts-ignore
            const isResource = row.isResource;
            const amount = isResource
              ? editingResources[row.id]?.amount ?? row.amount ?? 0
              : editingData[row.id]?.amount ?? row.amount ?? 0;
            const unitPrice = isResource
              ? editingResources[row.id]?.unitPrice ?? row.unitPrice ?? 0
              : editingData[row.id]?.unitPrice ?? row.unitPrice ?? 0;
            const total = (amount || 0) * (unitPrice || 0);

            return (
              <span className="font-semibold text-gray-900">
                {total.toLocaleString('en-US', {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 3,
                })}
              </span>
            );
          },
        },
        {
          id: 'unit',
          label: 'Иш бирлиги',
          accessor: 'unit',
          width: 10,
          editable: false,
          render: (value, row) => {
            // @ts-ignore
            const isResource = row.isResource;

            // For resources, show unit
            if (isResource) {
              const unit = (row as any).unit || '-';
              return (
                <span className="text-gray-700 uppercase text-xs">{unit}</span>
              );
            }

            // For work orders, show unit
            return (
              <span className="text-gray-700 uppercase text-xs">
                {value || row.unit || '-'}
              </span>
            );
          },
        },
        {
          id: 'status',
          label: 'Статус',
          accessor: 'requisitionStatus',
          width: 10,
          editable: true,
          render: (_value, row) => {
            // @ts-ignore
            const isResource = row.isResource;
            if (isResource) {
              return null; // Resources don't have status
            }

            // Use requisitionStatus as primary, fallback to status or PENDING
            const status = row.requisitionStatus || row.status || 'PENDING';
            const statusUpper = String(status).toUpperCase();

            const isCompleted = statusUpper === 'COMPLETED';
            const isAccepted = statusUpper === 'ACCEPTED';
            const isRejected = statusUpper === 'REJECTED';
            const isSend = statusUpper === 'SEND';

            const requisitionId = row.requisitionId || row.id;

            // Determine status class for styling
            let statusClass =
              'bg-amber-50 text-amber-700 border border-amber-200';
            let statusLabel = 'Kutilmoqda';

            if (isCompleted) {
              statusClass = 'bg-blue-50 text-blue-700 border border-blue-200';
              statusLabel = 'Tugallandi';
            } else if (isAccepted) {
              statusClass =
                'bg-green-50 text-green-700 border border-green-200';
              statusLabel = 'Tasdiqlandi';
            } else if (isRejected) {
              statusClass = 'bg-red-50 text-red-700 border border-red-200';
              statusLabel = 'Rad etildi';
            } else if (isSend) {
              statusClass = 'bg-blue-50 text-blue-700 border border-blue-200';
              statusLabel = "Jo'natildi";
            }

            // Agar ACCEPTED yoki REJECTED bo'lsa va canUpdateStatus true bo'lsa, Select ko'rsatamiz
            if ((isAccepted || isRejected) && canUpdateStatus) {
              return (
                <div onClick={(e) => e.stopPropagation()}>
                  <Select
                    value={statusUpper}
                    onValueChange={(val) => {
                      // ACCEPTED va REJECTED o'rtasida o'zgartirish mumkin
                      if (val === 'ACCEPTED' || val === 'REJECTED') {
                        handleStatusUpdate(requisitionId, val);
                      }
                    }}
                  >
                    <SelectTrigger
                      className={`h-7 px-2.5 text-xs font-medium ${statusClass} border-0 cursor-pointer`}
                    >
                      <SelectValue placeholder={statusLabel} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ACCEPTED">Tasdiqlandi</SelectItem>
                      <SelectItem value="REJECTED">Rad etildi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              );
            }

            // Agar ACCEPTED yoki REJECTED bo'lsa lekin canUpdateStatus false bo'lsa, oddiy badge ko'rsatamiz
            if (isAccepted || isRejected) {
              return (
                <div onClick={(e) => e.stopPropagation()}>
                  <span
                    className={`inline-block px-2 py-1 text-xs font-medium rounded ${statusClass}`}
                  >
                    {statusLabel}
                  </span>
                </div>
              );
            }

            // Agar canUpdateStatus true bo'lsa, Select ko'rsatamiz (PENDING, SEND, COMPLETED uchun)
            // workrequest -> permission -> isUpdateStatus true bo'lsa, status o'zgartirish imkoni bo'ladi
            if (canUpdateStatus) {
              // PENDING va SEND uchun ACCEPTED va REJECTED ga o'zgartirish mumkin
              // COMPLETED uchun faqat ko'rsatish
              const canChangeToAcceptedRejected =
                isSend || statusUpper === 'PENDING';

              return (
                <div onClick={(e) => e.stopPropagation()}>
                  <Select
                    value={statusUpper}
                    onValueChange={(val) => {
                      if (
                        canChangeToAcceptedRejected &&
                        (val === 'ACCEPTED' || val === 'REJECTED')
                      ) {
                        handleStatusUpdate(requisitionId, val);
                      } else if (val === 'SEND' && statusUpper === 'PENDING') {
                        handleStatusUpdate(requisitionId, val);
                      } else if (
                        val === 'PENDING' &&
                        (statusUpper === 'SEND' ||
                          statusUpper === 'ACCEPTED' ||
                          statusUpper === 'REJECTED')
                      ) {
                        handleStatusUpdate(requisitionId, val);
                      }
                    }}
                    disabled={
                      !canChangeToAcceptedRejected &&
                      statusUpper === 'COMPLETED'
                    }
                  >
                    <SelectTrigger
                      className={`h-7 px-2.5 text-xs font-medium ${statusClass} border-0 cursor-pointer`}
                    >
                      <SelectValue placeholder={statusLabel} />
                    </SelectTrigger>
                    <SelectContent>
                      {/* Current status option - always show */}
                      <SelectItem value={statusUpper}>{statusLabel}</SelectItem>

                      {canChangeToAcceptedRejected && (
                        <>
                          <SelectItem value="ACCEPTED">Tasdiqlandi</SelectItem>
                          <SelectItem value="REJECTED">Rad etildi</SelectItem>
                        </>
                      )}
                      {statusUpper === 'PENDING' && (
                        <SelectItem value="SEND">Jo'natildi</SelectItem>
                      )}
                      {(statusUpper === 'SEND' ||
                        statusUpper === 'ACCEPTED' ||
                        statusUpper === 'REJECTED') && (
                        <SelectItem value="PENDING">Kutilmoqda</SelectItem>
                      )}
                    </SelectContent>
                  </Select>
                </div>
              );
            }

            // Boshqa barcha holatlar (canUpdateStatus false) uchun faqat badge ko'rsatamiz
            return (
              <div onClick={(e) => e.stopPropagation()}>
                <span
                  className={`inline-block px-2 py-1 text-xs font-medium rounded ${statusClass}`}
                >
                  {statusLabel}
                </span>
              </div>
            );
          },
          show: (row) => {
            // @ts-ignore
            return !row.isResource; // Фақат ота қаторлар учун
          },
        },
        {
          id: 'bossName',
          label: 'Масъул',
          accessor: 'bossName',
          width: 10,
          editable: true,
          render: (value, row) => {
            // @ts-ignore
            const isResource = row.isResource;
            const isEditing = isResource
              ? modifiedResources.includes(row.id)
              : modifiedRows.includes(row.id);

            if (isEditing) {
              if (isResource) {
                return <span className="text-xs text-gray-400">{value}</span>;
              }
              const editBoosId = isResource
                ? (editingResources[row.id] as any)?.boosId ?? row.boosId
                : editingData[row.id]?.boosId ?? row.boosId;

              return (
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableCombobox
                    value={String(editBoosId || '')}
                    options={chiefStaffOptions}
                    onChange={(newValue) => {
                      const staff = chiefStaffs.find(
                        (s) => s.id === Number(newValue)
                      );
                      if (staff) {
                        handleUniversalCellEdit(row.id, 'boosId', staff.id);
                        handleUniversalCellEdit(
                          row.id,
                          'bossName',
                          staff.fullName
                        );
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
                {value || '-'}
              </span>
            );
          },
        },
        {
          id: 'buildingName',
          label: 'Объект / Бўлим',
          accessor: 'buildingName',
          width: 12,
          editable: true,
          render: (value, row) => {
            // @ts-ignore
            const isResource = row.isResource;
            if (isResource) {
              return <span className="text-xs text-gray-400">-</span>;
            }
            // Work orders uchun
            const isEditing = modifiedRows.includes(row.id);
            if (isEditing) {
              const editBuildingSectionId =
                editingData[row.id]?.buildingSectionId ?? row.buildingSectionId;
              return (
                <div onClick={(e) => e.stopPropagation()}>
                  <EditableCombobox
                    value={String(editBuildingSectionId || '')}
                    options={buildingSectionOptions}
                    onChange={(newValue) => {
                      const section = buildingSections.find(
                        (s) => s.id === Number(newValue)
                      );
                      if (section) {
                        handleUniversalCellEdit(
                          row.id,
                          'buildingSectionId',
                          section.id
                        );
                        handleUniversalCellEdit(
                          row.id,
                          'buildingSectionName',
                          section.name
                        );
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
                  handleRowEdit(row);
                }}
              >
                <div className="font-medium">{value || '-'}</div>
                {sectionName && (
                  <div className="text-xs text-gray-500">{sectionName}</div>
                )}
              </div>
            );
          },
        },
        {
          id: 'start',
          label: 'Бошланиш',
          accessor: 'start',
          width: 10,
          editable: true,
          render: (value, row) => {
            // @ts-ignore
            const isResource = row.isResource;
            if (isResource) {
              return <span className="text-xs text-gray-400">-</span>;
            }
            // Work orders uchun
            const isEditing = modifiedRows.includes(row.id);
            if (isEditing) {
              const editValue = editingData[row.id]?.start || value || '';
              return (
                <Input
                  type="date"
                  value={editValue}
                  onChange={(e) =>
                    handleUniversalCellEdit(row.id, 'start', e.target.value)
                  }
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
                  handleRowEdit(row);
                }}
              >
                {value || '-'}
              </span>
            );
          },
        },
        {
          id: 'end',
          label: 'Тугаш',
          accessor: 'end',
          width: 10,
          editable: true,
          render: (value, row) => {
            // @ts-ignore
            const isResource = row.isResource;
            if (isResource) {
              return <span className="text-xs text-gray-400">-</span>;
            }
            // Work orders uchun
            const isEditing = modifiedRows.includes(row.id);
            if (isEditing) {
              const editValue = editingData[row.id]?.end || value || '';
              return (
                <Input
                  type="date"
                  value={editValue}
                  onChange={(e) =>
                    handleUniversalCellEdit(row.id, 'end', e.target.value)
                  }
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
                  handleRowEdit(row);
                }}
              >
                {value || '-'}
              </span>
            );
          },
        },
      ],
      actions: [
        //   {
        //     label: "Ресурс қўшиш",
        //     icon: <Plus size={16} />,
        //     variant: "outline",
        //     onClick: (row) => {
        //       handleAddResourceToWorkOrder(row.id);
        //     },
        //     show: (row) => {
        //       // @ts-ignore
        //       return !row.isResource && workResources[row.id] !== undefined;
        //     },
        //   },
        {
          label: 'Сақлаш',
          icon: <Save size={16} className="text-green-600" />,
          variant: 'default',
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
          label: 'Бекор қилиш',
          icon: <X size={16} className="text-red-600" />,
          variant: 'outline',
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
          label: 'Ўчириш',
          icon: <Trash2 size={16} className="text-red-600" />,
          variant: 'destructive',
          onClick: (row) => {
            // @ts-ignore
            if (row.isResource) {
              handleDeleteResource(row as unknown as WorkResource);
            } else {
              handleDeleteClick(row.id);
            }
          },
          show: (row) => {
            // Check permission for delete
            if (!canDelete) {
              return false;
            }

            // @ts-ignore
            if (row.isResource) {
              return !modifiedResources.includes(row.id);
            }

            // Agar status ACCEPTED yoki REJECTED bo'lsa, o'chirish icon'ini ko'rsatma
            const status = row.requisitionStatus || row.status || '';
            const statusUpper = String(status).toUpperCase();
            const isAccepted = statusUpper === 'ACCEPTED';
            const isRejected = statusUpper === 'REJECTED';

            if (isAccepted || isRejected) {
              return false;
            }

            return !modifiedRows.includes(row.id);
          },
        },
      ],
      enableSelection: true,
      enablePagination: true,
      itemsPerPage: size,
      onRowClick: handleRowEdit,
    }),
    [
      modifiedRows,
      modifiedResources,
      editingData,
      editingResources,
      workTypeOptions,
      resourceTypeOptions,
      chiefStaffOptions,
      buildingSectionOptions,
      workTypes,
      resourceTypes,
      chiefStaffs,
      buildingSections,
      handleUniversalCellEdit,
      handleResourceRowEdit,
      handleRowEdit,
      handleStatusUpdate,
      handleAddResourceToWorkOrder,
      handleSaveResource,
      handleCancelResourceEdit,
      handleDeleteResource,
      handleSaveRow,
      handleCancelEdit,
      handleDeleteClick,
      workResources,
      size,
      canUpdate,
      canUpdateStatus,
      canDelete,
    ]
  );

  // Column visibility and ordering
  const {
    visibleColumns,
    columnOrder,
    onVisibleColumnsChange,
    onColumnOrderChange,
  } = useWorkRequestColumns(tableConfig.columns);

  const filtersRef = useRef<HTMLDivElement>(null);
  const tableHeight = useDynamicHeight(
    filtersRef as React.RefObject<HTMLElement>,
    {
      minHeight: 400,
      topOffset: 40,
    }
  );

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

  const gridCols =
    canCreate && metadata.total > 0
      ? 'grid-cols-7'
      : canCreate
      ? 'grid-cols-5'
      : metadata.total > 0
      ? 'grid-cols-6'
      : 'grid-cols-4';
  return (
    <div className="w-full">
      {/* Navbar */}
      <div
        ref={filtersRef}
        className="bg-white border-b shadow-sm py-1 sticky top-0 z-10"
      >
        <div className={`grid items-center gap-2 ${gridCols}`}>
          <div className="relative col-span-2">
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

          <Select
            value={selectedStatus}
            onValueChange={(value) => {
              setSelectedStatus(value);
              setPage(0); // Reset to first page when filter changes
            }}
          >
            <SelectTrigger className="h-9">
              <SelectValue placeholder="Статус" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Барча статус</SelectItem>
              <SelectItem value="PENDING">Kutilmoqda</SelectItem>
              <SelectItem value="SEND">Jo'natildi</SelectItem>
              <SelectItem value="ACCEPTED">Tasdiqlandi</SelectItem>
              <SelectItem value="REJECTED">Rad etildi</SelectItem>
            </SelectContent>
          </Select>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setColumnVisibilityDialogOpen(true)}
            className="h-9 flex items-center gap-2"
          >
            <Settings2 size={16} />
            Устунлар
          </Button>

          {/* Pagination */}
          {metadata.total > 0 && (
            <TablePagination
              className="col-span-2"
              page={page}
              size={size}
              total={metadata.total}
              onPageChange={setPage}
              onSizeChange={setSize}
            />
          )}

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

      {/* Table */}
      <div className="flex-1 overflow-auto" style={{ height: tableHeight }}>
        <DataTree
          data={allDisplayData}
          config={tableConfig}
          selectedRows={selectedRows}
          onCellEdit={handleUniversalCellEdit}
          onExpand={handleToggleExpand}
          modifiedRows={[...modifiedRows, ...modifiedResources]}
          storageKey="work-request-table-widths"
          visibleColumns={
            visibleColumns.length > 0 ? visibleColumns : undefined
          }
          columnOrder={columnOrder.length > 0 ? columnOrder : undefined}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
        />
      </div>

      {/* Column Visibility Dialog */}
      {visibleColumns.length > 0 && columnOrder.length > 0 && (
        <ColumnVisibilityDialog
          open={columnVisibilityDialogOpen}
          onOpenChange={setColumnVisibilityDialogOpen}
          columns={tableConfig.columns}
          visibleColumns={visibleColumns}
          columnOrder={columnOrder}
          onVisibleColumnsChange={onVisibleColumnsChange}
          onColumnOrderChange={onColumnOrderChange}
          storageKey="work-request-table-columns"
        />
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
        onConfirm={confirmDelete}
        title="Ишончингиз комилми?"
        description={
          deleteDialog.type === 'single'
            ? 'Иш сўрови ўчирилади. Бу амални қайтариб бўлмайди.'
            : `${selectedRows.length} та иш сўрови ўчирилади. Бу амални қайтариб бўлмайди.`
        }
        confirmText="Ўчириш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />

      {/* Create Dialog */}
      <WorkOrderCreateDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onSubmit={handleCreateSubmit}
      />
    </div>
  );
};

export default WorkRequest;
