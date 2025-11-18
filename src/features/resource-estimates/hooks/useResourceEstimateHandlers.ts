import { useState, useCallback } from 'react';
import type {
  ResourceEstimateCreateRequest,
  ResourceEstimateItem,
} from '@/features/resource-estimates/types/resourcestimateTypes';
import { updateFavorite } from '@/features/resource-estimates/api/resourcesapi';

interface UseResourceEstimateHandlersProps {
  updateResource: (id: number, data: ResourceEstimateCreateRequest) => Promise<{ success: boolean; error?: string }>;
  deleteResource: (id: number) => Promise<{ success: boolean; error?: string }>;
  refetch: () => Promise<void>;
  validateName: string;
  validateCode: string;
}

export const useResourceEstimateHandlers = ({
  updateResource,
  deleteResource,
  refetch,
  validateName,
  validateCode,
}: UseResourceEstimateHandlersProps) => {
  const [editingId, setEditingId] = useState<number | null>(null);
  const [editingData, setEditingData] = useState<ResourceEstimateCreateRequest | null>(null);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedResource, setSelectedResource] = useState<ResourceEstimateItem | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});

  const validate = useCallback(
    (data: ResourceEstimateCreateRequest): boolean => {
      const newErrors: Record<string, string> = {};

      if (!data.name.trim()) {
        newErrors.name = validateName;
      }
      if (!data.code.trim()) {
        newErrors.code = validateCode;
      }
      if (!data.unit_id || data.unit_id === 0) {
        newErrors.unit_id = 'Бирлик танланиши шарт';
      }

      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    },
    [validateName, validateCode]
  );

  const handleFavoriteToggle = useCallback(
    async (resource: ResourceEstimateItem) => {
      try {
        await updateFavorite(
          'RequiredResourceEntity',
          resource.resourceTypeId,
          !resource.favorite
        );
        await refetch();
      } catch (error) {
        console.error('Error toggling favorite:', error);
      }
    },
    [refetch]
  );

  const handleStartEdit = useCallback((resource: ResourceEstimateItem) => {
    setEditingId(resource.resourceTypeId);
    setEditingData({
      name: resource.name,
      code: resource.code,
      category_id: 0,
      unit_id: resource.unitId,
    });
    setErrors({});
  }, []);

  const handleSaveEdit = useCallback(
    async (id: number) => {
      if (!editingData) return;

      const isValid = validate(editingData);
      if (!isValid) return;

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

  const handleDeleteClick = useCallback((resource: ResourceEstimateItem) => {
    setSelectedResource(resource);
    setIsDeleteDialogOpen(true);
  }, []);

  const handleDeleteConfirm = useCallback(async () => {
    if (!selectedResource) return { success: false };
    return await deleteResource(selectedResource.resourceTypeId);
  }, [selectedResource, deleteResource]);

  const handleCloseDeleteDialog = useCallback(() => {
    setIsDeleteDialogOpen(false);
    setSelectedResource(null);
  }, []);

  return {
    editingId,
    editingData,
    setEditingData,
    errors,
    isDeleteDialogOpen,
    selectedResource,
    handleFavoriteToggle,
    handleStartEdit,
    handleSaveEdit,
    handleCancelEdit,
    handleDeleteClick,
    handleDeleteConfirm,
    handleCloseDeleteDialog,
  };
};

