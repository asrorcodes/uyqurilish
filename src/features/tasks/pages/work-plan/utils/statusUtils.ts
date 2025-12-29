export const STATUS_OPTIONS = [
  { label: 'Яратилган', value: 'CREATED' },
  { label: 'Архивланган', value: 'ARCHIVED' },
  { label: 'Жараёнда', value: 'IN_PROGRESS' },
  { label: 'Тугалланган', value: 'COMPLETED' },
];

export type StatusDisplayConfig = {
  label: string;
  background: string;
  color: string;
  border?: string;
};

export const STATUS_DISPLAY_MAP: Record<string, StatusDisplayConfig> = {
  CREATED: {
    label: 'Яратилди',
    background: '#FFFFFF',
    color: '#000000',
    border: '1px solid #E5E7EB',
  },
  ARCHIVED: {
    label: 'Архивланган',
    background: '#FF9800',
    color: '#FFFFFF',
  },
  COMPLETED: {
    label: 'Якунланди',
    background: '#2196F3',
    color: '#FFFFFF',
  },
  REJECTED: {
    label: 'Рад этилди',
    background: '#F44336',
    color: '#FFFFFF',
  },
  IN_PROGRESS: {
    label: 'Жараёнда',
    background: '#9E9E9E',
    color: '#000000',
  },
};

export const getStatusDisplayConfig = (
  status: string | null | undefined
): StatusDisplayConfig => {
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
    STATUS_DISPLAY_MAP[normalizedStatus] || {
      label: status,
      background: '#F3F4F6',
      color: '#374151',
    }
  );
};

export const RESOURCE_TYPE_OPTIONS = [
  { label: 'Материал', value: 'MATERIAL' },
  { label: 'Инструмент', value: 'INSTRUMENT' },
  { label: 'Техника', value: 'TECHNIQUE' },
  { label: 'Бошқа', value: 'OTHER' },
  { label: 'Маош', value: 'SALARY' },
];
