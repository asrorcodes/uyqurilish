/**
 * Hujjatlar tab — obyekt hujjatlari: Shartnoma, Fayllar, Rasmlar.
 * API: POST /files?type=BUILDING&category=CONTRACT|OTHER|IMAGE&id={buildingId}
 * Ko‘rish: fayl yangi tabda, rasmlar preview dialogda.
 */
import { useRef, useState, useEffect } from "react";
import {
  FileText,
  Image as ImageIcon,
  Upload,
  Loader2,
  Eye,
  FileDown,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  uploadBuildingDocuments,
  normalizeUploadResponse,
} from "../api/buildingApi";
import type { BuildingFileCategory } from "../api/buildingApi";

const API_BASE =
  import.meta.env.VITE_API_URL || "http://84.247.139.7:8081/api/v1";

function getViewUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  const base = API_BASE.endsWith("/") ? API_BASE.slice(0, -1) : API_BASE;
  return url.startsWith("/") ? `${base}${url}` : `${base}/${url}`;
}

/** Faylni yuklab olish uchun URL (forceDownload=true) */
function getDownloadUrl(url: string): string {
  const viewUrl = getViewUrl(url);
  if (viewUrl.includes("forceDownload=")) {
    return viewUrl.replace(/forceDownload=false/i, "forceDownload=true");
  }
  return viewUrl + (viewUrl.includes("?") ? "&" : "?") + "forceDownload=true";
}

