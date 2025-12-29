import { useCallback } from 'react';
import type { TableWorkItem } from '../utils/workPlanUtils';
import type {
  WorkCreateRequest,
  ResourceCreateRequest,
  ResourceUpdateRequest,
  WorkUpdateRequest,
} from '../api/workplanApi';
import { applyFieldUpdateWithTotal } from '../utils/workPlanUtils';

interface UseWorkPlanHandlersParams {
  isReadOnly: boolean;
  ensureCanModify: () => boolean;
  data: TableWorkItem[];
  setData: React.Dispatch<React.SetStateAction<TableWorkItem[]>>;
  modifiedRows: Set<number>;
  setModifiedRows: React.Dispatch<React.SetStateAction<Set<number>>>;
  tempIdCounter: number;
  setTempIdCounter: React.Dispatch<React.SetStateAction<number>>;
  createWork: (data: WorkCreateRequest) => Promise<{ success: boolean }>;
  updateWork: (
    id: number,
    data: WorkUpdateRequest
  ) => Promise<{ success: boolean }>;
  deleteWork: (id: number) => Promise<{ success: boolean }>;
  createResourceItem: (
    data: ResourceCreateRequest
  ) => Promise<{ success: boolean }>;
  updateResourceItem: (
    id: number,
    data: ResourceUpdateRequest
  ) => Promise<{ success: boolean }>;
  deleteResourceItem: (id: number) => Promise<{ success: boolean }>;
  loadChildren: (parentId: number | string) => Promise<void>;
  toast: {
    error: (title: string, message: string) => void;
  };
}

