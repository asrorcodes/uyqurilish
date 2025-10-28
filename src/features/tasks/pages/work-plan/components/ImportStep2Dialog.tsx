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

interface ImportStep2DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedSection: string | null;
  file: File | null;
  onFileChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onUpload: () => void;
}

export const ImportStep2Dialog = ({
  open,
  onOpenChange,
  selectedSection,
  file,
  onFileChange,
  onUpload,
}: ImportStep2DialogProps) => {
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Маълумотларни импорт қилиш</AlertDialogTitle>
          <AlertDialogDescription>Excel файлни юкланг</AlertDialogDescription>
        </AlertDialogHeader>

        <div className="mt-4 border rounded-lg p-4 bg-gray-50 text-center">
          <input
            type="file"
            accept=".xlsx,.xls,.csv"
            id="file-upload"
            className="hidden"
            onChange={onFileChange}
          />
          <label
            htmlFor="file-upload"
            className="cursor-pointer text-blue-600 hover:underline font-medium"
          >
            Файл танлаш
          </label>
          <p className="text-sm text-gray-500 mt-1">
            .xlsx, .xls ёки .csv форматидаги файлларни юкланг
          </p>
        </div>

        {file && (
          <p className="text-sm mt-2 text-center text-green-600">
            ✅ {file.name} tanlandi
          </p>
        )}

        <div className="mt-5 text-sm text-gray-700">
          <strong>Объект бўлими:</strong> {selectedSection}
        </div>

        <AlertDialogFooter className="mt-6">
          <AlertDialogCancel>Бекор қилиш</AlertDialogCancel>
          <Button onClick={onUpload}>Юклаш</Button>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
};

