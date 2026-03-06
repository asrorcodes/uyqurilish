/**
 * EditWorkOrderModal uchun formatlash va yordamchi funksiyalar.
 */

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || isNaN(value)) return "0";
  const num = Number(value);
  const rounded = Math.round(num * 1000) / 1000;
  return rounded.toLocaleString("en-US", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 3,
  });
}

export function formatNumberWithDecimals(value: number): string {
  const num = Number(value || 0);
  const parts = num.toString().split(".");
  const integerPart = parts[0];
  const decimalPart = parts[1] || "";
  const formattedInteger = parseInt(integerPart, 10).toLocaleString("uz-UZ");
  return decimalPart
    ? `${formattedInteger}.${decimalPart}`
    : formattedInteger;
}

export function formatDate(dateString: string): string {
  if (!dateString) return "";
  const date = new Date(dateString);
  return date.toISOString().split("T")[0];
}

export function formatDateDisplay(dateString: string): string {
  if (!dateString) return "—";
  const date = new Date(dateString);
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i];
}

export function getDisplayName(name: string, max = 28): string {
  if (!name) return "-";
  return name.length > max ? name.slice(0, max) + "…" : name;
}
