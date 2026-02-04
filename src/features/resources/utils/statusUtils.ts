export const RESOURCE_STATUS_OPTIONS = [
  { label: 'Requests', value: 'PENDING' },
  { label: 'Assigned', value: 'ASSIGNED' },
  { label: 'Done', value: 'DONE' },
];

export type ResourceStatusDisplayConfig = {
  label: string;
  background: string;
  color: string;
  border?: string;
  dotColor?: string;
};

export const RESOURCE_STATUS_DISPLAY_MAP: Record<
  string,
  ResourceStatusDisplayConfig
> = {
  PENDING: {
    label: 'Pending',
    background: '#FFF7ED',
    color: '#C2410C',
    border: '1px solid #FED7AA',
    dotColor: '#F97316',
  },
  ASSIGNED: {
    label: 'Assigned',
    background: '#F9FAFB',
    color: '#374151',
    border: '1px solid #E5E7EB',
  },
  DONE: {
    label: 'Done',
    background: '#F0FDF4',
    color: '#166534',
    border: '1px solid #BBF7D0',
    dotColor: '#22C55E',
  },
};

export const getResourceStatusDisplayConfig = (
  status: string | null | undefined
): ResourceStatusDisplayConfig => {
  if (!status) {
    return {
      label: '—',
      background: '#F3F4F6',
      color: '#374151',
    };
  }

  const normalizedStatus = status
    .toString()
    .trim()
    .toUpperCase()
    .replace(/[-\s]+/g, '_');

  return (
    RESOURCE_STATUS_DISPLAY_MAP[normalizedStatus] || {
      label: status,
      background: '#F3F4F6',
      color: '#374151',
    }
  );
};

export const RESOURCE_COLUMN_CONFIG = [
  {
    status: 'PENDING' as const,
    title: 'Requests',
    color: 'bg-[#FFF7ED]',
  },
  {
    status: 'ASSIGNED' as const,
    title: 'Assigned',
    color: 'bg-[#F9FAFB]',
  },
  {
    status: 'DONE' as const,
    title: 'Done',
    color: 'bg-[#F0FDF4]',
  },
] as const;

