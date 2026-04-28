import type { WorkTypesParams } from "../api/workTypeApi";

export const WORK_TYPES_CACHE_STALE_TIME = 5 * 60 * 1000;
export const WORK_TYPES_CACHE_GC_TIME = 10 * 60 * 1000;

export const workTypesKeys = {
  all: ["workTypes-infinite"] as const,
  list: (params: Omit<WorkTypesParams, "page">) =>
    [
      ...workTypesKeys.all,
      params.size ?? 10,
      params.type ?? "WORK",
      params.categoryId ?? "",
      JSON.stringify(params.unitIds ?? []),
      params.search ?? "",
      JSON.stringify(params.sorts ?? []),
    ] as const,
  units: (type?: string) => ["workTypes-units", type] as const,
  categories: () => ["workTypes-categories"] as const,
};
