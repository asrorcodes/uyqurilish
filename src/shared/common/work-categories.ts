import { api } from "@/shared/lib/axios";

export const workCategories = async () => {
  const res = await api.get("/works/categories?page=0&size=1000");
  return res.data;
};