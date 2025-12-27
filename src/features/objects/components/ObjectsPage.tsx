import { Plus, Folder } from 'lucide-react';
import { useState, useCallback, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useAppToast } from '@/components/common/Toast';
import { useBuildings } from '../hooks/useBuildings';
import { useNavigate } from 'react-router-dom';
import { BuildingDialog } from './BuildingDialog';
import { useMoneyTypes } from '@/features/employees/hooks/useEmployees';
import { buildingCreate, buildingUpdate } from '../api/buildingApi';
import { getBuildingSectionsByBuildingId } from '@/shared/common/buildingSectionApi';
import type { BuildingItem } from '../types/building';

const ObjectsPage = () => {
  const toast = useAppToast();
  const navigate = useNavigate();
  const { moneyTypes } = useMoneyTypes();

  // States
  const [page] = useState(0);
  const [size] = useState(20);
  const [searchText, setSearchText] = useState('');
  const [sectionsCounts, setSectionsCounts] = useState<Record<number, number>>({});

  // Dialog state
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingBuilding, setEditingBuilding] = useState<BuildingItem | null>(
    null
  );

  // Hooks
  const {
    buildings,
    loading,
    error,
    metadata,
    refetch,
  } = useBuildings({
    page,
    size,
    search: searchText.trim() || undefined,
  });

  const handleAddNew = useCallback(() => {
      setEditingBuilding(null);
      setDialogOpen(true);
  }, []);

  const handleCardClick = (buildingId: number) => {
    navigate(`/objects/${buildingId}`);
  };

  // Load sections count for each building
  useEffect(() => {
    const loadSectionsCounts = async () => {
      const counts: Record<number, number> = {};
      
      // Load sections count for each building in parallel
      const promises = buildings.map(async (building) => {
        try {
          const response = await getBuildingSectionsByBuildingId(building.id, 0, 1);
          counts[building.id] = response.metadata?.total || 0;
        } catch (error) {
          console.error(`Error loading sections count for building ${building.id}:`, error);
          counts[building.id] = 0;
        }
      });

      await Promise.all(promises);
      setSectionsCounts(counts);
    };

    if (buildings.length > 0) {
      loadSectionsCounts();
    }
  }, [buildings]);

  const formatCurrency = (amount: number, moneyType: string) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: moneyType === 'USD' ? 'USD' : 'UZS',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };


  if (loading && buildings.length === 0) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Yuklanmoqda...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="w-full h-96 flex items-center justify-center">
        <div className="text-center text-red-600">
          <p className="text-lg font-semibold mb-2">Xatolik yuz berdi</p>
          <p>{error}</p>
          <Button onClick={refetch} className="mt-4">
            Qayta yuklash
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col bg-white">
      {/* Header */}
      <div className="flex-shrink-0 border-b bg-white px-6 py-4">
        <div className="flex items-center justify-between">
          {/* Left side - Title */}
          <div className="flex items-center gap-3">
            <Folder className="text-blue-600" size={28} />
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Объектлар</h1>
              <p className="text-sm text-gray-500 mt-0.5">
                {metadata.total} та лойиҳа
              </p>
            </div>
          </div>

          {/* Right side - Add Button */}
          <Button
            onClick={handleAddNew}
            className="flex items-center gap-2 bg-[#635bff] hover:bg-[#5548e6] text-white h-9"
          >
            <Plus size={16} />
            Янги объект
          </Button>
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto p-6">
            {/* Search */}
        <div className="mb-6">
              <Input
                placeholder="Қидириш..."
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
            className="max-w-md"
              />
            </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {buildings.map((building) => {
            const sectionsCount = sectionsCounts[building.id] || 0;
            const remaining = building.difference || 0;
            const completionPercent = building.completionPercent || 0;

            return (
              <div
                key={building.id}
                onClick={() => handleCardClick(building.id)}
                className="bg-white border border-gray-200 rounded-lg p-5 cursor-pointer hover:shadow-md transition-shadow"
              >
                {/* Top Section: Icon and Text */}
                <div className="flex items-start gap-4 mb-4">
                  {/* Folder Icon in Light Blue Square */}
                  <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Folder
                      className="text-blue-600"
                      size={24}
                      strokeWidth={2}
                    />
                  </div>

                  {/* Text Content */}
                  <div className="flex-1 min-w-0">
                    <h3 className="font-semibold text-gray-900 text-base mb-1 leading-tight">
                      {building.name || '-'}
                    </h3>
                    <p className="text-sm text-gray-500">
                      {sectionsCount} бўлим •{' '}
                      {formatCurrency(remaining, building.totalAmountMoney || 'UZS')}{' '}
                      қолган
                    </p>
                  </div>
                </div>

                {/* Bottom Section: Completion Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-600 font-medium">Completion</span>
                    <span className="text-xs font-semibold text-orange-600">
                      {completionPercent}%
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="bg-orange-500 h-2 rounded-full transition-all"
                      style={{ width: `${completionPercent}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
      </div>

        {/* Empty State */}
        {buildings.length === 0 && !loading && (
          <div className="text-center py-12">
            <Folder className="text-gray-400 mx-auto mb-4" size={48} />
            <p className="text-gray-500">Объектлар топилмади</p>
          </div>
        )}
      </div>

      {/* Building Dialog */}
      <BuildingDialog
        open={dialogOpen}
        onClose={() => {
          setDialogOpen(false);
          setEditingBuilding(null);
        }}
        onSubmit={async (data) => {
          if (editingBuilding) {
            // Update
            const result = await buildingUpdate(editingBuilding.id, data);
            if (result) {
              toast.success('Muvaffaqiyatli', 'Obyekt yangilandi');
              await refetch();
              return { success: true };
            }
            return { success: false, error: 'Yangilashda xatolik' };
          } else {
            // Create
            const result = await buildingCreate(data);
            if (result) {
              toast.success('Muvaffaqiyatli', "Obyekt qo'shildi");
              await refetch();
              return { success: true };
            }
            return { success: false, error: "Qo'shishda xatolik" };
          }
        }}
        building={editingBuilding}
        moneyTypes={moneyTypes}
      />
    </div>
  );
};

export default ObjectsPage;
