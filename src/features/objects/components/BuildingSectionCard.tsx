import { useState, useEffect, useRef } from "react";
import { Edit, Eye, ImagePlus, Loader2, Trash2 } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
import { uploadFiles, deleteFile } from "../api/buildingApi";
import type { BuildingSection } from "@/types/buildSection";
import { useAppToast } from "@/components/common/toast";
import { ConfirmDialog } from "@/components/common/confirm-dialog/components/confirm-dialog";

const API_BASE =
  import.meta.env.VITE_API_URL || "http://84.247.139.7:8081/api/v1";

function getViewUrl(url: string | null | undefined): string {
  if (!url) return "";
  if (url.startsWith("http")) return url;
  const base = API_BASE.endsWith("/") ? API_BASE.slice(0, -1) : API_BASE;
  return url.startsWith("/") ? `${base}${url}` : `${base}/${url}`;
}

interface BuildingSectionCardProps {
  section: BuildingSection;
  isAccountant?: boolean;
  onEdit: (s: BuildingSection) => void;
  onClick: () => void;
  onUploadSuccess?: () => void;
  onPreviewImage?: (url: string, name: string) => void;
}

export const BuildingSectionCard = ({
  section,
  isAccountant,
  onEdit,
  onClick,
  onUploadSuccess,
  onPreviewImage,
}: BuildingSectionCardProps) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [api, setApi] = useState<CarouselApi>();
  const [isUploading, setIsUploading] = useState(false);
  const [deletingImg, setDeletingImg] = useState<any>(null);
  const [confirmImg, setConfirmImg] = useState<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const toast = useAppToast();

  const handleFileClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    fileInputRef.current?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 1024 * 1024) {
      toast.error("Хатолик", "Расм ҳажми 1 MB дан ошмаслиги керак");
      if (fileInputRef.current) fileInputRef.current.value = "";
      return;
    }

    setIsUploading(true);
    try {
      await uploadFiles("BUILDING_SECTION", section.id, [file]);
      onUploadSuccess?.();
    } catch (error) {
      console.error("Error uploading image:", error);
      toast.error("Хатолик", "Расм юклашда хатолик");
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmImg) return;
    const path = confirmImg.filePath || confirmImg.url;
    if (!path) return;
    setDeletingImg(confirmImg);
    setConfirmImg(null);
    try {
      await deleteFile(path);
      toast.success("Муваффақиятли", "Расм ўчирилди");
      onUploadSuccess?.();
    } catch (error) {
      console.error("Error deleting image:", error);
      toast.error("Хатолик", "Расмни ўчиришда хатолик");
    } finally {
      setDeletingImg(null);
    }
  };

  useEffect(() => {
    if (!api) return;
    setActiveSlide(api.selectedScrollSnap());
    api.on("select", () => setActiveSlide(api.selectedScrollSnap()));
  }, [api]);

  const images =
    section.images?.length > 0
      ? section.images
      : section.imageUrl
        ? [{ url: section.imageUrl }]
        : [];

  const totalSlides = images.length + 1;

  return (
    <>
      {/* Confirm delete dialog */}
      <ConfirmDialog
        open={!!confirmImg}
        onOpenChange={(open) => {
          if (!open) setConfirmImg(null);
        }}
        onConfirm={handleConfirmDelete}
        title="Расмни ўчириш"
        description="Бу расм ўчирилади. Амал қайтарилмайди."
        confirmText="Ўчириш"
        variant="destructive"
      />

      <div
        onClick={onClick}
        className="bg-white rounded-2xl overflow-hidden cursor-pointer group shadow-sm hover:shadow-md transition-all border border-gray-100 flex flex-col h-full relative"
      >
        {/* Hidden file input */}
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          accept="image/*"
          onChange={handleFileChange}
          onClick={(e) => e.stopPropagation()}
        />

        {/* Image area */}
        <div className="relative bg-gray-100 w-full flex-shrink-0 overflow-hidden">
          {images.length > 0 ? (
            <Carousel setApi={setApi} className="w-full">
              <CarouselContent className="m-0">
                {/* Image slides */}
                {images.map((img: any, idx: number) => (
                  <CarouselItem key={idx} className="p-0">
                    <div className="relative w-full aspect-[4/3] group/img">
                      <img
                        src={getViewUrl(img.url)}
                        alt={section.name}
                        className="absolute inset-0 w-full h-full object-cover"
                      />
                      {/* Hover overlay */}
                      <div className="absolute inset-0 bg-black/40 opacity-0 group-hover/img:opacity-100 transition-opacity flex items-center justify-center gap-3">
                        {/* Preview */}
                        {onPreviewImage && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onPreviewImage(getViewUrl(img.url), section.name);
                            }}
                            className="p-2 bg-white/90 rounded-full text-gray-800 hover:bg-white transition-colors"
                            title="Кўриш"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                        )}
                        {/* Delete */}
                        {!isAccountant && (
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmImg(img);
                            }}
                            disabled={deletingImg === img}
                            className="p-2 bg-white/90 rounded-full text-red-600 hover:bg-white transition-colors disabled:opacity-60"
                            title="Ўчириш"
                          >
                            {deletingImg === img ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <Trash2 className="w-4 h-4" />
                            )}
                          </button>
                        )}
                      </div>
                    </div>
                  </CarouselItem>
                ))}

                {/* Add image — last slide */}
                {!isAccountant && (
                  <CarouselItem className="p-0">
                    <div
                      className="relative w-full aspect-[4/3] flex flex-col items-center justify-center text-gray-400 bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer"
                      onClick={handleFileClick}
                    >
                      {isUploading ? (
                        <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
                      ) : (
                        <>
                          <ImagePlus className="w-10 h-10 opacity-20 mb-2" />
                          <span className="text-sm font-medium">
                            Расм қўшиш
                          </span>
                        </>
                      )}
                    </div>
                  </CarouselItem>
                )}
              </CarouselContent>
            </Carousel>
          ) : (
            /* No images — show add placeholder */
            <div
              className="relative w-full aspect-[4/3] flex flex-col items-center justify-center text-gray-400 bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer"
              onClick={handleFileClick}
            >
              {isUploading ? (
                <Loader2 className="w-10 h-10 animate-spin text-blue-500" />
              ) : (
                <>
                  <ImagePlus className="w-10 h-10 opacity-20 mb-2" />
                  <span className="text-sm font-medium">Расм қўшиш</span>
                </>
              )}
            </div>
          )}

          {/* Slide dots */}
          {totalSlides > 2 && (
            <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10 pointer-events-none">
              {images.map((_, idx) => (
                <div
                  key={idx}
                  className={cn(
                    "h-1.5 rounded-full transition-all",
                    activeSlide === idx ? "w-4 bg-white" : "w-1.5 bg-white/50",
                  )}
                />
              ))}
            </div>
          )}
        </div>

        {/* Card content */}
        <div className="p-4 flex flex-col flex-1">
          <div className="flex items-center justify-between">
            <h3
              className="font-semibold text-lg text-gray-900 line-clamp-1"
              title={section.name}
            >
              {section.name}
            </h3>
            {!isAccountant && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit(section);
                }}
                className="p-2 bg-white/80 text-gray-700"
                title="Таҳрирлаш"
              >
                <Edit className="w-4 h-4" />
              </button>
            )}
          </div>
          <div className="mt-auto">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Умумий сумма:</span>
              <span className="font-medium text-gray-900">
                {section.totalAmount?.toLocaleString("en-US", {
                  minimumFractionDigits: 0,
                  maximumFractionDigits: 0,
                }) || "0"}
              </span>
            </div>
            {section.contractNumber && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Шартнома рақами:</span>
                <span className="font-medium text-gray-900">
                  {section.contractNumber}
                </span>
              </div>
            )}
            {section.floorCount !== null && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-gray-500">Қаватлар сони:</span>
                <span className="font-medium text-gray-900">
                  {section.floorCount}
                </span>
              </div>
            )}
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Бошланиш:</span>
              <span className="font-medium text-gray-900">
                {section.startDate
                  ? new Date(section.startDate).toLocaleDateString("ru-RU")
                  : "-"}
              </span>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-500">Тугаш санаси:</span>
              <span className="font-medium text-gray-900">
                {section.endDate
                  ? new Date(section.endDate).toLocaleDateString("ru-RU")
                  : "-"}
              </span>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};
