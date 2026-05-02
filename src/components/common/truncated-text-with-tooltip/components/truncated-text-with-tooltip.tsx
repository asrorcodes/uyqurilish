import { useRef, useEffect, useState } from "react";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import type { TruncatedTextWithTooltipProps } from "../types";

export function TruncatedTextWithTooltip({
  text,
  className = "",
  side = "top",
  contentClassName = "max-w-xs break-words bg-gray-900 text-white px-2 py-1 rounded-md shadow-lg",
  sideOffset = 0,
  translateX = 0,
  maxLength,
}: TruncatedTextWithTooltipProps) {
  const [isTruncated, setIsTruncated] = useState(false);
  const textRef = useRef<HTMLSpanElement>(null);

  const isSliced = maxLength != null && text.length > maxLength;
  const displayText = isSliced ? text.slice(0, maxLength) + "…" : text;

  useEffect(() => {
    const checkTruncation = () => {
      if (textRef.current) {
        setIsTruncated(
          textRef.current.scrollWidth > textRef.current.clientWidth,
        );
      }
    };

    checkTruncation();
    // O'lcham o'zgarganda qayta tekshirish
    window.addEventListener("resize", checkTruncation);
    return () => window.removeEventListener("resize", checkTruncation);
  }, [text]);

  const triggerStyles = `
    inline-block 
    max-w-full 
    overflow-hidden 
    text-overflow-ellipsis 
    whitespace-nowrap 
    align-bottom
  `;

  const content = (
    <span
      ref={textRef}
      className={`${triggerStyles} ${className}`}
      style={{ verticalAlign: "middle" }}
    >
      {displayText}
    </span>
  );

  if (!isTruncated && !isSliced) {
    return content;
  }

  return (
    <TooltipProvider delayDuration={300}>
      <Tooltip>
        <TooltipTrigger asChild>{content}</TooltipTrigger>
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
