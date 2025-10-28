// ======================================
// WORK CATEGORY TYPES
// ======================================

export interface WorkCategoryItem {
  id: number;
  name: string;
  createdAt: string;
  comment: string | null;
}

// ======================================
// API REQUEST/RESPONSE TYPES
// ======================================

export interface WorkCategoryCreateRequest {
  name: string;
  comment?: string;
}

export interface WorkCategoryUpdateRequest {
  name: string;
  comment?: string;
}

// ======================================
// PAGINATION & METADATA
// ======================================

export interface Metadata {
  page: number;
  size: number;
  total: number;
}

export interface WorkCategoryResponse {
  data: WorkCategoryItem[];
  message: string | null;
  statusCode: number;
  metadata: Metadata;
}

