import { useToast } from "@/hooks/use-toast";
import { isAuthRedirecting } from "@/shared/lib/axios";

export type ToastType = "success" | "error" | "info" | "warning";

export function useAppToast() {
  const { toast } = useToast();

  const showToast = (
    type: ToastType,
    title: string,
    description?: string,
    duration: number = 3000,
  ) => {
    // Auth redirect bo'lganda xatolik toast'larini ko'rsatmaslik
    if (type === "error" && isAuthRedirecting()) return;

    const icons = {
      success: "✅",
      error: "❌",
      info: "ℹ️",
      warning: "⚠️",
    };

    toast({
      title: `${icons[type]} ${title}`,
      description,
      duration: type === "error" ? Infinity : duration,
      variant: type === "error" ? "destructive" : "default",
    });
  };

  return {
    success: (title: string, description?: string) =>
      showToast("success", title, description),
    error: (title: string, description?: string) =>
      showToast("error", title, description),
    info: (title: string, description?: string) =>
      showToast("info", title, description),
    warning: (title: string, description?: string) =>
      showToast("warning", title, description),
  };
}
