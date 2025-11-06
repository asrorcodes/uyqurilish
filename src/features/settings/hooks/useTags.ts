import { useEffect, useState } from "react";
import {
  getTags,
  createTag,
  updateTag,
  deleteTag,
  type TagsParams,
  type TagItem,
  type TagCreateRequest,
  type TagUpdateRequest,
} from "../api/tagsApi";

export const useTags = (params: TagsParams = {}) => {
  const [tags, setTags] = useState<TagItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [metadata, setMetadata] = useState({
    page: 0,
    size: 10,
    total: 0,
  });

  const fetchTags = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await getTags(params);
      setTags(res.data || []);
      setMetadata({
        page: res.metadata?.page ?? 0,
        size: res.metadata?.size ?? 10,
        total: res.metadata?.total ?? 0,
      });
    } catch (err: any) {
      console.error("API Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Ma'lumot yuklashda xatolik yuz berdi";
      setError(errorMessage);
      setTags([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTags();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.page, params.size]);

  const createTagItem = async (data: TagCreateRequest) => {
    try {
      const createdTag = await createTag(data);
      await fetchTags();
      return { success: true, data: createdTag };
    } catch (err: any) {
      console.error("Create Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Tag qo'shishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const updateTagItem = async (id: number, data: TagUpdateRequest) => {
    try {
      const updatedTag = await updateTag(id, data);
      await fetchTags();
      return { success: true, data: updatedTag };
    } catch (err: any) {
      console.error("Update Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Tag yangilashda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  const deleteTagItem = async (id: number) => {
    try {
      await deleteTag(id);
      await fetchTags();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Tag o'chirishda xatolik";
      return { success: false, error: errorMessage };
    }
  };

  return {
    tags,
    loading,
    error,
    metadata,
    createTag: createTagItem,
    updateTag: updateTagItem,
    deleteTag: deleteTagItem,
    refetch: fetchTags,
  };
};

