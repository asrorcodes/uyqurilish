import type { ChiefsParams } from "../api/chiefApi";

export const CHIEFS_CACHE_STALE_TIME = 5 * 60 * 1000;
export const CHIEFS_CACHE_GC_TIME = 10 * 60 * 1000;

export const chiefsKeys = {
  all: ["chiefs"] as const,
  list: (params: ChiefsParams) =>
    [
      ...chiefsKeys.all,
      params.page ?? 0,
      params.size ?? 100,
      params.search ?? "",
      JSON.stringify(params.buildingId ?? []),
      JSON.stringify(params.job ?? []),
      JSON.stringify(params.sorts ?? []),
      params.start ?? "",
      params.end ?? "",
    ] as const,
  jobs: () => [...chiefsKeys.all, "jobs"] as const,
  salaries: (buildingId: number, search?: string, year?: number) =>
    [...chiefsKeys.all, "salaries", buildingId, search ?? "", year ?? 0] as const,
};
