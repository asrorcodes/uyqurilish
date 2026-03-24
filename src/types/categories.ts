export interface WorkCategoryItem {
  id: number;
  name: string;
  createdAt: string;
  comment: string | null;
}

export interface WorkCategoryCreateRequest {
  name: string;
  comment?: string;
}

export interface WorkCategoryUpdateRequest {
  name: string;
  comment?: string;
}

export interface WorkCategoryMetadata {
  page: number;
  size: number;
  total: number;
}

export interface WorkCategoryResponse {
  data: WorkCategoryItem[];
  message: string | null;
  statusCode: number;
  metadata: WorkCategoryMetadata;
}