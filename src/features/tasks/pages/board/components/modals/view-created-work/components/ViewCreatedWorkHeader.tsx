import type { CreatedWorkDetail } from "../api";

interface ViewCreatedWorkHeaderProps {
  workDetail: CreatedWorkDetail | null;
}

export const ViewCreatedWorkHeader = ({
  workDetail,
}: ViewCreatedWorkHeaderProps) => {
  return (
    <div className="flex items-center gap-2 flex-wrap">
      {workDetail?.workCode && (
        <span className="font-semibold text-gray-900">
          {workDetail.workCode}
        </span>
      )}
      {workDetail?.workType && (
        <span
          className="text-gray-700 truncate"
          title={workDetail.workType}
        >
          {workDetail.workType}
        </span>
      )}
      {workDetail?.unit && (
        <span className="text-gray-500">({workDetail.unit})</span>
      )}
      {workDetail?.status && (
        <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-700">
          Яратилди
        </span>
      )}
    </div>
  );
};

