export type DataTableColumn<T> = {
  id: string;
  label: string;
  accessor: keyof T;
  width?: number; // %
  editable?: boolean | ((row: T) => boolean); // Tahrirlash mumkinmi
  render?: (value: any, row: T) => React.ReactNode; // Custom render
  maxLength?: number; // Maximum length for text inputs
  show?: (row: T) => boolean; // Qachon ko'rinsin
  visible?: boolean;
  sortable?: boolean; // Sort qilish mumkinmi
  resizable?: boolean; // Ustun kengligini o'zgartirish mumkinmi
  footer?: (data: T[]) => React.ReactNode; // Footer render
};

export type DataTableAction<T> = {
  label: string;
  icon?: React.ReactNode;
  onClick: (row: T) => void;
  variant?: "default" | "destructive" | "outline" | "ghost";
  show?: (row: T) => boolean; // Qachon ko'rinsin
};

export type DataTableConfig<T> = {
  columns: DataTableColumn<T>[];
  actions?: DataTableAction<T>[];
  enableSelection?: boolean; // Checkbox ko'rinsinmi
  enableFavorite?: boolean; // Star ko'rinsinmi
  enablePagination?: boolean;
  itemsPerPage?: number;
  emptyMessage?: string;
  onRowClick?: (row: T) => void; // Qatorni bosish
  onSortChange?: (
    sorts: Array<{ field: string; direction: "asc" | "desc" }>,
  ) => void; // Sort o'zgarganda
  enableVirtualization?: boolean; // Virtualization yoqilgan bo'lsa (100+ qator uchun)
  virtualRowHeight?: number; // Virtualization uchun qator balandligi (default: 50)
};
