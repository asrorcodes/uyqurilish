import { useMemo } from "react";

interface WorkStatusBadgeProps {
  status: string;
}

const STATUS_OPTIONS = [
  { value: "CREATED", label: "Яратилди" },
  { value: "IN_PROGRESS", label: "Жараёнда" },
  { value: "CHECKING", label: "Текширилмоқда" },
  { value: "COMPLETED", label: "Якунланди" },
  { value: "APPROVED", label: "Тасдиқланди" },
  { value: "REJECTED", label: "Рад этилди" },
];

const getStatusColor = (status: string) => {
  switch (status) {
    case "CREATED":
      return "bg-white text-black";
    case "IN_PROGRESS":
      return "bg-[#9E9E9E] text-black";
    case "CHECKING":
      return "bg-[#FF9800] text-white";
    case "COMPLETED":
      return "bg-[#2196F3] text-white";
    case "APPROVED":
      return "bg-[#4CAF50] text-white";
    case "REJECTED":
      return "bg-[#F44336] text-white";
    default:
      return "bg-gray-100 text-gray-800";
  }
};

export const WorkStatusBadge = ({ status }: WorkStatusBadgeProps) => {
  const statusLabel = useMemo(() => {
    const statusItem = STATUS_OPTIONS.find((s) => s.value === status);
    return statusItem ? statusItem.label : status;
  }, [status]);

  return (
    <div className="px-2 py-1">
      <span
        className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(
          status
        )}`}
      >
        {statusLabel}
      </span>
    </div>
  );
};

export const getStatusLabel = (status: string) => {
  const statusItem = STATUS_OPTIONS.find((s) => s.value === status);
  return statusItem ? statusItem.label : status;
};

export const getStatusColorClass = getStatusColor;
export const STATUS_OPTIONS_LIST = STATUS_OPTIONS;

