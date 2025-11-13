import { useState, useCallback } from "react";

export function useWorkPlanModals() {
  const [openImportStep1, setOpenImportStep1] = useState(false);
  const [openImportStep2, setOpenImportStep2] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [openWorkTypeModal, setOpenWorkTypeModal] = useState(false);
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] = useState(false);

  // Work type modal state
  const [selectedWorkTypeName, setSelectedWorkTypeName] = useState<string | null>(null);
  const [selectedWorkAmount, setSelectedWorkAmount] = useState<number>(0);
  const [selectedWorkUnitPrice, setSelectedWorkUnitPrice] = useState<number>(0);
  const [selectedWorkId, setSelectedWorkId] = useState<number | null>(null);
  const [selectedWorkTypeId, setSelectedWorkTypeId] = useState<number | null>(null);

  const handleWorkTypeModalClose = useCallback(() => {
    setSelectedWorkId(null);
    setSelectedWorkTypeId(null);
    setSelectedWorkTypeName(null);
  }, []);

  const openWorkTypeModalWithData = useCallback(
    (row: { id: number; workTypeId?: number; workTypeName?: string | null; amount?: number; unitPrice?: number | null }) => {
      setSelectedWorkId(row.id);
      setSelectedWorkTypeId(row.workTypeId || null);
      setSelectedWorkTypeName(row.workTypeName || null);
      setSelectedWorkAmount(row.amount || 0);
      setSelectedWorkUnitPrice(row.unitPrice || 0);
      setOpenWorkTypeModal(true);
    },
    []
  );

  return {
    // Import/Export modals
    openImportStep1,
    setOpenImportStep1,
    openImportStep2,
    setOpenImportStep2,
    openExport,
    setOpenExport,
    // Work type modal
    openWorkTypeModal,
    setOpenWorkTypeModal: (open: boolean) => {
      setOpenWorkTypeModal(open);
      if (!open) {
        handleWorkTypeModalClose();
      }
    },
    openWorkTypeModalWithData,
    selectedWorkId,
    selectedWorkTypeId,
    selectedWorkTypeName,
    selectedWorkAmount,
    selectedWorkUnitPrice,
    // Column visibility
    columnVisibilityDialogOpen,
    setColumnVisibilityDialogOpen,
  };
}

