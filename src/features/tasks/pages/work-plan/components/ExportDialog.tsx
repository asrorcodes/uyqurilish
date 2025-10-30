import {
  AlertDialog,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { useEffect, useMemo, useState } from "react";
import { exportExcelBySection } from "../api/excelApi";
import { useAppToast } from "@/components/common/Toast";

interface ExportDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  buildingSection: Array<{ id: number; name: string }>;
  selectedSection?: string | null;
}

export const ExportDialog = ({ open, onOpenChange, buildingSection, selectedSection }: ExportDialogProps) => {
  const toast = useAppToast();
  const [sectionId, setSectionId] = useState<string>("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      // default from filter if provided
      setSectionId(selectedSection ?? "");
    } else {
      setLoading(false);
    }
  }, [open, selectedSection]);

  const sectionOptions = useMemo(() => buildingSection || [], [buildingSection]);

  const handleExport = async (id: string) => {
    if (!id) {
      toast.error("Хатолик", "Объект бўлими танланмаган");
      return;
    }
    try {
      setLoading(true);
      const blob = await exportExcelBySection(Number(id));
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `works-export-section-${id}.xlsx`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      toast.success("Муффақиятли", "Экспорт юкланди");
      onOpenChange(false);
    } catch (err: any) {
      const msg = err?.response?.data?.message || err.message || "Экспортда хатолик";
      toast.error("Хатолик", msg);
    } finally {
      setLoading(false);
    }
  };

  // Auto export if section available when opened
  useEffect(() => {
    if (open && sectionId) {
      handleExport(sectionId);
    }
  }, [open, sectionId]);

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Экспорт</AlertDialogTitle>
          <AlertDialogDescription>
            Объект бўлимни танланг. Агар фильтрда танланган бўлса, экспорт автоматик юкланади.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <div className="space-y-2">
          <label className="text-sm font-medium">Объект бўлими</label>
          <Select value={sectionId} onValueChange={(v) => setSectionId(v)}>
            <SelectTrigger>
              <SelectValue placeholder="Танланг" />
            </SelectTrigger>
            <SelectContent>
              {sectionOptions.map((s) => (
                <SelectItem key={s.id} value={String(s.id)}>
                  {s.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Бекор қилиш</AlertDialogCancel>
          <Button disabled={loading || !sectionId} onClick={() => handleExport(sectionId)}>
            {loading ? "Юкланмоқда..." : "Экспорт"}
          </Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

