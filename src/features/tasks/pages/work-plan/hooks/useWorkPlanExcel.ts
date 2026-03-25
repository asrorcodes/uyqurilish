import { useCallback } from "react";
import { useExcelImport } from "./useExcel";
import { useAppToast } from "@/components/common/toast";

interface UseWorkPlanExcelProps {
  selectedSection: string | null;
  ensureCanModify: () => boolean;
  onImportStep1Close: () => void;
  onImportStep2Open: () => void;
  onImportStep2Close: () => void;
  onFileSet: (file: File | null) => void;
  onRefetch: () => void;
}

export function useWorkPlanExcel({
  selectedSection,
  ensureCanModify,
  onImportStep1Close,
  onImportStep2Open,
  onImportStep2Close,
  onFileSet,
  onRefetch,
}: UseWorkPlanExcelProps) {
  const toast = useAppToast();
  const {
    loading: excelReadLoading,
    uploadLoading: excelUploadLoading,
    error: excelReadError,
    cells: excelCells,
    read: readExcel,
    confirm: confirmExcel,
    reset: resetExcel,
  } = useExcelImport();

  const handleContinueStep1 = useCallback(() => {
    if (!ensureCanModify()) return;
    onImportStep1Close();
    resetExcel(); // Step1'dan Step2'ga o'tishda tozalash
    onImportStep2Open();
  }, [ensureCanModify, onImportStep1Close, onImportStep2Open, resetExcel]);

  const handleFileChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!ensureCanModify()) return;
      const uploaded = e.target.files?.[0];
      if (uploaded) {
        onFileSet(uploaded);
        await readExcel(uploaded);
      }
    },
    [ensureCanModify, readExcel, onFileSet],
  );

  const handleConfirmExcel = useCallback(async () => {
    if (!ensureCanModify()) return;
    if (!selectedSection) {
      toast.error("Хатолик", "Объект бўлими танланмаган");
      return;
    }
    try {
      await confirmExcel(Number(selectedSection));
      toast.success("Муффақиятли", "Смета муваффақиятли юкланди");
      onImportStep2Close();
      resetExcel();
      onFileSet(null);
      onRefetch(); // Refresh data after successful import
    } catch (err: any) {
      const customMsg =
        err?.response?.data?.message || err.message || "Тасдиқлашда хатолик";
      const metadata = err?.response?.data?.metadata;

      if (
        err?.response?.status === 400 &&
        metadata?.order &&
        metadata?.columnOrder
      ) {
        const errorMsg = `${metadata.order}- қаторнинг ${metadata.columnOrder} - устунидаги қиймат мос келмади.`;
        toast.error("Хатолик", errorMsg);
      } else {
        toast.error("Хатолик", customMsg);
      }
    }
  }, [
    ensureCanModify,
    selectedSection,
    confirmExcel,
    resetExcel,
    toast,
    onImportStep2Close,
    onFileSet,
    onRefetch,
  ]);

  return {
    excelReadLoading,
    excelUploadLoading,
    excelReadError,
    excelCells,
    handleContinueStep1,
    handleFileChange,
    handleConfirmExcel,
    resetExcel,
  }; // Export qilish
}
