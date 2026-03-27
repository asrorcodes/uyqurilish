import { memo } from "react";
import {
  Paperclip,
  ChevronDown,
  ChevronUp,
  Upload,
  Trash2,
  Eye,
  Loader2,
  FileDown,
} from "lucide-react";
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
          <span className="font-medium text-gray-900">
            Файллар ({totalCount})
          </span>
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
            <div className="space-y-6">
              {/* Document Files (Minimal View) */}
              {files.filter((f) => !f.mimeType?.startsWith("image/")).length >
                0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {files
                    .filter((item) => !item.mimeType?.startsWith("image/"))
                    .map((item) => (
                      <div
                        key={`file-${item.filePath || item.name}`}
                        className="group relative flex items-center gap-3 p-3 bg-white rounded-xl border border-gray-200 shadow-sm hover:border-[#635bff] transition-all"
                      >
                        <div className="p-2 bg-blue-50 rounded-lg text-blue-600">
                          <FileDown size={24} />
                        </div>
                        <div
                          className="flex-1 min-w-0 cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            onDownload?.(item.url, item.name);
                          }}
                        >
                          <p className="text-sm font-medium text-gray-900 truncate">
                            {item.name}
                          </p>
                          <p className="text-xs text-gray-500">
                            {formatFileSize(item.size)}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onRemoveFile(item.filePath);
                          }}
                          className="p-2 text-gray-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                          title="Ўчириш"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    ))}
                </div>
              )}

              {/* Image Files (Full Preview) */}
              {(images.length > 0 ||
                files.filter((f) => f.mimeType?.startsWith("image/")).length >
                  0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[
                    ...images,
                    ...files.filter((f) => f.mimeType?.startsWith("image/")),
                  ].map((item) => (
                    <div
                      key={`img-${item.filePath || item.name}`}
                      className="relative bg-white rounded-xl overflow-hidden border shadow-sm group"
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onRemoveFile(item.filePath!);
                        }}
                        className="absolute top-2 right-2 z-20 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity shadow-lg hover:bg-red-600"
                        title="Ўчириш"
                      >
                        <Trash2 size={16} />
                      </button>
                      <div
                        className="w-full h-48 cursor-pointer relative bg-gray-50 flex items-center justify-center overflow-hidden"
                        onClick={(e) => {
                          e.stopPropagation();
                          onPreview(item.url);
                        }}
                      >
                        <img
                          src={item.url}
                          alt={item.name ?? ""}
                          loading="lazy"
                          className="w-full h-full object-cover transition-transform group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-40 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                          <Eye className="text-white" size={24} />
                        </div>
                      </div>
                      <div className="p-2.5">
                        <p className="text-xs font-medium text-gray-900 truncate">
                          {item.name}
                        </p>
                        <p className="text-[10px] text-gray-500">
                          {formatFileSize(item.size)}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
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
