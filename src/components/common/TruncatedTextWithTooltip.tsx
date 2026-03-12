import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export interface TruncatedTextWithTooltipProps {
  /** To'liq matn (hover da ko'rsatiladi) */
  text: string;
  /** Ko'rsatiladigan belgilar soni (default: 25) */
  maxLength?: number;
  /** Trigger element uchun qo'shimcha class */
  className?: string;
  /** Tooltip joylashuvi */
  side?: "top" | "right" | "bottom" | "left";
  /** Tooltip content uchun qo'shimcha class */
  contentClassName?: string;
  /** Trigger dan tooltip gacha masofa (px, default: 2) */
  sideOffset?: number;
  /** Chapga (-) yoki o'ngga (+) siljish (px). margin orqali, Radix transform ga ta'sir qilmaydi (default: 0) */
  translateX?: number;
}

/**
 * Jadval va boshqa UI da uzun matnni qisqartirib ko'rsatadi;
 * hover qilganda to'liq matn tooltip da chiqadi.
 */
export function TruncatedTextWithTooltip({
  text,
  maxLength = 25,
  className = "",
  side = "top",
  contentClassName = "max-w-xs break-words bg-gray-900 text-white px-2 py-1 rounded-md shadow-lg",
  sideOffset = 0,
  translateX = 0,
}: TruncatedTextWithTooltipProps) {
  const truncated =
    text.length > maxLength ? `${text.slice(0, maxLength)}…` : text;
  const showTooltip = text.length > maxLength;

  if (!showTooltip) {
    return <span className={className}>{truncated}</span>;
  }

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>
          <span className={`cursor-default ${className}`}>{truncated}</span>
        </TooltipTrigger>
        <TooltipContent
          side={side}
          sideOffset={sideOffset}
          className={contentClassName}
          style={translateX !== 0 ? { marginLeft: translateX } : undefined}
        >
          {text}
        </TooltipContent>
      </Tooltip>
    </TooltipProvider>
  );
}
