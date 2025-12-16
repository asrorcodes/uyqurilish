// Column configuration
export const COLUMN_CONFIG = [
  { status: 'CREATED' as const, title: 'Яратилди', color: '' },
  { status: 'IN_PROGRESS' as const, title: 'Жараёнда', color: 'bg-[#F3F7FB]' },
  { status: 'FINISHED' as const, title: 'Якунланди', color: 'bg-[#F4FBF5]' },
] as const;

