import { api } from "@/shared/lib/axios";

export const materials = async (requiredWorkId: number) => {
  const res = await api.get(
    `pto/works/required/${requiredWorkId}/resources/all?type=MATERIAL&page=0&size=1000`
  );
  return res.data;
};

export const instruments = async (requiredWorkId: number) => {
  const res = await api.get(`pto/works/required/${requiredWorkId}/resources/all?type=INSTRUMENT&page=0&size=1000`);
  return res.data;
};
