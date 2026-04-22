import { api } from "@/shared/lib/axios";
import type {
  StaffsResponse,
  StaffHistoryResponse,
  StaffSelectionsResponse,
} from "../types";

export const getAccountantStaffs = async (params: {
  page: number;
  size: number;
  search?: string;
  buildingIds?: string | number;
  year?: number | string;
}): Promise<StaffsResponse> => {
  const { data } = await api.get("/accountants/staffs", { params });
  return data;
};

export const getStaffHistory = async (
  id: number,
  type: string,
  params?: { page?: number; size?: number },
): Promise<StaffHistoryResponse> => {
  const { data } = await api.get(`/accountants/staffs/${id}/transactions`, {
    params: { page: 0, size: 100, type, ...params },
  });
  return data;
};

export const payStaffs = async (
  payload: import("../types").StaffPayPayload,
): Promise<{ message: string; statusCode: number }> => {
  const { data } = await api.post("/accountants/staffs/pay", payload);
  return data;
};

export const getSelectedStaffs = async (
  staffs: { id: number; type: string }[],
): Promise<StaffSelectionsResponse> => {
  const { data } = await api.post("/accountants/staffs/selections", staffs);
  return data;
};

export const createWorker = async (
  payload: import("../types").CreateWorkerPayload,
): Promise<{ message: string; statusCode: number }> => {
  const { data } = await api.post("/accountants/workers", payload);
  return data;
};

export const updateWorker = async (
  id: number,
  payload: import("../types").UpdateWorkerPayload,
): Promise<{ message: string; statusCode: number }> => {
  const { data } = await api.put(`/accountants/workers/${id}`, payload);
  return data;
};

export const deleteWorker = async (
  id: number,
): Promise<{ message: string; statusCode: number }> => {
  const { data } = await api.delete(`/accountants/workers/${id}`);
  return data;
};
