import { useState, useEffect, useRef } from "react";
import { Edit, ImagePlus, Loader2 } from "lucide-react";
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  type CarouselApi,
} from "@/components/ui/carousel";
import { cn } from "@/lib/utils";
import { uploadFiles } from "../api/buildingApi";
import type { BuildingSection } from "@/types/buildSection";
import { useAppToast } from "@/components/common/toast";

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
}

export const BuildingSectionCard = ({
  section,
  isAccountant,
  onEdit,
  onClick,
  onUploadSuccess,
}: BuildingSectionCardProps) => {
  const [activeSlide, setActiveSlide] = useState(0);
  const [api, setApi] = useState<CarouselApi>();
  const [isUploading, setIsUploading] = useState(false);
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
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
      return;
    }

    setIsUploading(true);
    try {
      await uploadFiles("BUILDING_SECTION", section.id, [file]);
      onUploadSuccess?.();
    } catch (error) {
      console.error("Error uploading image:", error);
    } finally {
      setIsUploading(false);
    }
  };

  useEffect(() => {
    if (!api) return;

    // Set initial slide
    setActiveSlide(api.selectedScrollSnap());

    api.on("select", () => {
      setActiveSlide(api.selectedScrollSnap());
    });
  }, [api]);

  // Fallback to imageUrl if images array is empty
  const images =
    section.images?.length > 0
      ? section.images
      : section.imageUrl
        ? [{ url: section.imageUrl }]
        : [];

  return (
    <div
      onClick={onClick}
      className="bg-white rounded-2xl overflow-hidden cursor-pointer group shadow-sm hover:shadow-md transition-all border border-gray-100 flex flex-col h-full relative"
    >
      <div className="relative aspect-[4/3] bg-gray-100 w-full flex-shrink-0 group-hover:opacity-95 transition-opacity overflow-hidden">
        {images.length > 0 ? (
          <Carousel
            setApi={setApi}
            className="w-full h-full flex flex-col items-center justify-center"
          >
            <CarouselContent className="h-full m-0">
              {images.map((img: any, idx: number) => (
                <CarouselItem key={idx} className="p-0">
                  <div className="w-full h-full relative aspect-[4/3]">
                    <img
                      src={getViewUrl(img.url)}
                      alt={section.name}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
          </Carousel>
        ) : (
          <div
            className="w-full h-full flex flex-col items-center justify-center text-gray-400 bg-gray-50 hover:bg-gray-100 transition-colors"
            onClick={handleFileClick}
          >
            <input
              type="file"
              ref={fileInputRef}
              className="hidden"
              accept="image/*"
              onChange={handleFileChange}
            />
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

        {images.length > 1 && (
          <div className="absolute bottom-3 left-0 right-0 flex justify-center gap-1.5 z-10">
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
              className=" p-2 bg-white/80  text-gray-700  r"
              title="Таҳрирlash"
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
  );
};
