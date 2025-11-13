export const STATUS_OPTIONS = [
  { label: "Boshlanmagan", value: "NOT_STARTED" },
  { label: "Jarayonda", value: "PROGRESS" },
  { label: "Tugallangan", value: "COMPLETED" },
];

export type StatusDisplayConfig = {
  label: string;
  background: string;
  color: string;
  border?: string;
};

export const STATUS_DISPLAY_MAP: Record<string, StatusDisplayConfig> = {
  CREATED: {
    label: "Яратилди",
    background: "#FFFFFF",
    color: "#1F2937",
    border: "1px solid #E5E7EB",
  },
  CHECKING: {
    label: "Кутилмоқда",
    background: "#4CAF50",
    color: "#FFFFFF",
  },
  COMPLETED: {
    label: "Якунланди",
    background: "#2196F3",
    color: "#FFFFFF",
  },
  REJECTED: {
    label: "Рад этилди",
    background: "#F44336",
    color: "#FFFFFF",
  },
  IN_PROGRESS: {
    label: "Жараёнда",
    background: "#9E9E9E",
    color: "#FFFFFF",
  },
};

export const getStatusDisplayConfig = (
  status: string | null | undefined,
): StatusDisplayConfig => {
  if (!status) {
    return {
      label: "—",
      background: "#F3F4F6",
      color: "#374151",
    };
  }

  const normalizedStatus = status
    .toString()
    .trim()
    .toUpperCase()
    .replace(/[-\s]+/g, "_");

  return (
    STATUS_DISPLAY_MAP[normalizedStatus] || {
      label: status,
      background: "#F3F4F6",
      color: "#374151",
    }
  );
};

export const RESOURCE_TYPE_OPTIONS = [
  { label: "Иш", value: "WORK" },
  { label: "Материал", value: "MATERIAL" },
  { label: "Асбоб", value: "INSTRUMENT" },
  { label: "Техника", value: "TECHNIQUE" },
  { label: "Бошқа", value: "OTHER" },
];

