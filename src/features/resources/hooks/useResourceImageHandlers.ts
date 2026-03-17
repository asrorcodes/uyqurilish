import { useState, useCallback } from 'react';
import { api } from '@/shared/lib/axios';
import { useAppToast } from '@/components/common/Toast';

interface UseResourceImageHandlersProps<T> {
  onUploaded?: () => void;
  // resourceType: 'material' | 'instrument' | 'technique'; // Keyinroq ishlatiladi
  getResourceTypeId: (row: T) => number;
}

export const useResourceImageHandlers = <T extends { url?: string }>({
  onUploaded,
  // resourceType, // Keyinroq ishlatiladi
  getResourceTypeId,
}: UseResourceImageHandlersProps<T>) => {
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState<string>('');
  const [imageUploadDialogOpen, setImageUploadDialogOpen] = useState(false);
  const [selectedImageRow, setSelectedImageRow] = useState<T | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const toast = useAppToast();

  const handleImageClick = useCallback((url: string) => {
    if (!url || url.trim() === '') {
      return;
    }
    setImagePreviewUrl(url);
    setImageModalOpen(true);
  }, []);

  const handleImageUploadClick = useCallback((row: T) => {
    setSelectedImageRow(row);
    setImageUploadDialogOpen(true);
  }, []);

  const handleImageUpload = useCallback(async () => {
    if (!selectedImageRow || !imageFile) {
      toast.error('Хатолик', 'Расмни танланг');
      return;
    }

    const formData = new FormData();
    formData.append('image', imageFile);

    try {
      const resourceTypeId = getResourceTypeId(selectedImageRow);
      await api.put(
        `/images?type=ResourceTypeEntity&id=${resourceTypeId}`,
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      toast.success('Muvaffaqiyatli', 'Rasm yuklandi');
      setImageUploadDialogOpen(false);
      setImageFile(null);
      setSelectedImageRow(null);
      onUploaded?.();
    } catch (error: any) {
      console.error('Upload error:', error);
      const errorMessage =
        error?.response?.data?.message || 'Расм юклашда хатолик';
      toast.error('Хатолик', errorMessage);
    }
  }, [selectedImageRow, imageFile, toast, onUploaded, getResourceTypeId]);

  const handleImageFileSelect = useCallback(
    (file: File | null) => {
      if (file) {
        if (file.size > 1024 * 1024) {
          toast.error(
            'Хатолик',
            "Rasm hajmi 1MB dan katta bo'lmasligi kerak"
          );
          return;
        }
        setImageFile(file);
      } else {
        setImageFile(null);
      }
    },
    [toast]
  );

  const handleImageDialogClose = useCallback((open: boolean) => {
    setImageUploadDialogOpen(open);
    if (!open) {
      setImageFile(null);
      setSelectedImageRow(null);
    }
  }, []);

  return {
    imageModalOpen,
    setImageModalOpen,
    imagePreviewUrl,
    imageUploadDialogOpen,
    imageFile,
    handleImageClick,
    handleImageUploadClick,
    handleImageUpload,
    handleImageFileSelect,
    handleImageDialogClose,
  };
};

