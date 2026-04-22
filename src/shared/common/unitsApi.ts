import { api } from "@/shared/lib/axios";

export const units = async (size: number = 1000, type?: string) => {
  const typeQuery = type ? `&type=${type}` : "";
  const res = await api.get(`/resources/units?page=0&size=${size}${typeQuery}`);
  return res.data;
};
