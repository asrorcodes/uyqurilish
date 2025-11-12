import { Paperclip, Eye } from "lucide-react";

interface FileUploadCellProps {
  files: any[];
  transactionId: number;
  onFileUpload: (transactionId: number, file: File) => void;
  onViewFiles: (files: any[]) => void;
}

export const FileUploadCell = ({
  files,
  transactionId,
  onFileUpload,
  onViewFiles,
}: FileUploadCellProps) => {
  const hasFiles = files && files.length > 0;

  // Faqat saqlangan transactionlar uchun fayl yuklash mumkin
  if (transactionId < 0) {
    return (
      <div className="flex items-center justify-center">
        <Paperclip className="w-4 h-4 text-gray-300" />
      </div>
    );
  }

  // Agar fayl mavjud bo'lsa, ko'z iconini ko'rsatish
  if (hasFiles) {
    return (
      <div className="flex items-center justify-center" onClick={(e) => e.stopPropagation()}>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onViewFiles(files);
          }}
          className="cursor-pointer flex items-center justify-center hover:opacity-70 transition-opacity"
          title="Файлни кўриш"
        >
          <Eye className="w-4 h-4 text-gray-600 hover:text-blue-600 transition-colors" />
        </button>
      </div>
    );
  }

  // Agar fayl yo'q bo'lsa, fayl yuklash uchun Paperclip
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileUpload(transactionId, file);
    }
    e.target.value = "";
  };

  return (
    <div
      className="flex items-center justify-center relative"
      onClick={(e) => e.stopPropagation()}
    >
      <input
        type="file"
        id={`file-input-${transactionId}`}
        className="hidden"
        onChange={handleFileChange}
        onClick={(e) => e.stopPropagation()}
        accept="*/pdf*"
      />
      <label
        htmlFor={`file-input-${transactionId}`}
        className="cursor-pointer flex items-center justify-center"
        title="Файл юклаш"
        onClick={(e) => e.stopPropagation()}
      >
        <Paperclip className="w-4 h-4 text-gray-300 hover:text-blue-600 transition-colors" />
      </label>
    </div>
  );
};

