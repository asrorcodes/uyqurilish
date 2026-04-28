interface UseStaffsParams {
  size: number;
  search?: string;
  buildingId?: string | number;
  year?: number | string;
}

export const ACCOUNTANTS_CACHE_STALE_TIME = 5 * 60 * 1000;
export const ACCOUNTANTS_CACHE_GC_TIME = 10 * 60 * 1000;

export const accountantStaffsKeys = {
  all: ["accountant-staffs"] as const,
  list: (params: UseStaffsParams) => [...accountantStaffsKeys.all, params] as const,
};
