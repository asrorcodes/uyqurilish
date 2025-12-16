import { useState, useEffect, useCallback } from 'react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Package,
  ChevronDown,
  ChevronUp,
  Calendar,
  Paperclip,
} from 'lucide-react';
import { useBuildings } from '@/hooks/common/useBuildings';
import { useBuildingSection } from '@/hooks/common/useBuildingSection';
import {
  getCreatedWorkDetail,
  getRequiredResources,
  type CreatedWorkDetail,
} from '../api/boardApi';
import type { BoardResourceItem, BoardWorkItem } from '../types';
import { useAppToast } from '@/components/common/Toast';

interface ViewCreatedWorkModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  work: BoardWorkItem | null;
}

export const ViewCreatedWorkModal = ({
  open,
  onOpenChange,
  work,
}: ViewCreatedWorkModalProps) => {
  const [fetching, setFetching] = useState(false);
  const [workDetail, setWorkDetail] = useState<CreatedWorkDetail | null>(null);
  const [resources, setResources] = useState<BoardResourceItem[]>([]);
  const [buildingId, setBuildingId] = useState<number | null>(null);
  const [buildingSectionId, setBuildingSectionId] = useState<number | null>(
    null
  );

  // Dropdown states
  const [resourcesOpen, setResourcesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [filesOpen, setFilesOpen] = useState(false);

  const toast = useAppToast();

  // Hooks for dropdowns
  const { buildings } = useBuildings();
  const { buildingSection } = useBuildingSection(buildingId);

  // Fetch work detail when modal opens
  useEffect(() => {
    if (work && open && work.id) {
      const fetchWorkDetail = async () => {
        setFetching(true);
        try {
          const detail = await getCreatedWorkDetail(work.id);
          setWorkDetail(detail);

          // Find building ID from name
          if (buildings.length > 0 && detail.buildingName) {
            const building = buildings.find(
              (b) => b.name === detail.buildingName
            );
            if (building) {
              setBuildingId(building.id);
            }
          }
        } catch (error: any) {
          console.error('Error fetching created work detail:', error);
          toast.error(
            'Xatolik',
            error?.response?.data?.message || "Ma'lumot yuklashda xatolik"
          );
        } finally {
          setFetching(false);
        }
      };

      const fetchResources = async () => {
        setFetching(true);
        try {
          const detail = await getRequiredResources(work.id);
          setResources(detail.data);
        } catch (error: any) {
          console.error('Error fetching created work detail:', error);
          toast.error(
            'Xatolik',
            error?.response?.data?.message || "Ma'lumot yuklashda xatolik"
          );
        } finally {
          setFetching(false);
        }
      };

      fetchWorkDetail();
      fetchResources();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [work?.id, open]);

  // Find building ID from name when buildings are loaded
  useEffect(() => {
    if (
      workDetail &&
      buildings.length > 0 &&
      !buildingId &&
      workDetail.buildingName
    ) {
      const building = buildings.find(
        (b) => b.name === workDetail.buildingName
      );
      if (building) {
        setBuildingId(building.id);
      }
    }
  }, [workDetail, buildings, buildingId]);

  // Find building section ID when building is set and sections are loaded
  useEffect(() => {
    if (
      workDetail &&
      buildingId &&
      buildingSection.length > 0 &&
      !buildingSectionId &&
      workDetail.buildingSectionName
    ) {
      const section = buildingSection.find(
        (s) => s.name === workDetail.buildingSectionName
      );
      if (section) {
        setBuildingSectionId(section.id);
      }
    }
  }, [workDetail, buildingId, buildingSection, buildingSectionId]);

  // Reset when modal closes
  useEffect(() => {
    if (!open) {
      setWorkDetail(null);
      setBuildingId(null);
      setBuildingSectionId(null);
      setResourcesOpen(false);
      setHistoryOpen(false);
      setFilesOpen(false);
    }
  }, [open]);

  const formatDate = (dateString: string | null | undefined) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    return date.toISOString().split('T')[0];
  };

  // Format number: 3 xonali format va kasr qismi faqat 3 xona
  const formatNumber = useCallback(
    (value: number | null | undefined): string => {
      if (value === null || value === undefined || isNaN(value)) {
        return '0';
      }
      const num = Number(value);
      // Kasr qismini 3 xonaga yaxlitlash
      const rounded = Math.round(num * 1000) / 1000;
      // 3 xonali formatda ko'rsatish
      return rounded.toLocaleString('en-En', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 3,
      });
    },
    []
  );

  if (!work) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
        <DialogHeader>
          <DialogTitle className="text-xl">
            <div className="flex items-center gap-2 flex-wrap">
              {workDetail?.workCode && (
                <span className="font-semibold text-gray-900">
                  {workDetail.workCode}
                </span>
              )}
              {workDetail?.workType && (
                <span className="text-gray-700">{workDetail.workType}</span>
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
          </DialogTitle>
        </DialogHeader>

        {fetching && (
          <div className="p-10 text-center text-gray-500">
            Маълумот юкланмоқда...
          </div>
        )}

        {!fetching && workDetail && (
          <>
            <div className="flex-1 overflow-y-auto flex gap-4">
              {/* Main Content */}
              <div className="flex-1 space-y-4">
                {/* Resources Section - Empty for CREATED works */}
                <div className="border rounded-lg overflow-hidden">
                  <button
                    onClick={() => setResourcesOpen(!resourcesOpen)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Package size={18} className="text-gray-600" />
                      <span className="font-medium text-gray-900">
                        Ресурслар
                      </span>
                    </div>
                    {resourcesOpen ? (
                      <ChevronUp size={20} className="text-gray-500" />
                    ) : (
                      <ChevronDown size={20} className="text-gray-500" />
                    )}
                  </button>

                  {resourcesOpen && resources.length === 0 && (
                    <div className="p-4">
                      <div className="text-center text-gray-500 py-10">
                        Ресурслар мавжуд эмас
                      </div>
                    </div>
                  )}
                </div>

                {/* Resource Usage History Dropdown */}
                <div className="border rounded-lg overflow-hidden">
                  <button
                    onClick={() => setHistoryOpen(!historyOpen)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Calendar size={18} className="text-gray-600" />
                      <span className="font-medium text-gray-900">
                        Ресурслар ишлатиш тарихи
                      </span>
                    </div>
                    {historyOpen ? (
                      <ChevronUp size={20} className="text-gray-500" />
                    ) : (
                      <ChevronDown size={20} className="text-gray-500" />
                    )}
                  </button>

                  {historyOpen && (
                    <div className="p-4">
                      <div className="text-center text-gray-500 py-10">
                        Ресурслар ишлатиш тарихи мавжуд эмас
                      </div>
                    </div>
                  )}
                </div>

                {/* Files Dropdown */}
                <div className="border rounded-lg overflow-hidden">
                  <button
                    onClick={() => setFilesOpen(!filesOpen)}
                    className="w-full flex items-center justify-between px-4 py-3 bg-gray-50 hover:bg-gray-100 transition-colors"
                  >
                    <div className="flex items-center gap-2">
                      <Paperclip size={18} className="text-gray-600" />
                      <span className="font-medium text-gray-900">
                        Файллар (0)
                      </span>
                    </div>
                    {filesOpen ? (
                      <ChevronUp size={20} className="text-gray-500" />
                    ) : (
                      <ChevronDown size={20} className="text-gray-500" />
                    )}
                  </button>

                  {filesOpen && (
                    <div className="p-4">
                      <div className="text-center text-gray-500 py-10">
                        Файллар мавжуд эмас
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Details Sidebar */}
              <div className="w-80 border-l pl-4">
                <h3 className="font-semibold text-gray-900 mb-4">Детали</h3>

                <div className="space-y-4">
                  {/* Row 1: Объект номи, Объект бўлими */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Объект номи
                      </label>
                      <Select value={buildingId?.toString() || ''} disabled>
                        <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                          <SelectValue>
                            {workDetail.buildingName || 'Танланмаган'}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {buildings.map((building) => (
                            <SelectItem
                              key={building.id}
                              value={String(building.id)}
                            >
                              {building.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Объект бўлими
                      </label>
                      <Select
                        value={buildingSectionId?.toString() || ''}
                        disabled
                      >
                        <SelectTrigger className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed">
                          <SelectValue>
                            {workDetail.buildingSectionName || 'Танланмаган'}
                          </SelectValue>
                        </SelectTrigger>
                        <SelectContent>
                          {buildingSection.map((section) => (
                            <SelectItem
                              key={section.id}
                              value={String(section.id)}
                            >
                              {section.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {/* Row 2: Иш категорияси, Иш бирлиги */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Иш категорияси
                      </label>
                      <Input
                        value={workDetail.workCategory || ''}
                        readOnly
                        className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Иш бирлиги
                      </label>
                      <Input
                        value={workDetail.unit || ''}
                        readOnly
                        className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  {/* Row 3: Иш миқдори, Бирлик нархи */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Иш миқдори
                      </label>
                      <Input
                        value={formatNumber(workDetail.amount)}
                        readOnly
                        className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Бирлик нархи
                      </label>
                      <Input
                        value={formatNumber(workDetail.unitPrice)}
                        readOnly
                        className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  {/* Row 4: Бошланиш сана, Тугаш сана */}
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Бошланиш сана
                      </label>
                      <Input
                        type="date"
                        value={formatDate(workDetail.startDate)}
                        readOnly
                        className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      />
                    </div>

                    <div>
                      <label className="block text-xs text-gray-600 mb-1">
                        Тугаш сана
                      </label>
                      <Input
                        type="date"
                        value={formatDate(workDetail.endDate)}
                        readOnly
                        className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                      />
                    </div>
                  </div>

                  {/* Row 5: Умумий сумма (full width) */}
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Умумий сумма
                    </label>
                    <Input
                      value={`${formatNumber(
                        (workDetail.amount || 0) * (workDetail.unitPrice || 0)
                      )} UZS`}
                      readOnly
                      className="h-9 text-sm bg-gray-100 text-gray-500 cursor-not-allowed font-semibold"
                    />
                  </div>

                  {/* Row 6: Изоҳ (full width) */}
                  <div>
                    <label className="block text-xs text-gray-600 mb-1">
                      Изоҳ
                    </label>
                    <Textarea
                      value={workDetail.comment || ''}
                      readOnly
                      placeholder="Изоҳ мавжуд эмас"
                      className="min-h-[80px] text-sm bg-gray-100 text-gray-500 cursor-not-allowed"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="flex justify-end items-center pt-4 border-t">
              <Button variant="outline" onClick={() => onOpenChange(false)}>
                Ёпиш
              </Button>
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
};
