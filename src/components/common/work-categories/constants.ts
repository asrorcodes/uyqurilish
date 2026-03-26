/** React Query kalitlari — kategoriya ro‘yxati cache */
export const workCategoryQueryKeys = {
  root: ["workCategories"] as const,
  /** Sahifa / umumiy filtr (Works, WorkPlan, …) */
  infiniteGlobal: (search: string) =>
    [...workCategoryQueryKeys.root, "common", "infinite", search] as const,
  /** Kanban board filtrlari — alohida cache */
  infiniteBoard: (search: string) =>
    ["boardFilters", "categories", "infinite", search] as const,
};
