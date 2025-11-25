import { api } from "@/shared/lib/axios";

export const categories = async (size: number = 1000) => {
  const res = await api.get(`/works/categories?page=0&size=${size}`);
  return res.data;
};