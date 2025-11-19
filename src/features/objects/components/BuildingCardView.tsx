import { Plus, Trash2, Edit, Image as ImageIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { BuildingItem } from '../types/building';

interface BuildingCardViewProps {
  buildings: BuildingItem[];
  editingData: Record<number, Partial<BuildingItem>>;
  modifiedRows: number[];
  uploadingBuildingId: number | null;
  onEdit: (building: BuildingItem) => void;
  onDelete: (id: number) => void;
  onImageUpload: (id: number) => void;
  onAddNew: () => void;
}

export const BuildingCardView = ({
  buildings,
  editingData,
  modifiedRows,
  uploadingBuildingId,
  onEdit,
  onDelete,
  onImageUpload,
  onAddNew,
}: BuildingCardViewProps) => {
  const statusColors = {
    NOT_STARTED: 'bg-gray-100 text-gray-700',
    IN_PROGRESS: 'bg-blue-100 text-blue-700',
    COMPLETED: 'bg-green-100 text-green-700',
    SUSPENDED: 'bg-red-100 text-red-700',
  };

  const statusLabels = {
    NOT_STARTED: 'Бошланмаган',
    IN_PROGRESS: 'Жараёнда',
    COMPLETED: 'Якунланган',
    SUSPENDED: 'Тўхтатилган',
  };

  return (
    <div className="h-full p-4">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {buildings.map((building) => {
          const edited = editingData[building.id];
          const buildingData = edited ? { ...building, ...edited } : building;
          const isEditing = modifiedRows.includes(building.id);

          return (
            <Card key={building.id} className="overflow-hidden">
              {/* Image Placeholder */}
              <div className="w-full h-[220px] bg-gray-100 flex items-center justify-center">
                {buildingData.imageUrl ? (
                  <img
                    src={buildingData.imageUrl}
                    alt={buildingData.name}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-gray-400 text-sm">Расм йўқ</span>
                )}
              </div>

              <CardContent className="p-4">
                {/* Building Name */}
                <h3 className="font-bold text-lg mb-1 uppercase">
                  {buildingData.name || '-'}
                </h3>

                {/* Details */}
                <div className="text-sm">
                  <div>
                    <span className="text-gray-600">Шартнома: </span>
                    <span className="font-medium">
                      {buildingData.contractNumber || '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Бошланиш: </span>
                    <span className="font-medium">
                      {buildingData.startDate || '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Тугаш: </span>
                    <span className="font-medium">
                      {buildingData.endDate || '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Суммаси: </span>
                    <span className="font-medium">
                      {buildingData.totalAmount
                        ? `${buildingData.totalAmount.toLocaleString()} ${
                            buildingData.totalAmountMoney || 'UZS'
                          }`
                        : '-'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Ишлатилган: </span>
                    <span className="font-medium text-blue-600">
                      {buildingData.usedAmount
                        ? `${buildingData.usedAmount.toLocaleString()} ${
                            buildingData.usedAmountMoney || 'UZS'
                          }`
                        : '0'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Қолган: </span>
                    <span className="font-medium text-green-600">
                      {buildingData.difference
                        ? `${buildingData.difference.toLocaleString()} ${
                            buildingData.totalAmountMoney || 'UZS'
                          }`
                        : '0'}
                    </span>
                  </div>
                  <div>
                    <span className="text-gray-600">Фоиз: </span>
                    <span className="font-medium">
                      {buildingData.completionPercent || 0}%
                    </span>
                  </div>
                </div>

                {/* Status */}
                <div className="mb-2 mt-1">
                  <span className="text-gray-600 text-sm">Статус: </span>
                  <span
                    className={`px-3 py-1 rounded text-xs font-medium ${
                      statusColors[
                        buildingData.status as keyof typeof statusColors
                      ] || 'bg-gray-100 text-gray-700'
                    }`}
                  >
                    {statusLabels[
                      buildingData.status as keyof typeof statusLabels
                    ] || buildingData.status}
                  </span>
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onEdit(building)}
                    className="flex-1 text-xs"
                    disabled={isEditing}
                  >
                    <Edit size={14} />
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onDelete(building.id)}
                    className="flex-1 text-xs"
                    disabled={isEditing}
                  >
                    <Trash2 size={14} className="text-red-600" />
                  </Button>
                  <Button
                    variant="default"
                    size="sm"
                    onClick={() => onImageUpload(building.id)}
                    className="flex-1 text-xs bg-[#635bff] hover:bg-[#7200e0] text-white"
                    disabled={isEditing || uploadingBuildingId === building.id}
                  >
                    <ImageIcon size={14} />
                    {uploadingBuildingId === building.id
                      ? 'Юкланмоқда...'
                      : 'Расм'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          );
        })}

        {/* Add New Building Card */}
        <Card
          className="flex flex-col items-center justify-center bg-gray-50 overflow-hidden cursor-pointer hover:shadow-lg transition-shadow border-2 border-dashed border-gray-300"
          onClick={onAddNew}
        >
          <div className="w-full h-[220px] flex flex-col items-center justify-center gap-3">
            <Plus size={48} className="text-gray-400" />
            <span className="text-gray-600 text-sm font-medium">
              Янги объект қўшиш
            </span>
          </div>
        </Card>
      </div>
    </div>
  );
};
