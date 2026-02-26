import { ImagePreviewDialog } from "@/features/resources/components/ImagePreviewDialog";
import { WorkReportDialog } from "../../../../../works/components/WorkReportDialog";
import type { BoardWorkItem } from "../types";
import type { UseViewCreatedWorkModalReturn } from "../hooks/useViewCreatedWorkModal";

export interface ViewCreatedWorkDialogsProps {
  work: BoardWorkItem | null;
  state: UseViewCreatedWorkModalReturn;
}

export const ViewCreatedWorkDialogs = ({
  work,
  state,
}: ViewCreatedWorkDialogsProps) => {
  const {
    imageModalOpen,
    setImageModalOpen,
    imagePreviewUrl,
    reportOpen,
    setReportOpen,
    reportData,
    reportLoading,
    reportBossName,
  } = state;

  return (
    <>
      <ImagePreviewDialog
        open={imageModalOpen}
        onOpenChange={setImageModalOpen}
        imageUrl={imagePreviewUrl}
        alt="File"
      />

      <WorkReportDialog
        open={reportOpen}
        onOpenChange={setReportOpen}
        workOrderId={work?.id || null}
        reportData={reportData}
        reportLoading={reportLoading}
        bossName={reportBossName}
      />
    </>
  );
};
