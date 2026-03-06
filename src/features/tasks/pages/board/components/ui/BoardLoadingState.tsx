/**
 * Доска маълумотлари юкланмоқда бўлганда кўрсатиладиган loader.
 */
import { Loader2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export interface BoardLoadingStateProps {
  /** Ихтиёрий: асосий матн (default: "Маълумот юкланмоқда...") */
  title?: string;
  /** Ихтиёрий: иккинчи қатор матн */
  subtitle?: string;
}

const defaultTitle = "Маълумот юкланмоқда...";
const defaultSubtitle = "Илтимос, бир оз кутинг. Доска маълумотлари тайёрланмоқда.";

export function BoardLoadingState({
  title = defaultTitle,
  subtitle = defaultSubtitle,
}: BoardLoadingStateProps) {
  return (
    <div className="h-full flex items-center justify-center">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 px-8 py-6 flex flex-col items-center gap-4 max-w-md w-full">
        <div className="flex items-center justify-center w-12 h-12 rounded-full bg-blue-50">
          <Loader2 className="h-6 w-6 animate-spin text-[#635bff]" />
        </div>
        <div className="space-y-1 text-center">
          <div className="text-sm font-medium text-gray-900">{title}</div>
          <div className="text-xs text-gray-500">{subtitle}</div>
        </div>
        <div className="w-full pt-2 space-y-2">
          <Skeleton className="h-2 w-full" />
          <Skeleton className="h-2 w-5/6" />
          <Skeleton className="h-2 w-4/6" />
        </div>
      </div>
    </div>
  );
}
