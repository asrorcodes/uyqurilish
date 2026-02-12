import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";

/**
 * Global: internet uzilganda xabar ko'rsatadi.
 * App.tsx da ishlatiladi — barcha sahifalarda ishlaydi.
 */
export function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== "undefined" ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-[9999] flex items-center justify-center gap-2 bg-red-500 text-white px-4 py-3 text-sm font-medium shadow-md"
      role="alert"
      aria-live="assertive"
    >
      <WifiOff className="h-5 w-5 shrink-0" />
      <span>
        Internet aloqasi yo&apos;q. Iltimos, internetni tekshirib qayta urinib
        ko&apos;ring.
      </span>
    </div>
  );
}
