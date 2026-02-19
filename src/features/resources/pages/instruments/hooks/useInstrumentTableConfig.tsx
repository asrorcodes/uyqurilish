/**
 * Instrumentlar jadvali – ustunlar va harakatlar (DataTableConfig).
 */
import { useMemo } from "react";
import { Input } from "@/components/ui/input";
import { EditableCombobox } from "@/components/common/EditableCombobox";
import { Star, Eye, Upload, Check, X, Trash2 } from "lucide-react";
import type { DataTableConfig } from "@/components/common/DataTable/types";
import type {
  InstrumentItem,
  InstrumentCreateRequest,
} from "../types/instrumentTypes";

const NUM_CELL = (v: unknown) => (
  <div className="px-2 py-0.5">
    {v != null
      ? Number(v).toLocaleString("en-US", {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0,
        })
      : 0}
  </div>
);

export interface UseInstrumentTableConfigParams {
  user: { roles: string[] } | null;
  editingId: number | null;
  editingData: InstrumentCreateRequest | null;
  setEditingData: (d: InstrumentCreateRequest | null) => void;
  newInstrument: InstrumentCreateRequest;
  setNewInstrument: (m: InstrumentCreateRequest) => void;
  errors: Record<string, string>;
  unitOptions: Array<{ label: string; value: string }>;
  handleFavoriteToggle: (item: InstrumentItem) => void;
  handleImageClick: (url: string) => void;
  handleImageUploadClick: (row: InstrumentItem) => void;
  handleSaveNew: () => void;
  handleCancelNew: () => void;
  handleSaveEdit: (id: number) => void;
  handleCancelEdit: () => void;
  handleDeleteClick: (item: InstrumentItem) => void;
  handleSortChange: (
    sorts: Array<{ field: string; direction: "asc" | "desc" }>,
  ) => void;
  onRowClick?: (row: InstrumentItem) => void;
}

