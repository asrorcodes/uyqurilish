import { useState } from "react";

export function useWorkPlanModals() {
  const [openImportStep1, setOpenImportStep1] = useState(false);
  const [openImportStep2, setOpenImportStep2] = useState(false);
  const [openExport, setOpenExport] = useState(false);
  const [columnVisibilityDialogOpen, setColumnVisibilityDialogOpen] = useState(false);

  return {
    openImportStep1,
    setOpenImportStep1,
    openImportStep2,
    setOpenImportStep2,
    openExport,
    setOpenExport,
    columnVisibilityDialogOpen,
    setColumnVisibilityDialogOpen,
  };
}

