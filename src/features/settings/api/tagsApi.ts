import { api } from "@/shared/lib/axios";

// ======================================
// TYPES
// ======================================

export interface TagItem {
  id: number;
  name: string;
}

export interface TagsResponse {
  data: TagItem[];
  message: string | null;
  statusCode: number;
  metadata: {
    page?: number;
    size?: number;
    total?: number;
  };
}

export interface TagCreateRequest {
  name: string;
}

export type TagUpdateRequest = TagCreateRequest;

export interface TagsParams {
  page?: number;
  size?: number;
  sort?: string[];
}

export interface TagResponse {
  data: TagItem;
  message: string | null;
  statusCode: number;
  metadata: {};
}

// ======================================
// API FUNCTIONS
// ======================================

// GET - Barcha taglarni olish
export const getTags = async (
  params: TagsParams = {}
): Promise<TagsResponse> => {
  const query = new URLSearchParams();
  
  if (params.page !== undefined) {
    query.append("page", String(params.page));
  }
  if (params.size !== undefined) {
    query.append("size", String(params.size));
  }
  if (params.sort && params.sort.length > 0) {
    params.sort.forEach((sortItem) => {
      query.append("sort", sortItem);
    });
  }

  const res = await api.get<TagsResponse>(
    `/tags?${query.toString()}`
  );
  return res.data;
};

// POST - Yangi tag qo'shish
export const createTag = async (
  data: TagCreateRequest
): Promise<TagItem> => {
  const res = await api.post<TagResponse>("/tags", data);
  return res.data.data;
};

// PUT - Tag ni tahrirlash
export const updateTag = async (
  id: number,
  data: TagUpdateRequest
): Promise<TagItem> => {
  const res = await api.put<TagResponse>(`/tags/${id}`, data);
  return res.data.data;
};

// DELETE - Tag ni o'chirish
export const deleteTag = async (id: number): Promise<void> => {
  await api.delete(`/tags/${id}`);
};

