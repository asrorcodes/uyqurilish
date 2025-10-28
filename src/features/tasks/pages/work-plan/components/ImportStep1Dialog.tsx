import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface ImportStep1DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedSection: string | null;
  onSectionChange: (section: string) => void;
  onContinue: () => void;
}

export const ImportStep1Dialog = ({
  open,
  onOpenChange,
  selectedSection,
  onSectionChange,
  onContinue,
}: ImportStep1DialogProps) => {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Маълумотларни импорт қилиш</AlertDialogTitle>
          <AlertDialogDescription>
            Объект бўлимини танланг
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="mt-3">
          <label className="text-sm font-medium">Объект бўлими</label>
          <Select
            value={selectedSection || undefined}
            onValueChange={onSectionChange}
          >
            <SelectTrigger className="mt-2">
              <SelectValue placeholder="Tanlang" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="New Park">New Park</SelectItem>
              <SelectItem value="Mega Mall">Mega Mall</SelectItem>
              <SelectItem value="Business Center">Business Center</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <p className="text-gray-600 text-sm mt-4">
          Танланган объект бўлимига маълумотлар юкланади. Давом этишдан олдин
          тўғри бўлимни танлаганингизга ишонч ҳосил қилинг.
        </p>

        <AlertDialogFooter className="mt-6">
          <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
          <Button onClick={onContinue}>Давом этиш</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

