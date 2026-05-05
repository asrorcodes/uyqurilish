/**
 * Hujjatlar tab — obyekt hujjatlari: Shartnoma, Fayllar, Rasmlar.
 * API: POST /files?type=BUILDING&category=CONTRACT|OTHER|IMAGE&id={buildingId}
 * Ko‘rish: fayl yangi tabda, rasmlar preview dialogda.
 */
import { useRef, useState, useEffect } from "react";
import { FormattedNumberInput } from "@/components/common/formatted-number-input/components/formatted-number-input";
import {
  FileText,
  Image as ImageIcon,
  Upload,
  Loader2,
  Eye,
  FileDown,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppToast } from "@/components/common/toast";
import { ConfirmDialog } from "@/components/common/confirm-dialog";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  uploadBuildingDocuments,
  normalizeUploadResponse,
  deleteFile,
} from "../api/buildingApi";
import type { BuildingFileCategory } from "../api/buildingApi";
import { api } from "@/shared/lib/axios";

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
  other?: {
    date?: string;
    amount?: number;
  };
}

export interface BuildingDocumentsTabProps {
  buildingId: number | null;
  contractFiles?: DocumentItem[];
  files?: DocumentItem[];
  f3Files?: DocumentItem[];
  images?: DocumentItem[];
  /** Yuklashdan keyin obyektni qayta yuklash (building refetch) */
  onUploadSuccess?: () => void;
}

type SectionKey = "contract" | "files" | "images";

