import { memo } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { DialogTitle } from '@radix-ui/react-dialog';

interface ImagePreviewDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  imageUrl: string;
  alt?: string;
}

export const ImagePreviewDialog = memo(
  ({
    open,
    onOpenChange,
    imageUrl,
    alt = 'Preview',
  }: ImagePreviewDialogProps) => {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="max-w-4xl">
          <DialogTitle></DialogTitle>
          <div className="flex justify-center">
            <img src={imageUrl} alt={alt} className="max-h-[80vh] rounded-lg" />
          </div>
        </DialogContent>
      </Dialog>
    );
  }
);

ImagePreviewDialog.displayName = 'ImagePreviewDialog';
