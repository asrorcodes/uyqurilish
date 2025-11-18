import { useState, useEffect } from "react";
import {
  getWorkOrders,
  createWorkOrder,
  updateWorkOrder,
  deleteWorkOrder,
} from "../api/workRequestApi";
import type {
  WorkOrder,
  WorkOrderCreateRequest,
  WorkOrderUpdateRequest,
} from "../types";

interface UseWorkRequestParams {
  page: number;
  size: number;
  search?: string;
  status?: string;
}

export const useWorkRequest = (params: UseWorkRequestParams) => {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 20,
    total: 0,
  });

  const fetchWorkOrders = async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await getWorkOrders(params);
      setWorkOrders(response.data || []);
      setMetadata(response.metadata || { page: 0, size: 20, total: 0 });
    } catch (err: any) {
      console.error("Error fetching work orders:", err);
      setError(
        err?.response?.data?.message || err.message || "Failed to fetch work orders"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkOrders();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.page, params.size, params.search, params.status]);

  const handleCreateWorkOrder = async (data: WorkOrderCreateRequest) => {
    try {
      await createWorkOrder(data);
      await fetchWorkOrders();
      return { success: true };
    } catch (err: any) {
      console.error("Error creating work order:", err);
      return {
        success: false,
        error:
          err?.response?.data?.message ||
          err.message ||
          "Failed to create work order",
      };
    }
  };

  const handleUpdateWorkOrder = async (
    id: number,
    data: WorkOrderUpdateRequest
  ) => {
    try {
      await updateWorkOrder(id, data);
      await fetchWorkOrders();
      return { success: true };
    } catch (err: any) {
      console.error("Error updating work order:", err);
      return {
        success: false,
        error:
          err?.response?.data?.message ||
          err.message ||
          "Failed to update work order",
      };
    }
  };

  const handleDeleteWorkOrder = async (id: number) => {
    try {
      await deleteWorkOrder(id);
      await fetchWorkOrders();
      return { success: true };
    } catch (err: any) {
      console.error("Error deleting work order:", err);
      return {
        success: false,
        error:
          err?.response?.data?.message ||
          err.message ||
          "Failed to delete work order",
      };
    }
  };

  return {
    workOrders,
    loading,
    error,
    metadata,
    createWorkOrder: handleCreateWorkOrder,
    updateWorkOrder: handleUpdateWorkOrder,
    deleteWorkOrder: handleDeleteWorkOrder,
    refetch: fetchWorkOrders,
  };
};