export const useWorkPlanHandlers = ({
  isReadOnly,
  ensureCanModify,
  data: _data,
  setData,
  modifiedRows,
  setModifiedRows,
  tempIdCounter,
  setTempIdCounter,
  createWork,
  updateWork,
  deleteWork,
  createResourceItem,
  updateResourceItem,
  deleteResourceItem,
  loadChildren,
  toast,
}: UseWorkPlanHandlersParams) => {
  const handleCellEdit = useCallback(
    (id: string | number, field: keyof TableWorkItem, value: any) => {
      if (isReadOnly) return;

      const numericId = typeof id === 'string' ? parseInt(id) : id;

      // Agar boshqa qator edit qilingan bo'lsa, yangi qatorni edit qilishni bloklash
      if (modifiedRows.size > 0 && !modifiedRows.has(numericId)) {
        toast.error(
          'Хатолик',
          'Бир вақтда фақат битта қаторни таҳрирлаш мумкин'
        );
        return;
      }

      setData((prev) =>
        prev.map((item) => {
          if (item.id === numericId) {
            setModifiedRows((rows) => new Set(rows).add(numericId));
            return applyFieldUpdateWithTotal(item, field, value);
          }
          if (item.children && item.children.length > 0) {
            let childUpdated = false;
            const updatedChildren = item.children.map((child) => {
              if (child.id === numericId) {
                setModifiedRows((rows) => new Set(rows).add(numericId));
                childUpdated = true;
                return applyFieldUpdateWithTotal(child, field, value);
              }
              return child;
            });
            if (childUpdated) {
              return { ...item, children: updatedChildren };
            }
          }
          return item;
        })
      );
    },
    [isReadOnly, setData, setModifiedRows, modifiedRows, toast]
  );

  const handleSaveRow = useCallback(
    async (row: TableWorkItem) => {
      if (!ensureCanModify()) return;

      if (row.isResource) {
        if (row.id < 0) {
          const createData: ResourceCreateRequest = {
            type: row.categoryName || 'WORK',
            resourceCode: row.workCode,
            resourceName: row.workTypeName,
            unit: row.workTypeUnit || '',
            amount: row.amount,
            unitPrice: row.unitPrice || 0,
            moneyTypeId: row.moneyTypeId || 0,
            requiredWorkId: row.requiredWorkId || 0,
          };

          const result = await createResourceItem(createData);
          if (result.success) {
            setData((prev) =>
              prev.map((item) => {
                if (item.id === row.requiredWorkId && item.children) {
                  return {
                    ...item,
                    children: item.children.filter(
                      (child) => child.id !== row.id
                    ),
                  };
                }
                return item;
              })
            );
            setModifiedRows((rows) => {
              const newRows = new Set(rows);
              newRows.delete(row.id);
              return newRows;
            });
            if (row.requiredWorkId) {
              await loadChildren(row.requiredWorkId);
            }
          }
        } else {
          const updateData: ResourceUpdateRequest = {
            type: row.categoryName || 'WORK',
            resourceCode: row.workCode,
            resourceName: row.workTypeName,
            unit: row.workTypeUnit || '',
            amount: row.amount,
            unitPrice: row.unitPrice || 0,
            moneyTypeId: row.moneyTypeId || 0,
            requiredWorkId: row.requiredWorkId || 0,
          };
          const result = await updateResourceItem(row.id, updateData);
          if (result.success) {
            setModifiedRows((rows) => {
              const newRows = new Set(rows);
              newRows.delete(row.id);
              return newRows;
            });
          }
        }
      } else {
        if (row.id < 0) {
          const createData: WorkCreateRequest = {
            categoryName: row.categoryName,
            workCode: row.workCode,
            workTypeName: row.workTypeName,
            workTypeUnit: row.workTypeUnit,
            amount: row.amount,
            unitPrice: row.unitPrice || 0,
            moneyTypeId: row.moneyTypeId || null,
            status: row.status,
            buildingSectionId: row.buildingSectionId,
            start: row.start,
            end: row.end,
            comment: row.comment || null,
          };
          const result = await createWork(createData);
          if (result.success) {
            setData((prev) => prev.filter((item) => item.id !== row.id));
            setModifiedRows((rows) => {
              const newRows = new Set(rows);
              newRows.delete(row.id);
              return newRows;
            });
          }
        } else {
          const updateData: WorkUpdateRequest = {
            categoryName: row.categoryName,
            workCode: row.workCode,
            workTypeName: row.workTypeName,
            workTypeUnit: row.workTypeUnit,
            amount: row.amount,
            unitPrice: row.unitPrice || 0,
            moneyTypeId: row.moneyTypeId || null,
            status: row.status,
            buildingSectionId: row.buildingSectionId,
            start: row.start,
            end: row.end,
            comment: row.comment || null,
          };
          const result = await updateWork(row.id, updateData);
          if (result.success) {
            setModifiedRows((rows) => {
              const newRows = new Set(rows);
              newRows.delete(row.id);
              return newRows;
            });
          }
        }
      }
    },
    [
      ensureCanModify,
      createWork,
      updateWork,
      createResourceItem,
      updateResourceItem,
      setData,
      setModifiedRows,
      loadChildren,
    ]
  );

  const confirmDelete = useCallback(
    async (row: TableWorkItem) => {
      if (row.id < 0) {
        if (row.isResource) {
          setData((prev) =>
            prev.map((item) => {
              if (item.id === row.requiredWorkId && item.children) {
                return {
                  ...item,
                  children: item.children.filter(
                    (child) => child.id !== row.id
                  ),
                };
              }
              return item;
            })
          );
        } else {
          setData((prev) => prev.filter((item) => item.id !== row.id));
        }
        setModifiedRows((rows) => {
          const newRows = new Set(rows);
          newRows.delete(row.id);
          return newRows;
        });
      } else {
        row.isResource
          ? await deleteResourceItem(row.id)
          : await deleteWork(row.id);
      }
    },
    [deleteWork, deleteResourceItem, setData, setModifiedRows]
  );

  const handleDelete = useCallback(
    (row: TableWorkItem) => {
      if (!ensureCanModify()) return;
      // Dialog ochish uchun row'ni qaytarish - WorkPlan.tsx da dialog ochiladi
      return row;
    },
    [ensureCanModify]
  );

  const handleAddNew = useCallback(() => {
    if (!ensureCanModify()) return;
    const newRow: TableWorkItem = {
      id: tempIdCounter,
      categoryName: '',
      workCode: '',
      workTypeName: '',
      workTypeUnit: '',
      amount: 0,
      unitPrice: 0,
      total: 0,
      moneyTypeId: 1,
      moneyType: 'UZS',
      status: 'NOT_STARTED',
      buildingSectionId: 0,
      buildingSectionName: '',
      start: new Date().toISOString().split('T')[0],
      end: new Date().toISOString().split('T')[0],
      comment: '',
      isResource: false,
      requiredWorkId: 0,
      isFavorite: false,
      isModified: true,
      totalUsedAmount: 0,
      totalUsedPrice: 0,
      diffTotalPrice: 0,
    };
    setData((prev) => [newRow, ...prev]);
    setModifiedRows((prev) => new Set(prev).add(tempIdCounter));
    setTempIdCounter((prev) => prev - 1);
  }, [
    ensureCanModify,
    tempIdCounter,
    setData,
    setModifiedRows,
    setTempIdCounter,
  ]);

  const handleAddNewResource = useCallback(
    (workId: number) => {
      if (!ensureCanModify()) return;

      // Agar boshqa qator edit qilingan bo'lsa, yangi resurs qo'shishni bloklash
      if (modifiedRows.size > 0) {
        toast.error(
          'Хатолик',
          'Бир вақтда фақат битта қаторни таҳрирлаш мумкин. Аввал жорий қаторни сақлаш ёки бекор қилиш керак'
        );
        return;
      }

      const newResource: TableWorkItem = {
        id: tempIdCounter,
        categoryName: 'WORK',
        workCode: '',
        workTypeName: '',
        workTypeUnit: '',
        amount: 0,
        unitPrice: 0,
        total: 0,
        moneyTypeId: 1,
        moneyType: 'UZS',
        status: '',
        buildingSectionId: 0,
        buildingSectionName: '',
        start: '',
        end: '',
        comment: '',
        isResource: true,
        requiredWorkId: workId,
        isFavorite: false,
        isModified: true,
        usedAmount: 0,
        totalUsedPrice: 0,
        diffTotalPrice: 0,
      };
      setData((prev) =>
        prev.map((item) => {
          if (item.id === workId) {
            const updatedChildren = item.children
              ? [newResource, ...item.children]
              : [newResource];
            return { ...item, children: updatedChildren };
          }
          return item;
        })
      );
      setModifiedRows((prev) => new Set(prev).add(tempIdCounter));
      setTempIdCounter((prev) => prev - 1);
    },
    [
      ensureCanModify,
      tempIdCounter,
      setData,
      setModifiedRows,
      setTempIdCounter,
      modifiedRows,
      toast,
    ]
  );

  return {
    handleCellEdit,
    handleSaveRow,
    handleDelete,
    confirmDelete,
    handleAddNew,
    handleAddNewResource,
  };
};
