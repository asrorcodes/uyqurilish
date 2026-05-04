/**
 * Materiallar jadvali – ustunlar va harakatlar (DataTableConfig).
 */
import { useMemo } from "react";
import { Star, Eye, Upload } from "lucide-react";
import type { DataTableConfig } from "@/components/common/data-table/types";
import type { MaterialItem, MaterialCreateRequest } from "../types/material";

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

export interface UseMaterialTableConfigParams {
  user: { roles: string[] } | null;
  /** Checkbox (танлаш) устунни кўрсатиш – фақат "Ресурс сўраш" рухсати бор роллар учун */
  canRequestResource?: boolean;
  editingId: number | null;
  editingData: MaterialCreateRequest | null;
  setEditingData: (d: MaterialCreateRequest | null) => void;
  newMaterial: MaterialCreateRequest;
  setNewMaterial: (m: MaterialCreateRequest) => void;
  errors: Record<string, string>;
  unitOptions: Array<{ label: string; value: string }>;
  handleFavoriteToggle: (item: MaterialItem) => void;
  handleImageClick: (url: string, row: MaterialItem) => void;
  handleImageUploadClick: (row: MaterialItem) => void;
  handleSaveNew: () => void;
  handleCancelNew: () => void;
  handleSaveEdit: (id: number) => void;
  handleCancelEdit: () => void;
  handleDeleteClick: (item: MaterialItem) => void;
  handleSortChange: (
    sorts: Array<{ field: string; direction: "asc" | "desc" }>,
  ) => void;
  onRowClick?: (row: MaterialItem) => void;
}

export function useMaterialTableConfig(
  params: UseMaterialTableConfigParams,
): DataTableConfig<MaterialItem> {
  const {
    user,
    canRequestResource = false,
    editingId,
    editingData,
    newMaterial,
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
          accessor: "favorite" as keyof MaterialItem,
          width: 5,
          render: (_v: unknown, row: MaterialItem) => (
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
          accessor: "url" as keyof MaterialItem,
          width: 5,
          sortable: false,
          visible:
            user?.roles?.some((r) => ["ADMIN", "PTO"].includes(r)) ?? false,
          render: (url: string, row: MaterialItem) => {
            const hasImage = url && url.trim() !== "";
            const canUploadImage =
              user?.roles?.some((r) => ["PTO", "ADMIN"].includes(r)) ?? false;
            const showUpload = !hasImage && canUploadImage;
            return (
              <div className="flex items-center justify-center py-0.5">
                <div
                  className={`w-8 h-8 border border-gray-200 rounded flex items-center justify-center shrink-0 ${
                    hasImage || showUpload
                      ? "cursor-pointer bg-gray-100 hover:bg-gray-200 text-gray-600 hover:text-gray-800"
                      : "bg-gray-50 text-gray-300"
                  }`}
                  onClick={(e) => {
                    e.stopPropagation();
                    if (hasImage) handleImageClick(url, row);
                    else if (showUpload) handleImageUploadClick(row);
                  }}
                >
                  {hasImage ? (
                    <Eye className="size-4" />
                  ) : showUpload ? (
                    <Upload className="size-3.5" />
                  ) : null}
                </div>
              </div>
            );
          },
        },
        {
          id: "materialType",
          label: "Материал номи",
          accessor: "materialType",
          sortable: false,
          width: 30,
        },
        {
          id: "unit",
          label: "Бирлик",
          accessor: "unit",
          width: 10,
          sortable: false,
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
          id: "unitPrice",
          label: "Бирлик нарх",
          accessor: "unitPrice" as keyof MaterialItem,
          width: 10,
          sortable: true,
          visible:
            user?.roles?.some((r) =>
              ["PTO", "ADMIN", "SUPPLIER"].includes(r),
            ) ?? false,
          render: NUM_CELL,
        },
        {
          id: "usedAmount",
          label: "Ишлатилган",
          accessor: "usedAmount",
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
        {
          id: "comment",
          label: "Изоҳ",
          accessor: "comment" as keyof MaterialItem,
          width: 12,
          sortable: false,
        },
      ],
      actions: [],
      enableSelection: canRequestResource,
      enablePagination: false,
      emptyMessage: "Маълумот топилмади",
      onSortChange: handleSortChange,
      onRowClick: onRowClick ?? (() => {}),
    }),
    [
      user,
      canRequestResource,
      editingId,
      editingData,
      newMaterial,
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
