export type {
  WorkCategoryItem,
  WorkCategoryCreateRequest,
  WorkCategoryUpdateRequest,
  WorkCategoryMetadata,
  WorkCategoryResponse,
} from "@/types/categories";

export interface WorkCategoriesQueryParams {
  page?: number;
  size?: number;
  search?: string;
  sorts?: Array<{ field: string; direction: "asc" | "desc" }>;
}
