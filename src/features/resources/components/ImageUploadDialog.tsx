import { memo, useCallback } from "react";
import { Dialog, DialogContent } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Upload } from "lucide-react";

interface ImageUploadDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageFile: File | null;
  onFileSelect: (file: File | null) => void;
  onUpload: () => Promise<void>;
  uploadLoading?: boolean;
  resourceType: string; // "material", "instrument", "technique"
}

export const ImageUploadDialog = memo(({
  open,
  onOpenChange,
  imageFile,
  onFileSelect,
  onUpload,
  uploadLoading = false,
  resourceType,
}: ImageUploadDialogProps) => {
  const handleFileChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) {
        // Max size 1MB validation
        if (file.size > 1024 * 1024) {
          onFileSelect(null);
          return;
        }
        onFileSelect(file);
      }
    },
    [onFileSelect]
  );

  const handleClose = useCallback(() => {
    onOpenChange(false);
    onFileSelect(null);
  }, [onOpenChange, onFileSelect]);

  const handleUpload = useCallback(async () => {
    await onUpload();
  }, [onUpload]);

  return (
    <Dialog open={open} onOpenChange={handleClose}>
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
            <label
              htmlFor={`image-upload-${resourceType}`}
              className="cursor-pointer"
            >
              <input
                id={`image-upload-${resourceType}`}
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
            <Button variant="outline" onClick={handleClose}>
              Бекор қилиш
            </Button>
            <Button
              onClick={handleUpload}
              disabled={!imageFile || uploadLoading}
              className="bg-[#635bff] hover:bg-[#7200e0]"
            >
              {uploadLoading ? "Юкланмоқда..." : "Юклаш"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
});

ImageUploadDialog.displayName = "ImageUploadDialog";

