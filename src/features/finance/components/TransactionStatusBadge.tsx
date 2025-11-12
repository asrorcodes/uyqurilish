interface TransactionStatusBadgeProps {
  status: "ACCEPTED" | "PENDING" | "REJECTED";
}

const statusConfig = {
  ACCEPTED: {
    bg: "bg-green-100",
    text: "text-green-700",
    label: "Tasdiqlandi",
  },
  PENDING: {
    bg: "bg-yellow-100",
    text: "text-yellow-700",
    label: "Kutilmoqda",
  },
  REJECTED: {
    bg: "bg-red-100",
    text: "text-red-700",
    label: "Rad etildi",
  },
};

export const TransactionStatusBadge = ({ status }: TransactionStatusBadgeProps) => {
  const config = statusConfig[status] || statusConfig.PENDING;

  return (
    <span
      className={`px-3 py-1 rounded-md text-xs font-medium ${config.bg} ${config.text}`}
    >
      {config.label}
    </span>
  );
};

export const getStatusConfig = (status: string) => {
  return statusConfig[status as keyof typeof statusConfig] || statusConfig.PENDING;
};