function F3FormaPanel({
  buildingId,
  items,
  onUploadSuccess,
}: {
  buildingId: number | null;
  items: DocumentItem[];
  onUploadSuccess?: () => void;
}) {
  type F3UploadItem = {
    name: string;
    url: string;
    filePath: string;
    mimeType: string;
    size: number;
    other?: {
      date?: string;
      amount?: number;
    };
  };
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [justUploaded, setJustUploaded] = useState<DocumentItem[]>([]);
  const [amount, setAmount] = useState<number | null>(null);
  const [date, setDate] = useState<string>("");
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const toast = useAppToast();

  useEffect(() => {
    setJustUploaded([]);
  }, [items]);

  const displayItems = [...items, ...justUploaded];

  const handleUpload = async () => {
    if (!selectedFiles.length || !buildingId) {
      toast.error("Хатолик", "Юклаш учун камида 1 та файл танланг");
      return;
    }
    const fileList = selectedFiles;
    if (!amount || amount <= 0) {
      toast.error("Хатолик", "Миқдор (amount) ни тўғри киритинг");
      return;
    }
    if (!date) {
      toast.error("Хатолик", "Сана (date) ни киритинг");
      return;
    }
    const MAX_SIZE = 1 * 1024 * 1024;
    const oversized = fileList.filter((f) => f.size > MAX_SIZE);

    if (oversized.length > 0) {
      toast.error(
        "Хатолик",
        `Файл ҳажми 1 МБ дан ошмаслиги керак: ${oversized.map((f) => f.name).join(", ")}`,
      );
      return;
    }

    setUploading(true);
    try {
      const formData = new FormData();
      fileList.forEach((file) => {
        formData.append("files", file);
      });

      const res = await api.post<{ data: F3UploadItem | F3UploadItem[] }>(
        "/pto/buildings/files/f3",
        formData,
        {
          params: { id: buildingId, amount, date },
          headers: { "Content-Type": "multipart/form-data" },
        },
      );
      const added = normalizeUploadResponse(res.data).map((f) => ({
        name: f.name,
        url: f.url,
        filePath: f.filePath,
        mimeType: f.mimeType,
        size: f.size,
        other:
          "other" in (f as object)
            ? (
                f as {
                  other?: {
                    date?: string;
                    amount?: number;
                  };
                }
              ).other
            : undefined,
      }));
      setJustUploaded((prev) => [...prev, ...added]);
      onUploadSuccess?.();
      if (inputRef.current) inputRef.current.value = "";
      setSelectedFiles([]);
      setAmount(null);
      setDate("");
      setUploadModalOpen(false);
    } catch (err) {
      console.error("Upload error:", err);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
      <div className="flex items-center justify-start gap-2 px-3 py-2 border-b border-gray-100 bg-gray-50/80 flex-wrap">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gray-200 flex items-center justify-center text-gray-500">
            <FileText className="w-4 h-4" />
          </div>
          <h3 className="font-medium text-gray-800 text-sm">Ф3 Форма</h3>
          {displayItems.length > 0 && (
            <span className="text-xs text-gray-500">
              ({displayItems.length})
            </span>
          )}
        </div>
        {buildingId != null && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setUploadModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#635bff] hover:bg-[#5548e6] text-white cursor-pointer text-xs font-medium shadow-sm transition-all"
            >
              <UploadCloud className="w-3.5 h-3.5" />
              Юклаш (1 mb)
            </button>
          </div>
        )}
      </div>

      <div className="overflow-x-auto p-3">
        {displayItems.length === 0 ? (
          <div className="py-8 border border-dashed border-gray-200 rounded-lg flex flex-col items-center justify-center text-gray-400 bg-gray-50/30">
            <FileText className="w-8 h-8 mb-1.5 opacity-20" />
            <p className="text-xs font-medium">
              Ҳозирча ҳужжатлар йўқ. Ҳужжат юклаш тугмасини босинг.
            </p>
          </div>
        ) : (
          <table className="w-full text-sm border border-gray-300 rounded-lg overflow-hidden">
            <thead className="bg-gray-100">
              <tr>
                <th className="w-10 px-4 py-3 text-left font-semibold text-gray-700 border border-gray-300">
                  №
                </th>
                <th className="px-4 py-3 text-left font-semibold text-gray-700 border border-gray-300">
                  Ҳужжат
                </th>
                <th className="w-52 px-4 py-3 text-left font-semibold text-gray-700 border border-gray-300">
                  Қабул суммаси (UZS)
                </th>
                <th className="w-40 px-4 py-3 text-left font-semibold text-gray-700 border border-gray-300">
                  Қабул санаси
                </th>
              </tr>
            </thead>

            <tbody>
              {displayItems.map((item, idx) => (
                <tr key={`${item.url}-${idx}`} className="hover:bg-blue-50/40">
                  <td className="px-4 py-3 text-gray-700 border border-gray-200">
                    {idx + 1}
                  </td>

                  <td className="px-4 py-3 border border-gray-200">
                    <a
                      href={getViewUrl(item.url)}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="text-[#635bff] hover:underline"
                    >
                      {item.name}
                    </a>
                  </td>

                  <td className="px-4 py-3 text-gray-700 border border-gray-200">
                    {item.other?.amount != null
                      ? Number(item.other.amount).toLocaleString("en-US", {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 0,
                        })
                      : "-"}
                  </td>

                  <td className="px-4 py-3 text-gray-700 border border-gray-200">
                    {item.other?.date || "-"}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      <Dialog
        open={uploadModalOpen}
        onOpenChange={(open) => {
          if (!uploading) setUploadModalOpen(open);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Ф3 ҳужжат юклаш</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">
                Қабул суммаси
              </label>
              <FormattedNumberInput
                value={amount}
                onChange={setAmount}
                allowDecimals={true}
                allowNegative={false}
                emptyWhenZero
                placeholder="Масалан: 1,250,000"
                disabled={uploading}
                className="h-10"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">
                Қабул санаси
              </label>
              <input
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                className="h-10 w-full rounded-md border border-gray-300 px-3 text-sm outline-none focus:border-[#635bff]"
                disabled={uploading}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium text-gray-700">
                Файл(лар)
              </label>
              <input
                ref={inputRef}
                type="file"
                accept=".pdf, .doc, .docx, .xls, .xlsx"
                onChange={(e) =>
                  setSelectedFiles(Array.from(e.target.files ?? []))
                }
                className="hidden"
                disabled={uploading}
              />
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => inputRef.current?.click()}
                  disabled={uploading}
                  className="inline-flex items-center gap-1.5 rounded-md border-0 bg-blue-50 px-3 py-2 text-sm font-medium text-[#635bff] hover:bg-blue-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Файл танланг
                </button>
                <span className="text-sm text-gray-500 truncate">
                  {selectedFiles.length > 0
                    ? selectedFiles.map((f) => f.name).join(", ")
                    : "Файл танланмаган"}
                </span>
              </div>
            </div>
            {selectedFiles.length > 0 && (
              <p className="text-xs text-gray-500">
                {selectedFiles.length} та файл танланди
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setUploadModalOpen(false)}
                disabled={uploading}
              >
                Бекор қилиш
              </Button>
              <Button
                type="button"
                className="bg-[#635bff] hover:bg-[#5548e6] text-white disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:bg-[#635bff]"
                onClick={handleUpload}
                disabled={uploading || selectedFiles.length === 0 || !amount || !date}
              >
                {uploading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" />
                    Юкланмоқда...
                  </>
                ) : (
                  "Қўшиш"
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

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
  accept,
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
  accept?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const inputId = `building-doc-upload-${sectionKey}`;
  const [uploading, setUploading] = useState(false);
  const [justUploaded, setJustUploaded] = useState<DocumentItem[]>([]);
  const [preview, setPreview] = useState<{ url: string; name: string } | null>(
    null,
  );

  const [deleteOpen, setDeleteOpen] = useState(false);
  const [fileToDelete, setFileToDelete] = useState<DocumentItem | null>(null);
  const toast = useAppToast();

  const displayItems = [...items, ...justUploaded];

  useEffect(() => {
    setJustUploaded([]);
  }, [items]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files;
    if (!selected?.length || !buildingId) return;
    const fileList = Array.from(selected);

    const MAX_SIZE = 1 * 1024 * 1024; // 1 MB
    const oversized = fileList.filter((f) => f.size > MAX_SIZE);
    if (oversized.length > 0) {
      toast.error(
        "Хатолик",
        `Файл ҳажми 1 МБ дан ошмаслиги керак: ${oversized.map((f) => f.name).join(", ")}`,
      );
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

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

  const handleDeleteClick = (item: DocumentItem) => {
    setFileToDelete(item);
    setDeleteOpen(true);
  };

  const confirmDelete = async () => {
    if (!fileToDelete?.filePath) return;
    try {
      await deleteFile(fileToDelete.filePath);
      toast.success("Муваффақиятли", "Файл ўчирилди");
      setDeleteOpen(false);
      setFileToDelete(null);
      setJustUploaded((prev) =>
        prev.filter((f) => f.filePath !== fileToDelete.filePath),
      );
      onUploadSuccess?.();
    } catch (error: unknown) {
      const message =
        typeof error === "object" &&
        error !== null &&
        "response" in error &&
        typeof (error as { response?: { data?: { message?: string } } })
          .response?.data?.message === "string"
          ? (error as { response?: { data?: { message?: string } } }).response!
              .data!.message!
          : "Файлни ўчиришда хатолик";
      toast.error("Хатолик", message);
    }
  };

  return (
    <>
      <div className="rounded-xl border border-gray-200 bg-white overflow-hidden">
        <div className="flex items-center justify-start gap-2 px-3 py-2 border-b border-gray-100 bg-gray-50/80 flex-wrap">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-gray-200 flex items-center justify-center text-gray-500">
              <Icon className="w-4 h-4" />
            </div>
            <h3 className="font-medium text-gray-800 text-sm">{title}</h3>
            {displayItems.length > 0 && (
              <span className="text-xs text-gray-500">
                ({displayItems.length})
              </span>
            )}
          </div>
          {buildingId != null && (
            <div className="flex items-center gap-2 ">
              <input
                id={inputId}
                ref={inputRef}
                type="file"
                multiple
                className="hidden"
                accept={accept || (isImageSection ? "image/*" : undefined)}
                onChange={handleUpload}
              />
              <label
                htmlFor={uploading ? undefined : inputId}
                className={
                  uploading
                    ? "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-gray-200 bg-gray-50 text-gray-400 cursor-not-allowed text-xs font-medium"
                    : "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-[#635bff] hover:bg-[#5548e6] text-white cursor-pointer text-xs font-medium shadow-sm transition-all"
                }
              >
                {uploading ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Upload className="w-3.5 h-3.5" />
                )}
                Юклаш (1 mb)
              </label>
            </div>
          )}
        </div>
        <div className="p-3 flex flex-col gap-3">
          {displayItems.length > 0 ? (
            <>
              {displayItems.filter((f) => !isImage(f)).length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-2">
                  {displayItems
                    .filter((f) => !isImage(f))
                    .map((f, i) => (
                      <div
                        key={f.url || String(i)}
                        className="flex items-center justify-between p-2 pl-3 rounded-lg border border-gray-100 bg-gray-50/50 hover:bg-gray-50 hover:border-gray-200 transition-all group h-12"
                      >
                        <div className="flex items-center gap-3 overflow-hidden">
                          <div className="text-[#635bff] flex-shrink-0">
                            <FileDown className="w-4 h-4" />
                          </div>
                          <div className="flex flex-col min-w-0">
                            <span className="text-sm font-medium text-gray-700 truncate">
                              {f.name}
                            </span>
                            {f.size != null && (
                              <span className="text-[10px] text-gray-400 uppercase tracking-wider">
                                {formatFileSize(f.size)}
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity pr-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-gray-400 hover:text-[#635bff] hover:bg-[#635bff]/10"
                            onClick={() => openPreview(f)}
                            title="Ko'rish"
                          >
                            <Eye className="w-4 h-4" />
                          </Button>
                          <a
                            href={getDownloadUrl(f.url)}
                            download={f.name || undefined}
                            onClick={(e) => e.stopPropagation()}
                            className="p-2 text-gray-400 hover:text-[#635bff] hover:bg-[#635bff]/10 rounded-md transition-colors"
                            title="Yuklab olish"
                          >
                            <FileDown className="w-4 h-4" />
                          </a>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="h-8 w-8 p-0 text-red-400 hover:text-red-600 hover:bg-red-50"
                            onClick={() => handleDeleteClick(f)}
                            title="Ўчириш"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    ))}
                </div>
              )}

              {displayItems.filter(isImage).length > 0 && (
                <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 xl:grid-cols-10 gap-2">
                  {displayItems.filter(isImage).map((f, i) => (
                    <div
                      key={f.url || String(i)}
                      className="group relative aspect-square bg-gray-100 rounded-lg overflow-hidden border border-gray-200 hover:border-[#635bff] transition-all shadow-sm"
                    >
                      <img
                        src={getViewUrl(f.url)}
                        alt={f.name}
                        className="w-full h-full object-cover transition-transform group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                        <button
                          type="button"
                          onClick={() => openPreview(f)}
                          className="p-1.5 bg-white rounded-full text-gray-700 hover:text-[#635bff] shadow-lg transform translate-y-2 group-hover:translate-y-0 transition-all"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteClick(f)}
                          className="p-1.5 bg-white rounded-full text-red-600 hover:text-red-700 hover:bg-red-50 shadow-lg transform translate-y-2 group-hover:translate-y-0 transition-all"
                          title="Ўчириш"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          ) : (
            <div className="py-8 border border-dashed border-gray-200 rounded-lg flex flex-col items-center justify-center text-gray-400 bg-gray-50/30">
              <Icon className="w-8 h-8 mb-1.5 opacity-20" />
              <span className="text-xs font-medium">{emptyLabel}</span>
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

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        onConfirm={confirmDelete}
        title={`"${fileToDelete?.name}" ни ўчириш`}
        description="Бу амални ортга қайтариб бўлмайди. Бу ҳужжатni ўчиришни тасдиқлайсизми?"
        confirmText="Тасдиқлаш"
        cancelText="Бекор қилиш"
        variant="destructive"
      />
    </>
  );
}

export function BuildingDocumentsTab({
  buildingId,
  contractFiles = [],
  files = [],
  f3Files = [],
  images = [],
  onUploadSuccess,
}: BuildingDocumentsTabProps) {
  return (
    <div className="space-y-6">
      <F3FormaPanel
        buildingId={buildingId}
        items={f3Files}
        onUploadSuccess={onUploadSuccess}
      />

      <DocumentSectionBlock
        title="Шартнома"
        icon={FileText}
        items={contractFiles}
        emptyLabel="Шартнома файлини юкланг"
        category="CONTRACT"
        sectionKey="contract"
        buildingId={buildingId}
        onUploadSuccess={onUploadSuccess}
        accept="image/*, .pdf, .doc, .docx, .xls, .xlsx"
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
        accept=".pdf, .doc, .docx, .xls, .xlsx"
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
