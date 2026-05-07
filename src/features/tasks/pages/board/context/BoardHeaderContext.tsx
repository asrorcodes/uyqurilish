import { createContext, useContext, useState, useCallback } from "react";
import type { ReactNode } from "react";
import type { BoardStatus } from "../types";

export interface BoardHeaderContextType {
  selectedCount: number;
  setSelectedCount: (count: number) => void;
  selectedStatus: BoardStatus | null;
  setSelectedStatus: (status: BoardStatus | null) => void;
  /** Жараёнда ustunidagi tanlangan ish ID lari — MainLayout "Resurs so'rash" uchun */
  selectedWorkIdsForResourceRequest: number[];
  setSelectedWorkIdsForResourceRequest: (ids: number[]) => void;
  isRequestMoneyDisabled: boolean;
  setIsRequestMoneyDisabled: (v: boolean) => void;
  /** FOREMAN uchun: FINISHED ustunida tanlangan ishlarning haqiqiy backend statuslari */
  selectedFinishedOriginalStatuses: Array<"PENDING" | "COMPLETED">;
  setSelectedFinishedOriginalStatuses: (
    statuses: Array<"PENDING" | "COMPLETED">,
  ) => void;
  /** Tanlangan ishlarni tashqaridan (MainLayout) tozalash uchun signal */
  clearSelectionToken: number;
  setClearSelectionToken: (token: number) => void;
  /** FOREMAN/ADMIN: Жараёнда + Якунланди aralash tanlanganida true */
  hasMixedProgressFinished: boolean;
  setHasMixedProgressFinished: (v: boolean) => void;
  onComplete?: () => void;
  onArchive?: () => void;
  onRequestMoney?: () => void;
  onAnalytics?: () => void;
  setActions: (actions: {
    onComplete?: () => void;
    onArchive?: () => void;
    onRequestMoney?: () => void;
    onAnalytics?: () => void;
  }) => void;
}

const BoardHeaderContext = createContext<BoardHeaderContextType | undefined>(
  undefined,
);

export const BoardHeaderProvider = ({ children }: { children: ReactNode }) => {
  const [selectedCount, setSelectedCount] = useState(0);
  const [selectedStatus, setSelectedStatus] = useState<BoardStatus | null>(
    null,
  );
  const [
    selectedWorkIdsForResourceRequest,
    setSelectedWorkIdsForResourceRequest,
  ] = useState<number[]>([]);
  const [isRequestMoneyDisabled, setIsRequestMoneyDisabled] = useState(false);
  const [
    selectedFinishedOriginalStatuses,
    setSelectedFinishedOriginalStatuses,
  ] = useState<Array<"PENDING" | "COMPLETED">>([]);
  const [clearSelectionToken, setClearSelectionToken] = useState(0);
  const [hasMixedProgressFinished, setHasMixedProgressFinished] =
    useState(false);
  const [actions, setActionsState] = useState<{
    onComplete?: () => void;
    onArchive?: () => void;
    onRequestMoney?: () => void;
    onAnalytics?: () => void;
  }>({});

  const setActions = useCallback(
    (newActions: {
      onComplete?: () => void;
      onArchive?: () => void;
      onRequestMoney?: () => void;
      onAnalytics?: () => void;
    }) => {
      setActionsState(newActions);
    },
    [],
  );

  return (
    <BoardHeaderContext.Provider
      value={{
        selectedCount,
        setSelectedCount,
        selectedStatus,
        setSelectedStatus,
        selectedWorkIdsForResourceRequest,
        setSelectedWorkIdsForResourceRequest,
        isRequestMoneyDisabled,
        setIsRequestMoneyDisabled,
        selectedFinishedOriginalStatuses,
        setSelectedFinishedOriginalStatuses,
        clearSelectionToken,
        setClearSelectionToken,
        hasMixedProgressFinished,
        setHasMixedProgressFinished,
        onComplete: actions.onComplete,
        onArchive: actions.onArchive,
        onRequestMoney: actions.onRequestMoney,
        onAnalytics: actions.onAnalytics,
        setActions,
      }}
    >
      {children}
    </BoardHeaderContext.Provider>
  );
};

export const useBoardHeader = () => {
  const context = useContext(BoardHeaderContext);
  if (!context) {
    return null;
  }
  return context;
};
