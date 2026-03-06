import { memo } from "react";
import { Paperclip, ChevronDown, ChevronUp, Upload, Trash2, Eye, Loader2, FileDown } from "lucide-react";
import { formatFileSize } from "../utils/editWorkOrderModalUtils";
import type { Files } from "../api/boardApi";

export interface FilesSectionProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Hujjatlar — bosilganda url orqali yuklab olish */
  files: Files[];
  /** Rasmlar — bosilganda preview (ko‘rish) */
  images?: Files[];
  uploading: boolean;
  onFileSelect: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onRemoveFile: (filePath: string) => void;
  /** Faqat files uchun: shu brauzer oynasida yuklab olish (yangi tab ochilmasin) */
  onDownload?: (url: string, name: string) => void | Promise<void>;
  /** Faqat images uchun: rasm preview modal */
  onPreview: (url: string) => void;
  reportData: unknown;
  onReportClick: () => void;
}

export const FilesSection = memo(function FilesSection({
  open,
  onOpenChange,
  files,
  images = [],
  uploading,
  onFileSelect,
  onRemoveFile,
  onDownload,
  onPreview,
  reportData,
  onReportClick,
}: FilesSectionProps) {
  const totalCount = files.length + images.length;
  return (
    <div className="border rounded-lg overflow-hidden">
      <button
        onClick={() => onOpenChange(!open)}
        className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
      >
        <div className="flex items-center gap-2">
          <Paperclip size={18} className="text-gray-600" />
          <span className="font-medium text-gray-900">Файллар ({totalCount})</span>
        </div>
        {open ? (
          <ChevronUp size={20} className="text-gray-500" />
        ) : (
          <ChevronDown size={20} className="text-gray-500" />
        )}
      </button>

      {open && (
        <div className="p-4 space-y-4">
          <div className="flex items-center gap-3">
            <input
              type="file"
              id="file-upload"
              className="hidden"
              accept="*/*"
              onChange={onFileSelect}
              disabled={uploading}
            />
            <label
              htmlFor="file-upload"
              className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all select-none ${
                uploading
                  ? "bg-blue-50 border-[#635bff] text-[#635bff] cursor-not-allowed pointer-events-none"
                  : "bg-white border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-[#635bff] hover:text-[#635bff] cursor-pointer"
              }`}
            >
              {uploading ? (
                <>
                  <Loader2 size={16} className="animate-spin text-[#635bff]" />
                  <span>Юкланмоқда...</span>
                </>
              ) : (
                <>
                  <Upload size={16} />
                  <span>Файл юклаш</span>
                </>
              )}
            </label>
            <span className="text-xs text-gray-400">
              Excel, PDF, JPG ва бошқа файллар — максимум 1MB
            </span>
          </div>

          {(files.length > 0 || images.length > 0) && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {/* Rasmlar — preview (ko‘rish) */}
              {images.map((item) => (
                <div
                  key={`img-${item.filePath || item.name}`}
                  className="relative bg-white rounded-xl overflow-hidden border shadow-sm"
                >
                  <button
                    onClick={() => onRemoveFile(item.filePath)}
                    className="absolute top-2 right-2 z-20 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition"
                    title="Ўчириш"
                  >
                    <Trash2 size={16} />
                  </button>
                  <div
                    className="w-full h-60 border border-gray-300 rounded-md overflow-hidden cursor-pointer group relative bg-gray-50 flex items-center justify-center"
                    onClick={(e) => {
                      e.stopPropagation();
                      onPreview(item.url);
                    }}
                  >
                    <img
                      src={item.url}
                      alt={item.name}
                      className="w-full h-60 object-cover rounded-xl"
                    />
                    <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 z-10">
                      <Eye className="text-white" size={26} />
                    </div>
                  </div>
                  <div className="p-2 text-center">
                    <p className="text-sm font-medium text-gray-900 truncate">
                      {item.name}
                    </p>
                    <p className="text-xs text-gray-500">
                      {formatFileSize(item.size)}
                    </p>
                  </div>
                </div>
              ))}
              {/* Hujjatlar (files) — shu oynada yuklab olish (yangi tab ochilmaydi) */}
              {files.map((item) => (
                <div
                  key={`file-${item.filePath || item.name}`}
                  className="relative bg-white rounded-xl overflow-hidden border shadow-sm"
                >
                  <button
                    onClick={() => onRemoveFile(item.filePath)}
                    className="absolute top-2 right-2 z-20 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition"
                    title="Ўчириш"
                  >
                    <Trash2 size={16} />
                  </button>
                  <button
                    type="button"
                    onClick={() => onDownload?.(item.url, item.name)}
                    className="w-full min-h-[140px] border border-gray-300 rounded-md overflow-hidden cursor-pointer group relative bg-gray-50 flex flex-col items-center justify-center gap-2 p-4 hover:bg-gray-100 transition-colors text-gray-700"
                  >
                    <FileDown size={40} className="text-gray-400 group-hover:text-[#635bff]" />
                    <span className="text-sm font-medium px-2 text-center truncate max-w-full">
                      {item.name}
                    </span>
                    <span className="text-xs text-gray-500">
                      {formatFileSize(item.size)} — юклаб олиш
                    </span>
                  </button>
                </div>
              ))}
            </div>
          )}

          {reportData != null ? (
            <div
              className="flex items-center gap-2 border rounded-lg p-2 cursor-pointer text-sm"
              onClick={(e) => {
                e.stopPropagation();
                onReportClick();
              }}
            >
              <Eye className="text-gray-500" size={20} />
              Иш бўйича ҳисобот.pdf
            </div>
          ) : null}
        </div>
      )}
    </div>
  );
});
