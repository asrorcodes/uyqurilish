import type { MoneyTypesParams } from "../api/moneyTypesApi";
import type { UnitsParams } from "../types";
import type { TagsParams } from "../api/tagsApi";

export const SETTINGS_CACHE_STALE_TIME = 5 * 60 * 1000;
export const SETTINGS_CACHE_GC_TIME = 10 * 60 * 1000;

export const settingsCurrencyKeys = {
  all: ["settings-currency"] as const,
  list: (params: MoneyTypesParams) =>
    [...settingsCurrencyKeys.all, params.page, params.size, params.sort] as const,
};

export const settingsUnitsKeys = {
  all: ["settings-units"] as const,
  list: (params: UnitsParams) =>
    [
      ...settingsUnitsKeys.all,
      params.page,
      params.size,
      params.search,
      params.unitType,
      params.sorts,
    ] as const,
};

export const settingsTagsKeys = {
  all: ["settings-tags"] as const,
  list: (params: TagsParams = {}) =>
    [...settingsTagsKeys.all, params.page, params.size, params.sort] as const,
};
