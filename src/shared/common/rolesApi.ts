import { api } from "@/shared/lib/axios";

export const roles = async () => {
  const res = await api.get("/hr/staffs/roles");
  return res.data;
};