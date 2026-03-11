import { api } from "@/shared/lib/axios";
import type { StaffsResponse, StaffHistoryResponse } from "../types";

export const getAccountantStaffs = async (params: {
  page: number;
  size: number;
  search?: string;
  buildingId?: string | number;
}): Promise<StaffsResponse> => {
  const { data } = await api.get("/accountants/staffs", { params });
  return data;
};

export const getStaffHistory = async (
  id: number,
  params?: { page?: number; size?: number },
): Promise<StaffHistoryResponse> => {
  const { data } = await api.get(`/accountants/staffs/${id}/transactions`, {
    params: params || { page: 0, size: 100 },
  });
  return data;
};

export const payStaffs = async (
  payload: import("../types").StaffPayPayloadItem[],
): Promise<{ message: string; statusCode: number }> => {
  const { data } = await api.post("/accountants/staffs/pay", payload);
  return data;
};

export const createWorker = async (
  payload: import("../types").CreateWorkerPayload,
): Promise<{ message: string; statusCode: number }> => {
  const { data } = await api.post("/accountants/workers", payload);
  return data;
};
