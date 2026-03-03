import { memo } from 'react';
import { Dialog, DialogContent, DialogFooter } from '@/components/ui/dialog';
import { DialogTitle } from '@radix-ui/react-dialog';
import { Button } from '@/components/ui/button';
import { Trash2, ImagePlus } from 'lucide-react';

interface ImagePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageUrl: string;
  alt?: string;
  /** Ўчириш тугмаси (расмни ўчириш) */
  onDelete?: () => void | Promise<void>;
  /** Ўзгартириш тугмаси (янги расм юклаш) */
  onChangeImage?: () => void;
  deleteLoading?: boolean;
}

export const ImagePreviewDialog = memo(
  ({
    open,
    onOpenChange,
    imageUrl,
    alt = 'Preview',
    onDelete,
    onChangeImage,
    deleteLoading = false,
  }: ImagePreviewDialogProps) => {
    const handleChange = () => {
      onOpenChange(false);
      onChangeImage?.();
    };

    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-[95vw] sm:max-w-6xl max-h-[95vh] flex flex-col">
          <DialogTitle className="sr-only">{alt}</DialogTitle>
          <div className="flex justify-center items-center min-h-[60vh] flex-1 overflow-auto">
            <img
              src={imageUrl}
              alt={alt}
              className="max-h-[85vh] max-w-full w-auto rounded-lg object-contain"
            />
          </div>
          {(onDelete || onChangeImage) && (
            <DialogFooter className="flex gap-2 sm:gap-0">
              {onChangeImage && (
                <Button type="button" variant="outline" onClick={handleChange} className="gap-2">
                  <ImagePlus className="size-4" />
                  Ўзгартириш
                </Button>
              )}
              {onDelete && (
                <Button
                  type="button"
                  variant="destructive"
                  onClick={onDelete}
                  disabled={deleteLoading}
                  className="gap-2"
                >
                  {deleteLoading ? (
                    <span className="animate-pulse">Кутмоқда...</span>
                  ) : (
                    <>
                      <Trash2 className="size-4" />
                      Ўчириш
                    </>
                  )}
                </Button>
              )}
            </DialogFooter>
          )}
        </DialogContent>
      </Dialog>
    );
  }
);

ImagePreviewDialog.displayName = 'ImagePreviewDialog';
