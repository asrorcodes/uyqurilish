import { create } from 'zustand';
import type {
  ResourceRequisitionWithUI,
  ResourceRequisitionItem,
  ColumnStatus,
} from '../types';
import type { CounterPartyItem } from '@/features/contractors/api/contractorsApi';

interface DragState {
  item: ResourceRequisitionItem;
  requisitionId: number;
  fromStatus: ColumnStatus;
}

interface MoveModalState {
  requisitionId: number;
  item: ResourceRequisitionItem;
}

interface ResourceBoardState {
  // Requisitions data
  requisitions: ResourceRequisitionWithUI[];
  totalCount: number;
  
  // Pagination
  page: number;
  pageSize: number;
  search: string;
  debouncedSearch: string;
  
  // Modal state
  moveModalOpen: boolean;
  selectedMoveItem: MoveModalState | null;
  selectedVendorId: number | null;
  givenAmount: number;
  unitPrice: number;
  moving: boolean;
  
  // Drag and drop state
  draggedItem: DragState | null;
  dragOverColumn: ColumnStatus | null;
  
  // Vendors (contractors)
  vendors: CounterPartyItem[];
  vendorsLoading: boolean;
  
  // Actions
  setRequisitions: (requisitions: ResourceRequisitionWithUI[]) => void;
  setTotalCount: (count: number) => void;
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  setSearch: (search: string) => void;
  setDebouncedSearch: (search: string) => void;
  toggleRequisition: (id: number) => void;
  updateRequisitionGroups: (id: number, groups: ResourceRequisitionWithUI['groups']) => void;
  
  // Modal actions
  openMoveModal: (requisitionId: number, item: ResourceRequisitionItem) => void;
  closeMoveModal: () => void;
  setSelectedVendorId: (id: number | null) => void;
  setGivenAmount: (amount: number) => void;
  setUnitPrice: (price: number) => void;
  setMoving: (moving: boolean) => void;
  
  // Drag and drop actions
  setDraggedItem: (item: DragState | null) => void;
  setDragOverColumn: (column: ColumnStatus | null) => void;
  
  // Vendors actions
  setVendors: (vendors: CounterPartyItem[]) => void;
  setVendorsLoading: (loading: boolean) => void;
  
  // Reset
  reset: () => void;
}

const initialState = {
  requisitions: [],
  totalCount: 0,
  page: 0,
  pageSize: 10,
  search: '',
  debouncedSearch: '',
  moveModalOpen: false,
  selectedMoveItem: null,
  selectedVendorId: null,
  givenAmount: 0,
  unitPrice: 0,
  moving: false,
  draggedItem: null,
  dragOverColumn: null,
  vendors: [],
  vendorsLoading: false,
};

export const useResourceBoardStore = create<ResourceBoardState>((set) => ({
  ...initialState,
  
  setRequisitions: (requisitions) => set({ requisitions }),
  setTotalCount: (count) => set({ totalCount: count }),
  setPage: (page) => set({ page }),
  setPageSize: (size) => set({ pageSize: size, page: 0 }),
  setSearch: (search) => set({ search }),
  setDebouncedSearch: (search) => set({ debouncedSearch: search, page: 0 }),
  
  toggleRequisition: (id) =>
    set((state) => ({
      requisitions: state.requisitions.map((req) =>
        req.id === id ? { ...req, isExpanded: !req.isExpanded } : req
      ),
    })),
  
  updateRequisitionGroups: (id, groups) =>
    set((state) => ({
      requisitions: state.requisitions.map((req) =>
        req.id === id ? { ...req, groups } : req
      ),
    })),
  
  openMoveModal: (requisitionId, item) =>
    set({
      moveModalOpen: true,
      selectedMoveItem: { requisitionId, item },
      givenAmount: item.requestAmount,
      unitPrice: 0,
      selectedVendorId: null,
    }),
  
  closeMoveModal: () =>
    set({
      moveModalOpen: false,
      selectedMoveItem: null,
      selectedVendorId: null,
      givenAmount: 0,
      unitPrice: 0,
    }),
  
  setSelectedVendorId: (id) => set({ selectedVendorId: id }),
  setGivenAmount: (amount) => set({ givenAmount: amount }),
  setUnitPrice: (price) => set({ unitPrice: price }),
  setMoving: (moving) => set({ moving }),
  
  setDraggedItem: (item) => set({ draggedItem: item }),
  setDragOverColumn: (column) => set({ dragOverColumn: column }),
  
  setVendors: (vendors) => set({ vendors }),
  setVendorsLoading: (loading) => set({ vendorsLoading: loading }),
  
  reset: () => set(initialState),
}));
