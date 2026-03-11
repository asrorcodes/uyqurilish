import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MultiSelectEditableCombobox } from "@/components/common/MultiSelectEditableCombobox";
import { createWorker } from "../api/accountantsApi";
import { useAppToast } from "@/components/common/Toast";
import { Loader2 } from "lucide-react";
import { FormattedNumberInput } from "@/components/common/inputs/FormattedNumberInput";

interface CreateWorkerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  buildings: Array<{ id: number; name: string }>;
}

export const CreateWorkerDialog = ({
  open,
  onOpenChange,
  onSuccess,
  buildings,
}: CreateWorkerDialogProps) => {
  const toast = useAppToast();
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [buildingIds, setBuildingIds] = useState<string[]>([]);
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("+998");
  const [job, setJob] = useState("");
  const [salary, setSalary] = useState<number | undefined>();

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      // Reset form
      setBuildingIds([]);
      setFullName("");
      setPhoneNumber("+998");
      setJob("");
      setSalary(undefined);
    }
    onOpenChange(newOpen);
  };

  const handlePhoneNumberChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    let value = e.target.value;
    if (!value.startsWith("+998")) {
      value = "+998";
    }
    setPhoneNumber(value);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!fullName.trim() || !phoneNumber.trim() || !job.trim()) {
      toast.error("Хатолик", "Барча мажбурий майдонларни тўлдиринг");
      return;
    }

    if (phoneNumber.length < 13) {
      toast.error("Хатолик", "Телефон рақамини тўлиқ киритинг");
      return;
    }

    setIsSubmitting(true);
    try {
      await createWorker({
        fullName: fullName.trim(),
        phoneNumber: phoneNumber.trim(),
        job: job.trim(),
        salary: salary || 0,
        buildingIds: buildingIds.map(Number),
      });

      toast.success("Муваффақиятли", "Ишчи муваффақиятли қўшилди");
      onSuccess();
      handleOpenChange(false);
    } catch (error: any) {
      console.error("Create worker error:", error);
      const errorMessage =
        error?.response?.data?.message ||
        error.message ||
        "Ишчи қўшишда хатолик юз берди";
      toast.error("Хатолик", errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-[700px] bg-white">
        <DialogHeader>
          <DialogTitle>Ишчи қўшиш</DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="space-y-2">
            <Label className="text-gray-500">Объектлар</Label>
            <div className="w-full">
              <MultiSelectEditableCombobox
                values={buildingIds}
                options={buildings.map((b) => ({
                  label: b.name,
                  value: String(b.id),
                }))}
                onChange={setBuildingIds}
                placeholder="Объект танланг"
                searchPlaceholder="Излаш..."
                emptyMessage="Объект топилмади"
                allowCustomValue={false}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-gray-500">
                Ф.И.Ш <span className="text-red-500">*</span>
              </Label>
              <Input
                placeholder="Тўлиқ исм"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label className="text-gray-500">
                Телефон рақами <span className="text-red-500">*</span>
              </Label>
              <Input
                placeholder="+998"
                value={phoneNumber}
                onChange={handlePhoneNumberChange}
                required
                maxLength={13}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label className="text-gray-500">
                Касби <span className="text-red-500">*</span>
              </Label>
              <Input
                placeholder="Касби"
                value={job}
                onChange={(e) => setJob(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label className="text-gray-500">Маош</Label>
              <FormattedNumberInput
                value={salary}
                onChange={setSalary}
                placeholder="Маош (ихтиёрий)"
              />
            </div>
          </div>

          <DialogFooter className="gap-2 sm:gap-0 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => handleOpenChange(false)}
              disabled={isSubmitting}
            >
              Бекор қилиш
            </Button>
            <Button
              type="submit"
              disabled={
                isSubmitting || !fullName || phoneNumber.length < 13 || !job
              }
              className="bg-[#8b98a5] hover:bg-[#73818f] text-white"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Сақланмоқда...
                </>
              ) : (
                "Қўшиш"
              )}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};
