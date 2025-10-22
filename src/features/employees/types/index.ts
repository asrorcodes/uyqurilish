export type Column = {
  id: string;
  label: string;
  accessor: keyof RowData;
  width: number; // %
};

export type RowData = {
  id: number;
  name: string;
  company: string;
  role: string;
  country: string;
  isFavorite: boolean;
};

export type EmployeeState = {
  employees: RowData[];
  modifiedRows: number[];
  savingRows: number[];
  selectedRows: number[];
  selectAll: boolean;
  favoriteCount: number;
};