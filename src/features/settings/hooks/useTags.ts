import { useMemo } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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
import {
  settingsTagsKeys,
  SETTINGS_CACHE_GC_TIME,
  SETTINGS_CACHE_STALE_TIME,
} from "./constants";

export const useTags = (params: TagsParams = {}) => {
  const queryClient = useQueryClient();
  const queryKey = useMemo(() => settingsTagsKeys.list(params), [params]);

  const query = useQuery({
    queryKey,
    queryFn: () => getTags(params),
    staleTime: SETTINGS_CACHE_STALE_TIME,
    gcTime: SETTINGS_CACHE_GC_TIME,
  });

  const createMutation = useMutation({
    mutationFn: (data: TagCreateRequest) => createTag(data),
  });
  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: number; data: TagUpdateRequest }) =>
      updateTag(id, data),
  });
  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteTag(id),
  });

  const refetchTags = async () => {
    await queryClient.invalidateQueries({ queryKey: settingsTagsKeys.all });
  };

  const createTagItem = async (data: TagCreateRequest) => {
    try {
      const createdTag = await createMutation.mutateAsync(data);
      await refetchTags();
      return { success: true, data: createdTag };
    } catch (err: any) {
      console.error("Create Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Тег қўшишда хатолик";
      return { success: false, error: errorMessage };
    }
  };

  const updateTagItem = async (id: number, data: TagUpdateRequest) => {
    try {
      const updatedTag = await updateMutation.mutateAsync({ id, data });
      await refetchTags();
      return { success: true, data: updatedTag };
    } catch (err: any) {
      console.error("Update Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Тег янгилашда хатолик";
      return { success: false, error: errorMessage };
    }
  };

  const deleteTagItem = async (id: number) => {
    try {
      await deleteMutation.mutateAsync(id);
      await refetchTags();
      return { success: true };
    } catch (err: any) {
      console.error("Delete Error:", err);
      const errorMessage =
        err?.response?.data?.message ||
        err.message ||
        "Тег ўчиришда хатолик";
      return { success: false, error: errorMessage };
    }
  };

  return {
    tags: (query.data?.data as TagItem[] | undefined) ?? [],
    loading: query.isLoading,
    error:
      (query.error as any)?.response?.data?.message ||
      (query.error as Error | null)?.message ||
      null,
    metadata: {
      page: query.data?.metadata?.page ?? 0,
      size: query.data?.metadata?.size ?? 10,
      total: query.data?.metadata?.total ?? 0,
    },
    createTag: createTagItem,
    updateTag: updateTagItem,
    deleteTag: deleteTagItem,
    refetch: refetchTags,
  };
};

