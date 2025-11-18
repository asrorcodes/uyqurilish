import { useState, useCallback } from 'react';
import { updateFavorite } from '@/features/resource-estimates/api/resourcesapi';

interface ResourceItem {
  id: number | string;
  resourceTypeId: number;
  favorite: boolean;
}

interface CreateRequest {
  name: string;
  code: string;
  category_id?: number;
  unit_id?: number;
  category?: string;
  unit?: string;
  type?: string;
}

interface UseResourceTableHandlersProps<T extends ResourceItem, C extends CreateRequest> {
  refetch: () => Promise<void>;
  createResource: (data: C) => Promise<{ success: boolean; error?: string }>;
  updateResource: (id: number, data: C) => Promise<{ success: boolean; error?: string }>;
  validate: (data: C) => boolean;
  getInitialCreateData: () => C;
  emptyMessage: string;
}

export const useResourceTableHandlers = <
  T extends ResourceItem,
  C extends CreateRequest
>({
  refetch,
  createResource,
  updateResource,
  validate,
  getInitialCreateData,
}: UseResourceTableHandlersProps<T, C>) => {
  const [isAddingNew, setIsAddingNew] = useState(false);
  const [newResource, setNewResource] = useState<C>(getInitialCreateData());
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<C | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const handleFavoriteToggle = useCallback(
    async (item: T) => {
      try {
        await updateFavorite(
          'ResourceTypeEntity',
          item.resourceTypeId,
          !Boolean(item.favorite)
        );
        await refetch();
      } catch (e) {
        // swallow
      }
    },
    [refetch]
  );

  const handleStartAddNew = useCallback(() => {
    setIsAddingNew(true);
    setEditingId(null);
    setNewResource(getInitialCreateData());
    setErrors({});
  }, [getInitialCreateData]);

  const handleSaveNew = useCallback(async () => {
    if (!validate(newResource)) return;

    const result = await createResource(newResource);
    if (result.success) {
      setIsAddingNew(false);
      setNewResource(getInitialCreateData());
      setErrors({});
    } else {
      setErrors({ submit: result.error || 'Хатолик юз берди' });
    }
  }, [newResource, validate, createResource, getInitialCreateData]);

  const handleCancelNew = useCallback(() => {
    setIsAddingNew(false);
    setNewResource(getInitialCreateData());
    setErrors({});
  }, [getInitialCreateData]);

  const handleStartEdit = useCallback(
    (item: T, getEditData: (item: T) => C) => {
      setEditingId(item.resourceTypeId);
      setEditingData(getEditData(item));
      setIsAddingNew(false);
      setErrors({});
    },
    []
  );

  const handleSaveEdit = useCallback(
    async (id: number) => {
      if (!editingData || !validate(editingData)) return;

      const result = await updateResource(id, editingData);
      if (result.success) {
        setEditingId(null);
        setEditingData(null);
        setErrors({});
      } else {
        setErrors({ submit: result.error || 'Хатолик юз берди' });
      }
    },
    [editingData, validate, updateResource]
  );

  const handleCancelEdit = useCallback(() => {
    setEditingId(null);
    setEditingData(null);
    setErrors({});
  }, []);

  return {
    isAddingNew,
    newResource,
    setNewResource,
    editingId,
    editingData,
    setEditingData,
    errors,
    setErrors,
    handleFavoriteToggle,
    handleStartAddNew,
    handleSaveNew,
    handleCancelNew,
    handleStartEdit,
    handleSaveEdit,
    handleCancelEdit,
  };
};

