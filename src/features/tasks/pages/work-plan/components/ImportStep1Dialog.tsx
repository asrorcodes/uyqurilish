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
  buildingSection: Array<{ id: number; name: string }>;
}

export const ImportStep1Dialog = ({
  open,
  onOpenChange,
  selectedSection,
  onSectionChange,
  onContinue,
  buildingSection,
}: ImportStep1DialogProps) => {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(o) => {
        if (o) {
          (document.activeElement as HTMLElement | null)?.blur();
        }
        onOpenChange(o);
      }}
    >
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
            value={selectedSection ?? ""}
            onValueChange={onSectionChange}
          >
            <SelectTrigger className="mt-2">
              <SelectValue placeholder="Tanlang" />
            </SelectTrigger>
            <SelectContent>
              {buildingSection.map((section) => (
                <SelectItem key={section.id} value={section.id.toString()}>
                  {section.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <p className="text-gray-600 text-sm mt-4">
          Танланган объект бўлимига маълумотлар юкланади. Давом этишдан олдин
          тўғри бўлимни танлаганингизга ишонч ҳосил қилинг.
        </p>

        <AlertDialogFooter className="mt-6">
          <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
          <Button onClick={onContinue} className="bg-[#635bff] text-white">Давом этиш</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

