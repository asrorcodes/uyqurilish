import { api } from "@/shared/lib/axios";

export const permissions = async () => {
  const res = await api.get("/requisitions/permissions");
  return res.data;
};