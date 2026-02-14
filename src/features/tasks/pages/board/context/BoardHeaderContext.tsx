import { createContext, useContext, useState, useCallback } from "react";
import type { ReactNode } from "react";
import type { BoardStatus } from "../types";

interface BoardHeaderContextType {
  selectedCount: number;
  setSelectedCount: (count: number) => void;
  selectedStatus: BoardStatus | null;
  setSelectedStatus: (status: BoardStatus | null) => void;
  isRequestMoneyDisabled: boolean;
  setIsRequestMoneyDisabled: (v: boolean) => void;
  onComplete?: () => void;
  onArchive?: () => void;
  onRequestMoney?: () => void;
  setActions: (actions: {
    onComplete?: () => void;
    onArchive?: () => void;
    onRequestMoney?: () => void;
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
  const [isRequestMoneyDisabled, setIsRequestMoneyDisabled] = useState(false);
  const [actions, setActionsState] = useState<{
    onComplete?: () => void;
    onArchive?: () => void;
    onRequestMoney?: () => void;
  }>({});

  const setActions = useCallback(
    (newActions: {
      onComplete?: () => void;
      onArchive?: () => void;
      onRequestMoney?: () => void;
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
        isRequestMoneyDisabled,
        setIsRequestMoneyDisabled,
        setSelectedStatus,
        onComplete: actions.onComplete,
        onArchive: actions.onArchive,
        onRequestMoney: actions.onRequestMoney,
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
