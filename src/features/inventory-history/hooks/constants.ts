export const inventoryHistoryKeys = {
  all: ["inventory-history"] as const,
  list: (
    pageSize: number,
    filters: {
      search: string;
      filterBuildingIds: number[];
      filterCounterPartyIds: number[];
      filterFrom: string;
      filterTo: string;
    },
    sorts: Array<{ field: string; direction: "asc" | "desc" }>,
  ) =>
    [
      ...inventoryHistoryKeys.all,
      pageSize,
      filters.search,
      filters.filterBuildingIds,
      filters.filterCounterPartyIds,
      filters.filterFrom,
      filters.filterTo,
      sorts,
    ] as const,
};

export const INVENTORY_HISTORY_PAGE_SIZE = 30;
export const INVENTORY_HISTORY_CACHE_STALE_TIME = 5 * 60 * 1000;
export const INVENTORY_HISTORY_CACHE_GC_TIME = 10 * 60 * 1000;
