import { useState, useCallback } from "react";
import { Upload, Eye } from "lucide-react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { api } from "@/shared/lib/axios";
import { useAppToast } from "@/components/common/Toast";

interface ResourceRow {
  resourceTypeId: number | string;
  url?: string | null;
  materialType?: string;
  name?: string;
  resourceTypeName?: string;
  code?: string;
}

interface UseResourceImageColumnOptions<T extends ResourceRow> {
  onUploaded?: () => void;
  entityType?: string;
  getDisplayName?: (row: T) => string;
}

const MAX_IMAGE_SIZE = 1024 * 1024; // 1MB

export const useResourceImageColumn = <T extends ResourceRow>(
  options: UseResourceImageColumnOptions<T> = {}
) => {
  const { onUploaded, entityType = "ResourceTypeEntity", getDisplayName } = options;
  const toast = useAppToast();

  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imagePreviewUrl, setImagePreviewUrl] = useState("");
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [selectedRow, setSelectedRow] = useState<T | null>(null);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [uploadLoading, setUploadLoading] = useState(false);

  const resetUploadState = useCallback(() => {
    setUploadDialogOpen(false);
    setSelectedRow(null);
    setImageFile(null);
    setUploadLoading(false);
  }, []);

  const handleImageClick = useCallback((url?: string | null) => {
    if (!url) return;
    setImagePreviewUrl(url);
    setImageModalOpen(true);
  }, []);

  const handleImageUploadClick = useCallback((row: T) => {
    if (!row?.resourceTypeId) {
      toast.warning("Огоҳлантириш", "Расмни мавжуд материаллар учунгина юклаш мумкин");
      return;
    }
    setSelectedRow(row);
    setUploadDialogOpen(true);
  }, [toast]);

  const handleFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (file.size > MAX_IMAGE_SIZE) {
      toast.error("Хатолик", "Rasm hajmi 1MB dan katta bo'лмаслиги лозим");
      return;
    }

    setImageFile(file);
  }, [toast]);

  const handleUploadImage = useCallback(async () => {
    if (!selectedRow || !selectedRow.resourceTypeId || !imageFile) {
      toast.error("Хатолик", "Rasm yoki material tanланмаган");
      return;
    }

    const formData = new FormData();
    formData.append("image", imageFile);

    try {
      setUploadLoading(true);
      await api.put(
        `/images?type=${entityType}&id=${selectedRow.resourceTypeId}`,
        formData,
        {
          headers: {
            "Content-Type": "multipart/form-data",
          },
        }
      );
      toast.success("Муваффақиятли", "Rasm yuklandi");
      resetUploadState();
      onUploaded?.();
    } catch (error: any) {
      const message = error?.response?.data?.message || "Rasm yuklashda xatolik";
      toast.error("Хатолик", message);
    } finally {
      setUploadLoading(false);
    }
  }, [entityType, imageFile, onUploaded, resetUploadState, selectedRow, toast]);

  const renderCell = useCallback((url: string | null | undefined, row: T) => {
    const hasImage = Boolean(url && String(url).trim() !== "");
    const canInteract = Boolean(row?.resourceTypeId);

    const displayName = getDisplayName
      ? getDisplayName(row)
      : row.materialType || row.resourceTypeName || row.name || row.code || "Расм";

    return (
      <div className="flex items-center justify-center py-1">
        <div
          className={`w-[60px] h-[60px] border border-gray-300 rounded-md overflow-hidden ${
            canInteract ? "cursor-pointer" : "cursor-not-allowed opacity-50"
          } group relative bg-gray-50 flex items-center justify-center`}
          title={displayName}
          onClick={(e) => {
            e.stopPropagation();
            if (!canInteract) return;
            if (hasImage) {
              handleImageClick(url);
            } else {
              handleImageUploadClick(row);
            }
          }}
        >
          {hasImage ? (
            <>
              <img 
                src={String(url)} 
                alt={displayName} 
                className="w-full h-full object-cover" 
                loading="lazy"
                decoding="async"
              />
              <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                <Eye className="text-white" size={24} />
              </div>
            </>
          ) : (
            <>
              <Upload className="text-gray-400" size={24} />
              <div className="absolute inset-0 bg-gray-200 bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                <Upload className="text-gray-600" size={24} />
              </div>
            </>
          )}
        </div>
      </div>
    );
  }, [getDisplayName, handleImageClick, handleImageUploadClick]);

  const ImageModals = useCallback(() => (
    <>
      <Dialog
        open={imageModalOpen}
        onOpenChange={(open) => {
          setImageModalOpen(open);
          if (!open) {
            setImagePreviewUrl("");
          }
        }}
      >
        <DialogContent className="max-w-4xl">
          <div className="flex justify-center">
            {imagePreviewUrl ? (
              <img src={imagePreviewUrl} alt="Material" className="max-h-[80vh] rounded-lg" />
            ) : null}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog
        open={uploadDialogOpen}
        onOpenChange={(open) => {
          if (!open) {
            resetUploadState();
          } else {
            setUploadDialogOpen(true);
          }
        }}
      >
        <DialogContent className="max-w-md">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Rasm yuklash</h3>

            {imageFile && (
              <div className="flex justify-center">
                <img
                  src={URL.createObjectURL(imageFile)}
                  alt="Preview"
                  className="max-h-64 rounded-lg"
                />
              </div>
            )}

            <div className="flex justify-center">
              <label htmlFor="resource-image-upload" className="cursor-pointer">
                <input
                  id="resource-image-upload"
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <div className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground">
                  <Upload size={16} />
                  Rasm tanlang
                </div>
              </label>
            </div>
            <p className="text-xs text-gray-500 text-center">Макс: 1МБ</p>

            <div className="flex justify-end gap-2">
              <Button
                variant="outline"
                onClick={() => resetUploadState()}
              >
                Бекор қилиш
              </Button>
              <Button
                onClick={handleUploadImage}
                disabled={!imageFile || uploadLoading}
                className="bg-[#635bff] hover:bg-[#7200e0]"
              >
                {uploadLoading ? "Юкланмоқда..." : "Юклаш"}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  ), [handleFileChange, handleUploadImage, imageFile, imageModalOpen, imagePreviewUrl, resetUploadState, uploadDialogOpen, uploadLoading]);

  return {
    renderCell,
    ImageModals,
  };
};

export default useResourceImageColumn;
