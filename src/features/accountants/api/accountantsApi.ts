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
): Promise<StaffHistoryResponse> => {
  const { data } = await api.get(`/chiefs/works/${id}/transactions`);
  return data;
};
