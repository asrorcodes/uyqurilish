import { api } from "@/shared/lib/axios";

export const building = async (size: number = 10) => {
  const res = await api.get(`/pto/buildings?page=0&size=${size}`);
  return res.data;
};
