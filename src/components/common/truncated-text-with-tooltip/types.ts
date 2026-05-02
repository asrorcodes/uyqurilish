export interface TruncatedTextWithTooltipProps {
  text: string;
  className?: string;
  side?: "top" | "right" | "bottom" | "left";
  contentClassName?: string;
  sideOffset?: number;
  translateX?: number;
  /** Matnni shu uzunlikda kesadi (slice) */
  maxLength?: number;
}
