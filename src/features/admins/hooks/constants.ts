import type { AdminsParams } from "../api/adminsApi";

export const ADMINS_CACHE_STALE_TIME = 5 * 60 * 1000;
export const ADMINS_CACHE_GC_TIME = 10 * 60 * 1000;

export const adminsKeys = {
  all: ["admins"] as const,
  list: (params: AdminsParams) =>
    [
      ...adminsKeys.all,
      params.page,
      params.size,
      params.search,
      params.status,
      params.buildingId,
      params.roleId,
      params.sorts,
    ] as const,
  organizations: () => ["admins-organizations"] as const,
  moneyTypes: () => ["admins-money-types"] as const,
};
