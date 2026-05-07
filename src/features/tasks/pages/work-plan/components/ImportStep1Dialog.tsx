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
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useEffect, useState } from "react";
import { useAppToast } from "@/components/common/toast";
import { createBuildingSection } from "@/shared/common/buildingSectionApi";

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
  onRefetchSections?: () => Promise<void> | void;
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
  onRefetchSections,
}: ImportStep1DialogProps) => {
  const toast = useAppToast();
  const [newSectionName, setNewSectionName] = useState("");
  const [isSubmittingSection, setIsSubmittingSection] = useState(false);

  useEffect(() => {
    if (!open) {
      setNewSectionName("");
    }
  }, [open]);

  // Tanlangan obyektning bo'limlarini filtrlash
  const filteredSections = selectedBuilding
    ? buildingSection.filter(
        (section) => section.buildingId?.toString() === selectedBuilding,
      )
    : [];

  useEffect(() => {
    if (filteredSections?.length > 0 && !selectedSection) {
      onSectionChange(filteredSections[0].id.toString());
    }
  }, [filteredSections, onSectionChange, selectedSection]);

  const handleAddSection = async () => {
    if (!selectedBuilding || !newSectionName.trim()) return;
    try {
      setIsSubmittingSection(true);
      const res = await createBuildingSection({
        name: newSectionName.trim(),
        buildingId: Number(selectedBuilding),
        totalValue: null,
        moneyTypeId: null,
        contractNumber: null,
        startedDate: null,
        endedDate: null,
        floorCount: null,
        comment: null,
      });
      toast.success("Муваффақиятли", "Янги бўлим қўшилди");
      setNewSectionName("");

      if (onRefetchSections) {
        await onRefetchSections();
      }

      // Handle different API response structures (direct object vs wrapped in data)
      const newId = res?.id || (res as any)?.data?.id;
      if (newId) {
        onSectionChange(newId.toString());
      }
    } catch (err: any) {
      toast.error(
        "Хатолик",
        err?.response?.data?.message || "Бўлим қўшишда хатолик",
      );
    } finally {
      setIsSubmittingSection(false);
    }
  };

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
              value={selectedBuilding ?? ""}
              onValueChange={(value) => {
                onBuildingChange(value);
                // Obyekt o'zgarganda bo'lim tanlovini tozalash
                onSectionChange("");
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
            value={selectedSection ?? ""}
            onValueChange={onSectionChange}
            disabled={!selectedBuilding || filteredSections.length === 0}
          >
            <SelectTrigger className="mt-2">
              <SelectValue
                placeholder={
                  !selectedBuilding
                    ? "Аввал объектни танланг"
                    : filteredSections.length === 0
                      ? "Бўлим топилмади"
                      : "Бўлимни танланг"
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

          {selectedBuilding && (
            <div className="mt-4 flex flex-col gap-2">
              <p className="text-sm text-gray-500">
                {filteredSections.length === 0
                  ? "Ушбу объектда бўлимлар мавжуд эмас. Янги бўлим қўшинг:"
                  : "Ёки янги бўлим қўшинг:"}
              </p>
              <div className="flex gap-2">
                <Input
                  placeholder="Бўлим номини киритинг"
                  value={newSectionName}
                  onChange={(e) => setNewSectionName(e.target.value)}
                  disabled={isSubmittingSection}
                />
                <Button
                  onClick={handleAddSection}
                  disabled={!newSectionName.trim() || isSubmittingSection}
                >
                  Қўшиш
                </Button>
              </div>
            </div>
          )}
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
