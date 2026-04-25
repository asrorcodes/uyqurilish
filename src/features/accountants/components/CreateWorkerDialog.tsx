import { useEffect, useState } from "react";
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
import { MultiSelectEditableCombobox } from "@/components/common/multi-select-editable-combobox";
import {
  createWorker,
  deleteWorker,
  updateWorker,
} from "../api/accountantsApi";
import { useAppToast } from "@/components/common/toast";
import { Loader2 } from "lucide-react";
import { FormattedNumberInput } from "@/components/common/formatted-number-input";
import type { StaffItem, UpdateWorkerPayload } from "../types";
import PhoneNumberInput from "@/components/common/phone-number-input";
import { ConfirmDialog } from "@/components/common/confirm-dialog/components/confirm-dialog";

interface CreateWorkerDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  buildings: Array<{ id: number; name: string }>;
  staff: StaffItem | null;
  isEdit: boolean;
}

const getRoleNameUz = (role: string): string => {
  const roleMap: Record<string, string> = {
    ADMIN: "Админ",
    PTO: "ПТО",
    ACCOUNTANT: "Бухгалтер",
    FOREMAN: "Прораб",
    SUPPLIER: "Таъминотчи",
    CHIEF: "Бригадир",
    WAREHOUSEMAN: "Омборчи",
  };

  let key = role.toUpperCase();
  if (key.startsWith("APP_")) {
    key = key.slice(4);
  }

  return roleMap[key] || role;
};

export const CreateWorkerDialog = ({
  open,
  onOpenChange,
  onSuccess,
  buildings,
  staff,
  isEdit,
}: CreateWorkerDialogProps) => {
  const toast = useAppToast();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [buildingIds, setBuildingIds] = useState<string[]>([]);
  const [fullName, setFullName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("+998");
  const [job, setJob] = useState("");
  const [salary, setSalary] = useState<number | undefined>();
  useEffect(() => {
    if (open) {
      if (staff && isEdit) {
        setFullName(staff.fullName);
        setPhoneNumber(staff.phoneNumber);
        setJob(staff.job || "");
        setSalary(staff.salary);
        setBuildingIds(staff.buildings.map((b) => String(b.id)));
      } else {
        setBuildingIds(buildings.length > 0 ? [String(buildings[0].id)] : []);
        setFullName("");
        setPhoneNumber("+998");
        setJob("");
        setSalary(undefined);
      }
    }
  }, [staff, isEdit, open]);

  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      // Reset form
      setBuildingIds(buildings.length > 0 ? [String(buildings[0].id)] : []);
      setFullName("");
      setPhoneNumber("+998");
      setJob("");
      setSalary(undefined);
    }
    onOpenChange(newOpen);
  };

  const handlePhoneNumberChange = (val: string) => {
    setPhoneNumber(val);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const isStaff = staff?.type === "STAFF";

    if (!fullName.trim() || !phoneNumber.trim() || (!isStaff && !job.trim())) {
      toast.error("Хатолик", "Барча мажбурий майдонларни тўлдиринг");
      return;
    }

    if (phoneNumber.length < 13) {
      toast.error("Хатолик", "Телефон рақамини тўлиқ киритинг");
      return;
    }

    setIsSubmitting(true);
    if (isEdit && staff) {
      try {
        await updateWorker(staff.id, {
          fullName: fullName.trim(),
          phoneNumber: phoneNumber.trim(),
          job: job.trim(),
          salary: salary || 0,
          buildingIds: buildingIds.map(Number),
        } as UpdateWorkerPayload);

        toast.success("Муваффақиятли", "Ишчи муваффақиятли таҳрирланди");
        onSuccess();
        handleOpenChange(false);
      } catch (error: any) {
        console.error("Update worker error:", error);
        const errorMessage =
          error?.response?.data?.message ||
          error.message ||
          "Ишчи таҳрирлашда хатолик юз берди";
        toast.error("Хатолик", errorMessage);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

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

  const handleDelete = async () => {
    if (isEdit && staff) {
      try {
        setIsSubmitting(true);
        await deleteWorker(staff.id);
        toast.success("Муваффақиятли", "Ишчи муваффақиятли ўчирилди");
        onSuccess();
        handleOpenChange(false);
      } catch (error: any) {
        console.error("Delete worker error:", error);
        const errorMessage =
          error?.response?.data?.message ||
          error.message ||
          "Ишчи ўчиришда хатолик юз берди";
        toast.error("Хатолик", errorMessage);
      } finally {
        setIsSubmitting(false);
        setShowDeleteConfirm(false);
      }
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
              <PhoneNumberInput
                value={phoneNumber}
                onChange={handlePhoneNumberChange}
                placeholder="+998 (XX) XXX-XX-XX"
                className="mt-1"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            {isEdit && staff?.type === "STAFF" ? (
              <div className="space-y-2">
                <Label className="text-gray-500">Роллар</Label>
                <Input
                  value={(staff.roles || []).map(getRoleNameUz).join(", ")}
                  disabled
                  className="bg-gray-50"
                />
              </div>
            ) : (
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
            )}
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
            <div
              className={`w-full flex ${isEdit && staff?.type === "WORKER" ? "justify-between" : "justify-end"} gap-2`}
            >
              {isEdit && staff?.type === "WORKER" && (
                <Button
                  type="button"
                  variant="outline"
                  className="bg-red-500 hover:bg-red-600 text-white hover:text-white"
                  onClick={() => {
                    setShowDeleteConfirm(true);
                  }}
                  disabled={isSubmitting}
                >
                  Ўчириш
                </Button>
              )}
              <div className="flex gap-2">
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
                    isSubmitting ||
                    !fullName ||
                    phoneNumber.length < 13 ||
                    (!isEdit ? !job : staff?.type !== "STAFF" && !job)
                  }
                  className="bg-[#635bff] hover:bg-[#7200e0] text-white"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Сақланмоқда...
                    </>
                  ) : isEdit ? (
                    "Таҳрирлаш"
                  ) : (
                    "Қўшиш"
                  )}
                </Button>
              </div>
            </div>
          </DialogFooter>
        </form>
      </DialogContent>
      {showDeleteConfirm && (
        <ConfirmDialog
          open={showDeleteConfirm}
          onOpenChange={setShowDeleteConfirm}
          onConfirm={handleDelete}
          title="Ўчиришни тасдиқланг"
          description="Сиз ростдан ҳам ушбу ишчини ўчирмоқчимисиз? Ушбу амални ортга қайтариб бўлмайди."
          confirmText="Ўчириш"
          cancelText="Бекор қилиш"
          variant="destructive"
        />
      )}
    </Dialog>
  );
};
