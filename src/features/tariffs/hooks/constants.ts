export const TARIFFS_CACHE_STALE_TIME = 5 * 60 * 1000;
export const TARIFFS_CACHE_GC_TIME = 10 * 60 * 1000;

export const tariffsKeys = {
  all: ["tariffs"] as const,
  list: () => [...tariffsKeys.all] as const,
};
