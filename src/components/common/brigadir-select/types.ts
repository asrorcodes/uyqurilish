import type { ChiefCreateRequest } from "@/features/chiefs/types";

export type { ChiefCreateRequest };

/** Ro‘yxat / tanlangan биргадир (API dan kelgan obyekt) */
export interface BrigadirListItem {
  id: number;
  fullName?: string;
  name?: string;
  jobTitle?: string;
  phoneNumber?: string;
}

export interface BrigadirSelectFieldProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  search: string;
  onSearchChange: (value: string) => void;
  filteredBrigadirs: BrigadirListItem[];
  hasMore?: boolean;
  loadingMore?: boolean;
  onLoadMore?: () => void;
  bossId: number | null;
  onBossIdChange: (id: number) => void;
  selectedBrigadir: BrigadirListItem | null;
  showCreateBrigadir: boolean;
  onShowCreateBrigadirChange: (show: boolean) => void;
  newBrigadirData: ChiefCreateRequest;
  onNewBrigadirDataChange: (data: ChiefCreateRequest) => void;
  creatingBrigadir: boolean;
  onCreateBrigadir: () => void;
  buildingId: number | null;
  onAfterSelect?: () => void;
}
