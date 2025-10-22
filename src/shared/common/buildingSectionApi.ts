import { api } from "@/shared/lib/axios";

export const buildingSectionApi = async () => {
  const res = await api.get("/pto/buildings/sections?page=0&size=1000");
  return res.data;
};