export function useInstrumentTableConfig(
  params: UseInstrumentTableConfigParams,
): DataTableConfig<InstrumentItem> {
  const {
    user,
    editingId,
    editingData,
    setEditingData,
    newInstrument,
    setNewInstrument,
    errors,
    unitOptions,
    handleFavoriteToggle,
    handleImageClick,
    handleImageUploadClick,
    handleSaveNew,
    handleCancelNew,
    handleSaveEdit,
    handleCancelEdit,
    handleDeleteClick,
    handleSortChange,
    onRowClick,
  } = params;

  return useMemo(
    () => ({
      columns: [
        {
          id: "favorite",
          label: "",
          accessor: "favorite" as keyof InstrumentItem,
          width: 5,
          sortable: true,
          render: (_v: unknown, row: InstrumentItem) => (
            <div
              onClick={(e) => {
                e.stopPropagation();
                handleFavoriteToggle(row);
              }}
              className="flex items-center justify-center py-1"
            >
              {(row as any).id === "new" ? null : (
                <Star
                  className={`size-4 cursor-pointer ${
                    row.favorite
                      ? "text-yellow-500 fill-yellow-500"
                      : "text-gray-400"
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleFavoriteToggle(row);
                  }}
                />
              )}
            </div>
          ),
        },
        {
          id: "image",
          label: "Расм",
          accessor: "url" as keyof InstrumentItem,
          width: 6,
          visible:
            (user &&
              !user.roles.some((role) =>
                ["FOREMAN", "SUPPLIER"].includes(role),
              )) ??
            false,
          render: (url: string, row: InstrumentItem) => {
            const hasImage = url && url.trim() !== "";
            return (
              <div className="flex items-center justify-center py-0.5">
                <div
                  className="w-[40px] h-[40px] border border-gray-300 rounded-md overflow-hidden cursor-pointer group relative bg-gray-50 flex items-center justify-center"
                  onClick={(e) => {
                    e.stopPropagation();
                    if (hasImage) handleImageClick(url);
                    else handleImageUploadClick(row);
                  }}
                >
                  {hasImage ? (
                    <>
                      <img
                        src={url}
                        alt="Rasm"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-50 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                        <Eye className="text-white" size={20} />
                      </div>
                    </>
                  ) : (
                    <>
                      <Upload className="text-gray-400" size={20} />
                      <div className="absolute inset-0 bg-gray-200 bg-opacity-0 group-hover:bg-opacity-30 flex items-center justify-center transition-all opacity-0 group-hover:opacity-100">
                        <Upload className="text-gray-600" size={20} />
                      </div>
                    </>
                  )}
                </div>
              </div>
            );
          },
        },
        {
          id: "materialType",
          label: "Инструмент номи",
          accessor: "materialType",
          width: 15,
          sortable: true,
          render: (v: unknown, row: InstrumentItem) => {
            const isNew = (row as any).id === "new";
            const isEditing = editingId === (row as any).resourceTypeId;
            if (isNew)
              return (
                <Input
                  value={newInstrument.name}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setNewInstrument({ ...newInstrument, name: e.target.value })
                  }
                  className={`h-8 ${errors.name ? "border-red-500" : ""}`}
                  placeholder="Инструмент номи"
                />
              );
            if (isEditing)
              return (
                <Input
                  value={editingData?.name ?? ""}
                  onClick={(e) => e.stopPropagation()}
                  onChange={(e) =>
                    setEditingData({ ...editingData!, name: e.target.value })
                  }
                  className={`h-8 ${errors.name ? "border-red-500" : ""}`}
                />
              );
            const str = String(v ?? "");
            return (
              <div className="px-2 py-0.5" title={str}>
                {str.slice(0, 30)}
                {str.length > 30 ? "..." : ""}
              </div>
            );
          },
        },
        {
          id: "unit",
          label: "Birlik",
          accessor: "unit",
          width: 10,
          sortable: false,
          render: (_v: unknown, row: InstrumentItem) => {
            const isNew = (row as any).id === "new";
            const isEditing = editingId === (row as any).resourceTypeId;
            if (isNew)
              return (
                <EditableCombobox
                  value={newInstrument.unit || ""}
                  options={unitOptions}
                  onChange={(value) =>
                    setNewInstrument({ ...newInstrument, unit: value })
                  }
                  placeholder="Танланг"
                  allowCustomValue={true}
                />
              );
            if (isEditing)
              return (
                <EditableCombobox
                  value={editingData?.unit ?? ""}
                  options={unitOptions}
                  onChange={(value) =>
                    setEditingData({ ...editingData!, unit: value })
                  }
                  placeholder="Танланг"
                  allowCustomValue={true}
                />
              );
            return <div className="px-2 py-0.5">{(row as any).unit}</div>;
          },
        },
        {
          id: "planAmount",
          label: "Смета",
          accessor: "planAmount",
          width: 10,
          sortable: true,
          render: NUM_CELL,
        },
        {
          id: "usedAmount",
          label: "Ишлатилган",
          accessor: "usedAmount",
          width: 10,
          sortable: true,
          render: NUM_CELL,
        },
        {
          id: "amount",
          label: "Омборда",
          accessor: "amount",
          width: 10,
          sortable: true,
          render: NUM_CELL,
        },
        {
          id: "progressAmount",
          label: "Жараёнда",
          accessor: "progressAmount",
          width: 10,
          sortable: true,
          render: NUM_CELL,
        },
        {
          id: "pendingAmount",
          label: "Кутилмоқда",
          accessor: "pendingAmount",
          width: 10,
          sortable: true,
          render: NUM_CELL,
        },
        {
          id: "planRestAmount",
          label: "Смета қолдиғи",
          accessor: "planRestAmount",
          width: 10,
          sortable: true,
          render: NUM_CELL,
        },
      ],
      actions:
        user && !user.roles.includes("FOREMAN")
          ? [
              {
                label: "Сақлаш",
                icon: <Check className="w-4 h-4 text-green-600" />,
                onClick: () => handleSaveNew(),
                show: (row) => (row as any).id === "new",
                variant: "ghost" as const,
              },
              {
                label: "Бекор қилиш",
                icon: <X className="w-4 h-4 text-red-600" />,
                onClick: () => handleCancelNew(),
                show: (row) => (row as any).id === "new",
                variant: "ghost" as const,
              },
              {
                label: "Сақлаш",
                icon: <Check className="w-4 h-4 text-green-600" />,
                onClick: (row) => handleSaveEdit((row as any).resourceTypeId),
                show: (row) => editingId === (row as any).resourceTypeId,
                variant: "ghost" as const,
              },
              {
                label: "Бекор қилиш",
                icon: <X className="w-4 h-4 text-red-600" />,
                onClick: () => handleCancelEdit(),
                show: (row) => editingId === (row as any).resourceTypeId,
                variant: "ghost" as const,
              },
              {
                label: "Ўчириш",
                icon: <Trash2 className="w-4 h-4 text-red-600" />,
                onClick: (row) => handleDeleteClick(row as InstrumentItem),
                show: (row) =>
                  editingId !== (row as any).resourceTypeId &&
                  (row as any).id !== "new" &&
                  ((row as any).amount || 0) === 0,
                variant: "destructive" as const,
              },
            ]
          : [],
      enableSelection: true,
      enablePagination: false,
      emptyMessage: "Ҳеч қандай инструмент топилмади",
      onSortChange: handleSortChange,
      onRowClick: onRowClick ?? (() => {}),
    }),
    [
      user,
      editingId,
      editingData,
      newInstrument,
      errors,
      unitOptions,
      handleFavoriteToggle,
      handleImageClick,
      handleImageUploadClick,
      handleSaveNew,
      handleCancelNew,
      handleSaveEdit,
      handleCancelEdit,
      handleDeleteClick,
      handleSortChange,
      onRowClick,
    ],
  );
}
