import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
interface ImportStep1DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedBuilding: string | null;
  hideBuildingSelect?: boolean;
  onBuildingChange: (building: string) => void;
  selectedSection: string | null;
  onSectionChange: (section: string) => void;
  onContinue: () => void;
  buildings: Array<{ id: number; name: string }>;
  buildingSection: Array<{ id: number; name: string; buildingId?: number }>;
}

export const ImportStep1Dialog = ({
  open,
  onOpenChange,
  selectedBuilding,
  hideBuildingSelect = false,
  onBuildingChange,
  selectedSection,
  onSectionChange,
  onContinue,
  buildings,
  buildingSection,
}: ImportStep1DialogProps) => {
  // Tanlangan obyektning bo'limlarini filtrlash
  const filteredSections = selectedBuilding
    ? buildingSection.filter(
        (section) => section.buildingId?.toString() === selectedBuilding
      )
    : [];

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
            Аввал объектни, кейин объект бўлимини танланг
          </AlertDialogDescription>
        </AlertDialogHeader>

        {!hideBuildingSelect && (
          <div className="mt-3">
            <label className="text-sm font-medium">Объект</label>
            <Select
              value={selectedBuilding ?? ''}
              onValueChange={(value) => {
                onBuildingChange(value);
                // Obyekt o'zgarganda bo'lim tanlovini tozalash
                onSectionChange('');
              }}
            >
              <SelectTrigger className="mt-2">
                <SelectValue placeholder="Объектни танланг" />
              </SelectTrigger>
              <SelectContent>
                {buildings.map((building) => (
                  <SelectItem key={building.id} value={building.id.toString()}>
                    {building.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <div className="mt-4">
          <label className="text-sm font-medium">Объект бўлими</label>
          <Select
            value={selectedSection ?? ''}
            onValueChange={onSectionChange}
            disabled={!selectedBuilding || filteredSections.length === 0}
          >
            <SelectTrigger className="mt-2">
              <SelectValue
                placeholder={
                  !selectedBuilding
                    ? 'Аввал объектни танланг'
                    : filteredSections.length === 0
                    ? 'Бўлим топилмади'
                    : 'Бўлимни танланг'
                }
              />
            </SelectTrigger>
            <SelectContent>
              {filteredSections.map((section) => (
                <SelectItem key={section.id} value={section.id.toString()}>
                  {section.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <p className="text-gray-600 text-sm mt-4">
          Танланган объект бўлимига маълумотлар юкланади. Давом этишдан олдин
          тўғри объект ва бўлимни танлаганингизга ишонч ҳосил қилинг.
        </p>

        <AlertDialogFooter className="mt-6">
          <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
          <Button
            onClick={onContinue}
            className="bg-[#635bff] text-white"
            disabled={!selectedBuilding || !selectedSection}
          >
            Давом этиш
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};
