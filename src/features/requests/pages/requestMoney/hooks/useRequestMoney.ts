import { useState, useEffect } from "react";
import { useAppToast } from "@/components/common/Toast";
import { useMoneyTypes } from "@/features/employees/hooks/useEmployees";
import {
  getMoneyRequests,
  createMoneyRequest,
  updateMoneyRequest,
  deleteMoneyRequest,
  payRequisition,
  updateRequisitionStatus,
} from "../api/requestMoneyApi";
import type {
  MoneyRequestItem,
  MoneyRequestCreateRequest,
  MoneyRequestUpdateRequest,
} from "../types";

export const useRequestMoney = (page: number, size: number, searchText: string, status?: string) => {
  const toast = useAppToast();
  const { moneyTypes } = useMoneyTypes();

  const [moneyRequests, setMoneyRequests] = useState<MoneyRequestItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 20,
    total: 0,
  });
  const [modifiedRows, setModifiedRows] = useState<number[]>([]);
  const [editingData, setEditingData] = useState<Record<number, Partial<MoneyRequestItem>>>({});
  const [statusEditingIds, setStatusEditingIds] = useState<number[]>([]);
  const [deleteDialog, setDeleteDialog] = useState<{
    open: boolean;
    requisitionId?: number;
    requestMoneyId?: number;
  }>({ open: false });

  const fetchData = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getMoneyRequests({
        page,
        size,
        type: "REQUEST_MONEY",
        search: searchText.trim() || undefined,
        status,
      });
      setMoneyRequests(response.data || []);
      setMetadata(response.metadata || { page: 0, size: 20, total: 0 });
    } catch (err: any) {
      console.error("API Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Ma'lumot yuklashda xatolik";
      setError(errorMessage);
      setMoneyRequests([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, size, searchText, status]);

  const handleAddNew = () => {
    const newId = Math.min(...moneyRequests.map((m) => m.id), 0) - 1;
    const newRequest: Partial<MoneyRequestItem> = {
      id: newId,
      requisitionId: 0,
      date: new Date().toISOString().split("T")[0],
      status: "PENDING",
      userName: "",
      type: "REQUEST_MONEY",
      sourceId: 0,
      userId: 0,
      finance: {
        moneyType: "UZS",
        moneyTypeId: 1,
        total: 0,
        made: 0,
        rest: 0,
        request: 0,
      },
      comment: null,
    };

    setEditingData((prev) => ({ ...prev, [newId]: newRequest }));
    setModifiedRows((prev) => [...prev, newId]);
    toast.success(
      "Yangi qator qo'shildi",
      "Ma'lumotlarni to'ldiring va saqlang"
    );
  };

  const handleCellEdit = (
    id: number | string,
    field: keyof MoneyRequestItem,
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

  const handleSaveRow = async (id: number) => {
    const editedData = editingData[id];
    const originalRequest = moneyRequests.find((m) => m.id === id);

    if (!editedData) {
      toast.error("Xatolik", "O'zgarishlar topilmadi");
      return;
    }

    const mergedData = { ...originalRequest, ...editedData };

    // Validation
    if (!mergedData.finance?.total || mergedData.finance.total <= 0) {
      toast.error("Xatolik", "Summa musbat son bo'lishi kerak");
      return;
    }

    // Create or Update
    if (id < 0) {
      // New request
      const createData: MoneyRequestCreateRequest = {
        type: "REQUEST_MONEY",
        sub: {
          moneyTypeId: mergedData.finance?.moneyTypeId || 1,
          amount: mergedData.finance?.total || 0,
          comment: mergedData.comment || "",
        },
      };

      const result = await handleCreate(createData);
      if (result.success) {
        toast.success("Muvaffaqiyatli", "Pul sо'rovi qo'shildi");
        setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
        setEditingData((prev) => {
          const newData = { ...prev };
          delete newData[id];
          return newData;
        });
      } else {
        toast.error("Xatolik", result.error || "Qo'shishda xatolik");
      }
    } else {
      // Update existing request
      const prevMade = originalRequest?.finance?.made || 0;
      const nextMade = mergedData.finance?.made || 0;
      const deltaToPay = nextMade - prevMade;
      
      // Check if only 'made' field changed (not finance.total, comment, etc.)
      const prevTotal = originalRequest?.finance?.total || 0;
      const nextTotal = mergedData.finance?.total || 0;
      const prevComment = originalRequest?.comment || null;
      const nextComment = mergedData.comment || null;
      
      const onlyMadeChanged = 
        deltaToPay !== 0 && 
        prevTotal === nextTotal && 
        prevComment === nextComment;

      // If 'made' changed, send pay request
      if (deltaToPay > 0) {
        try {
          await payRequisition(mergedData.requisitionId!, {
            amount: deltaToPay,
            sourceId: mergedData.sourceId || 0,
            tagsRequest: [],
            requestMoneyId: mergedData.id || id,
          });
          toast.success("Muvaffaqiyatli", "To'lov yuborildi");
          await fetchData();
          setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
          setEditingData((prev) => {
            const newData = { ...prev };
            delete newData[id];
            return newData;
          });
          return; // Only 'made' changed, don't call handleUpdate
        } catch (e: any) {
          const msg = e?.response?.data?.message || e.message || "To'lovni yuborishda xatolik";
          toast.error("Xatolik", msg);
          return;
        }
      }

      // If other fields changed (total, comment), use handleUpdate
      if (!onlyMadeChanged) {
        const updateData: MoneyRequestUpdateRequest = {
          amount: mergedData.finance?.total || 0,
          moneyTypeId: mergedData.finance?.moneyTypeId || 1,
          comment: mergedData.comment || null,
        };

        const result = await handleUpdate(
          id,
          mergedData.requisitionId!,
          updateData
        );
        if (result.success) {
          toast.success("Muvaffaqiyatli", "Pul sо'rovi yangilandi");
          setModifiedRows((prev) => prev.filter((rowId) => rowId !== id));
          setEditingData((prev) => {
            const newData = { ...prev };
            delete newData[id];
            return newData;
          });
        } else {
          toast.error("Xatolik", result.error || "Yangilashda xatolik");
        }
      }
    }
  };

  // Immediate status update on change (PATCH)
  const handleUpdateStatusImmediate = async (
    nextStatusUi: string,
    rowId: number
  ) => {
    const ui = (nextStatusUi || "PENDING").toUpperCase();
    const api = ui === "APPROVED" ? "ACCEPTED" : ui;
    
    try {
      await updateRequisitionStatus(rowId, api);
      await fetchData();
      toast.success("Muvaffaqiyatli", "Status yangilandi");
      // Muvaffaqiyatli bo'lganda status editing holatini to'xtatish
      setStatusEditingIds((prev) => prev.filter((id) => id !== rowId));
    } catch (e: any) {
      const msg = e?.response?.data?.message || e.message || "Statusni yangilashda xatolik";
      toast.error("Xatolik", msg);
      // Xatolik bo'lganda ham status editing holatini to'xtatish
      setStatusEditingIds((prev) => prev.filter((id) => id !== rowId));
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
      fetchData();
    }
  };

  const handleDeleteClick = (row: MoneyRequestItem) => {
    if (row.id < 0) {
      handleCancelEdit(row.id);
      toast.success("O'chirildi", "Yangi qator bekor qilindi");
      return;
    }
    setDeleteDialog({ 
      open: true, 
      requisitionId: row.requisitionId,
      requestMoneyId: row.id
    });
  };

  const confirmDelete = async () => {
    if (deleteDialog.requisitionId && deleteDialog.requestMoneyId) {
      const result = await handleDelete(deleteDialog.requisitionId, deleteDialog.requestMoneyId);
      if (result.success) {
        toast.success("Muvaffaqiyatli", `Pul sо'rovi o'chirildi`);
      } else {
        toast.error("Xatolik", result.error || "O'chirishda xatolik");
      }
    }
    setDeleteDialog({ open: false });
  };

  const handleRowEdit = (row: MoneyRequestItem) => {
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

  const handleCreate = async (data: MoneyRequestCreateRequest) => {
    try {
      await createMoneyRequest(data);
      await fetchData();
      return { success: true };
    } catch (err: any) {
      console.error("Create Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Pul sо'rovi qo'shishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const handleUpdate = async (
    id: number,
    requisitionId: number,
    data: MoneyRequestUpdateRequest
  ) => {
    try {
      await updateMoneyRequest(id, requisitionId, data);
      await fetchData();
      return { success: true };
    } catch (err: any) {
      console.error("Update Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Pul sо'rovi yangilashda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const handleDelete = async (requisitionId: number, requestMoneyId: number) => {
    try {
      await deleteMoneyRequest(requisitionId, requestMoneyId);
      await fetchData();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Pul sо'rovi o'chirishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  // Status editing holatini ochish (select ko'rsatish uchun)
  const startStatusEditing = (rowId: number) => {
    setStatusEditingIds((prev) => {
      if (prev.includes(rowId)) {
        return prev;
      }
      return [...prev, rowId];
    });
  };

  return {
    moneyRequests,
    loading,
    error,
    metadata,
    modifiedRows,
    editingData,
    statusEditingIds,
    moneyTypes,
    deleteDialog,
    setDeleteDialog,
    handleAddNew,
    handleCellEdit,
    handleSaveRow,
    handleCancelEdit,
    handleDeleteClick,
    handleCreate,
    confirmDelete,
    handleRowEdit,
    handleUpdateStatusImmediate,
    handleUpdate,
    startStatusEditing,
    refetch: fetchData,
  };
};

