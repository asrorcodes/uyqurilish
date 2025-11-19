import { api } from "@/shared/lib/axios";

export const units = async (size: number = 10) => {
  const res = await api.get(`/resources/units?page=0&size=${size}`);
  return res.data;
};