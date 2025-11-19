import { api } from "@/shared/lib/axios";

export const materials = async (requiredWorkId: number, size: number = 10) => {
  const res = await api.get(
    `pto/works/required/${requiredWorkId}/resources/all?type=MATERIAL&page=0&size=${size}`
  );
  return res.data;
};

export const instruments = async (requiredWorkId: number, size: number = 10) => {
  const res = await api.get(`pto/works/required/${requiredWorkId}/resources/all?type=INSTRUMENT&page=0&size=${size}`);
  return res.data;
};