function formatFileSize(bytes: number | string | undefined): string {
  const n = typeof bytes === "string" ? parseInt(bytes, 10) : bytes;
  if (n == null || isNaN(n) || n === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(n) / Math.log(k));
  return Math.round((n / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}

export interface DocumentItem {
  name: string;
  url: string;
  filePath?: string;
  mimeType?: string;
  size?: number;
}

export interface BuildingDocumentsTabProps {
  buildingId: number | null;
  contractFiles?: DocumentItem[];
  files?: DocumentItem[];
  images?: DocumentItem[];
  /** Yuklashdan keyin obyektni qayta yuklash (building refetch) */
  onUploadSuccess?: () => void;
}

type SectionKey = "contract" | "files" | "images";

function DocumentSectionBlock({
  title,
  icon: Icon,
  items,
  emptyLabel,
  category,
  sectionKey,
  buildingId,
  onUploadSuccess,
  isImageSection = false,
}: {
  title: string;
  icon: React.ElementType;
  items: DocumentItem[];
  emptyLabel: string;
  category: BuildingFileCategory;
  sectionKey: SectionKey;
  buildingId: number | null;
  onUploadSuccess?: () => void;
  isImageSection?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = `building-doc-upload-${sectionKey}`;
  const [uploading, setUploading] = useState(false);
  const [justUploaded, setJustUploaded] = useState<DocumentItem[]>([]);
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(
    null,
  );

  const displayItems = [...items, ...justUploaded];

  useEffect(() => {
    setJustUploaded([]);
  }, [items]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files;
    if (!selected?.length || !buildingId) return;
    const fileList = Array.from(selected);
    setUploading(true);
    try {
      const res = await uploadBuildingDocuments(buildingId, category, fileList);
      const added = normalizeUploadResponse(res).map((f) => ({
        name: f.name,
        url: f.url,
        filePath: f.filePath,
        mimeType: f.mimeType,
        size: f.size,
      }));
      setJustUploaded((prev) => [...prev, ...added]);
      onUploadSuccess?.();
      if (inputRef.current) inputRef.current.value = "";
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      setUploading(false);
    }
  };

  const isImage = (item: DocumentItem) =>
    isImageSection || (item.mimeType ?? "").startsWith("image/");

  const openPreview = (item: DocumentItem) => {
    if (isImage(item)) {
      setPreview({ url: getViewUrl(item.url), name: item.name });
    } else {
      window.open(getViewUrl(item.url), "_blank", "noopener,noreferrer");
    }
  };

  return (
    <>
      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-gray-200 bg-gray-50 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-lg bg-gray-200 flex items-center justify-center text-gray-600">
              <Icon className="w-5 h-5" />
            </div>
            <h3 className="font-semibold text-gray-900">{title}</h3>
            {displayItems.length > 0 && (
              <span className="text-sm text-gray-500">({displayItems.length} та)</span>
            )}
          </div>
          {buildingId != null && (
            <div className="flex items-center gap-2">
              <input
                id={inputId}
                ref={inputRef}
                type="file"
                multiple
                className="hidden"
                accept={isImageSection ? "image/*" : undefined}
                onChange={handleUpload}
              />
              <label
                htmlFor={uploading ? undefined : inputId}
                className={
                  uploading
                    ? "inline-flex items-center gap-2 px-4 py-2 rounded-md border border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed text-sm font-medium"
                    : "inline-flex items-center gap-2 px-4 py-2 rounded-md border border-gray-300 bg-white hover:bg-gray-50 cursor-pointer text-sm font-medium text-gray-700"
                }
              >
                {uploading ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Upload className="w-4 h-4" />
                )}
                Юкланг
              </label>
            </div>
          )}
        </div>
        <div className="p-4 min-h-[140px]">
          {displayItems.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {displayItems.map((f, i) =>
                isImage(f) ? (
                  <div
                    key={i}
                    className="relative bg-white rounded-xl overflow-hidden border border-gray-200 shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => openPreview(f)}
                      className="w-full border border-gray-200 rounded-lg overflow-hidden cursor-pointer group relative bg-gray-50 flex items-center justify-center hover:border-gray-300 transition-colors"
                    >
                      <img
                        src={getViewUrl(f.url)}
                        alt={f.name}
                        className="w-full h-60 object-cover"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 z-10">
                        <Eye className="text-white" size={26} />
                      </div>
                    </button>
                    <div className="p-2 text-center">
                      <p className="text-sm font-medium text-gray-900 truncate" title={f.name}>
                        {f.name}
                      </p>
                      {f.size != null && (
                        <p className="text-xs text-gray-500">
                          {formatFileSize(f.size)}
                        </p>
                      )}
                    </div>
                  </div>
                ) : (
                  <div className="relative bg-white rounded-xl overflow-hidden border border-gray-200 shadow-sm">
                    <a
                      href={getDownloadUrl(f.url)}
                      download={f.name || undefined}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex min-h-[140px] border border-gray-200 rounded-lg overflow-hidden cursor-pointer group relative bg-gray-50 flex-col items-center justify-center gap-2 p-4 hover:bg-gray-100 transition-colors text-gray-700 no-underline"
                    >
                      <FileDown size={40} className="text-gray-400 group-hover:text-[#635bff]" />
                      <span className="text-sm font-medium px-2 text-center truncate max-w-full">
                        {f.name}
                      </span>
                      <span className="text-xs text-gray-500">
                        {f.size != null
                          ? `${formatFileSize(f.size)} — юклаб олиш`
                          : "Юклаб олиш"}
                      </span>
                    </a>
                    <div className="p-2 flex justify-center">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="h-7 text-xs gap-1 text-[#635bff] hover:text-[#5548e6] hover:bg-[#635bff]/10"
                        onClick={(e) => {
                          e.preventDefault();
                          window.open(getViewUrl(f.url), "_blank", "noopener,noreferrer");
                        }}
                      >
                        <Eye className="w-3 h-3" />
                        Ko&apos;rish
                      </Button>
                    </div>
                  </div>
                ),
              )}
            </div>
          ) : (
            <div className="h-[120px] border-2 border-dashed border-gray-200 rounded-lg flex flex-col items-center justify-center text-gray-400 bg-gray-50/50">
              <Icon className="w-10 h-10 mb-2" />
              <span className="text-sm">{emptyLabel}</span>
            </div>
          )}
        </div>
      </div>

      {/* Rasm preview dialog */}
      <Dialog open={!!preview} onOpenChange={() => setPreview(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="truncate pr-8">{preview?.name}</DialogTitle>
          </DialogHeader>
          <div className="flex-1 min-h-0 overflow-auto flex items-center justify-center p-4">
            {preview && (
              <img
                src={preview.url}
                alt={preview.name}
                className="max-w-full max-h-[70vh] object-contain"
              />
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export function BuildingDocumentsTab({
  buildingId,
  contractFiles = [],
  files = [],
  images = [],
  onUploadSuccess,
}: BuildingDocumentsTabProps) {
  return (
    <div className="space-y-6">
      <DocumentSectionBlock
        title="Шартнома"
        icon={FileText}
        items={contractFiles}
        emptyLabel="Шартнома файлини юкланг"
        category="CONTRACT"
        sectionKey="contract"
        buildingId={buildingId}
        onUploadSuccess={onUploadSuccess}
      />

      <DocumentSectionBlock
        title="Файллар"
        icon={FileText}
        items={files}
        emptyLabel="Файл юкланг"
        category="OTHER"
        sectionKey="files"
        buildingId={buildingId}
        onUploadSuccess={onUploadSuccess}
      />

      <DocumentSectionBlock
        title="Расмлар"
        icon={ImageIcon}
        items={images}
        emptyLabel="Расм юкланг"
        category="OTHER"
        sectionKey="images"
        buildingId={buildingId}
        onUploadSuccess={onUploadSuccess}
        isImageSection
      />

      {buildingId == null && (
        <p className="text-sm text-gray-500">Объект танланмаган.</p>
      )}
    </div>
  );
}
