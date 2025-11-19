import { api } from "@/shared/lib/axios";

export const workCategories = async (size: number = 10) => {
  const res = await api.get(`/works/categories?page=0&size=${size}`);
  return res.data;
};