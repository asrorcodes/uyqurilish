import { api } from "@/shared/lib/axios";

export const building = async () => {
  const res = await api.get("/pto/buildings?page=0&size=1000");
  return res.data;
};
