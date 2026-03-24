/**
 * Lazy modal chunk yuklanayotganda qisqa ko‘rinadigan spinner (Suspense fallback).
 */
import { Loader2 } from "lucide-react";

export function BoardModalChunkFallback() {
  return (
    <div
      className="fixed bottom-6 right-6 z-[100] flex items-center justify-center rounded-full bg-white/95 p-3 shadow-lg border border-gray-200 pointer-events-none"
      aria-hidden
    >
      <Loader2 className="h-6 w-6 animate-spin text-[#635bff]" />
    </div>
  );
}
