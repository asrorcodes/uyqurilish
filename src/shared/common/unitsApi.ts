import { api } from "@/shared/lib/axios";

export const units = async () => {
  const res = await api.get("/resources/units?page=0&size=1000");
  return res.data;
};