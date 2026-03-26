import { api } from "@/shared/lib/axios";
import type {
  WorkCategoriesQueryParams,
  WorkCategoryCreateRequest,
  WorkCategoryItem,
  WorkCategoryResponse,
  WorkCategoryUpdateRequest,
} from "./types";

export type {
  WorkCategoriesQueryParams,
  WorkCategoryCreateRequest,
  WorkCategoryItem,
  WorkCategoryResponse,
  WorkCategoryUpdateRequest,
} from "./types";

export const getWorkCategories = async (
  params: WorkCategoriesQueryParams = {},
): Promise<WorkCategoryResponse> => {
  const query = new URLSearchParams();
  query.append("page", String(params.page ?? 0));
  query.append("size", String(params.size ?? 10));

  if (params.search) {
    query.append("search", params.search);
  }

  if (params.sorts?.length) {
    params.sorts.forEach((sort) => {
      query.append("sort", `${sort.field},${sort.direction}`);
    });
  }

  const res = await api.get<WorkCategoryResponse>(
    `/works/categories?${query.toString()}`,
  );
  return res.data;
};

export const getAllWorkCategories = async (
  params: Omit<WorkCategoriesQueryParams, "page" | "size"> = {},
): Promise<WorkCategoryItem[]> => {
  const allItems: WorkCategoryItem[] = [];
  let page = 0;

  while (true) {
    const res = await getWorkCategories({
      ...params,
      page,
    });
    const items = res.data ?? [];
    allItems.push(...items);

    const { size, total } = res.metadata;
    const nextPage = page + 1;
    if (nextPage * size >= total || items.length === 0) {
      break;
    }
    page = nextPage;
  }

  return allItems;
};

export const createWorkCategory = async (
  data: WorkCategoryCreateRequest,
): Promise<WorkCategoryItem> => {
  const res = await api.post<WorkCategoryItem>("/works/categories", data);
  return res.data;
};

export const updateWorkCategory = async (
  id: number,
  data: WorkCategoryUpdateRequest,
): Promise<WorkCategoryItem> => {
  const res = await api.put<WorkCategoryItem>(`/works/categories/${id}`, data);
  return res.data;
};

export const deleteWorkCategory = async (id: number): Promise<void> => {
  await api.delete(`/works/categories/${id}`);
};

export const categories = async (): Promise<WorkCategoryResponse> => {
  const data = await getAllWorkCategories();
  return {
    data,
    message: null,
    statusCode: 200,
    metadata: {
      page: 0,
      size: 10,
      total: data.length,
    },
  };
};
