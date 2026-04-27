import type { OrganizationsParams } from "../api/organizationsApi";

export const ORGANIZATIONS_CACHE_STALE_TIME = 5 * 60 * 1000;
export const ORGANIZATIONS_CACHE_GC_TIME = 10 * 60 * 1000;

export const organizationsKeys = {
  all: ["organizations"] as const,
  list: (params: OrganizationsParams) =>
    [...organizationsKeys.all, params.page, params.size, params.sorts] as const,
  tariffs: () => ["organizations-tariffs"] as const,
};
