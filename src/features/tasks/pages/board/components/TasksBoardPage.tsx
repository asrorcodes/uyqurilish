import { useState, useMemo } from 'react';
import { BoardFilters } from './BoardFilters';
import { KanbanBoard } from './KanbanBoard';
import { MoveToProgressModal } from './MoveToProgressModal';
import { moveToProgress } from '../api/boardApi';
import type {
  BoardFilters as BoardFiltersType,
  BoardWorkItem,
  MoveToProgressRequest,
} from '../types';

// Static demo ma'lumotlar (faqat UI uchun, API chaqiruvsiz)
const mockCreated: BoardWorkItem[] = [
  {
    id: 1,
    workType: 'Гипсакартон монтажи',
    workTypeId: 1,
    workCode: 'WRK-001',
    categoryName: 'Пол',
    unit: 'м²',
    unitId: 1,
    amount: 100,
    moneyType: 'UZS',
    moneyTypeId: 1,
    unitPrice: 0,
    status: 'CREATED',
    buildingName: 'Объект 1',
    buildingId: 1,
    buildingSectionName: '1-бўлим',
    buildingSectionId: 1,
    start: new Date().toISOString(),
    end: new Date().toISOString(),
    comment: null,
    progress: 0,
    completedAmount: 0,
    totalAmount: 100,
  },
];

const mockInProgress: BoardWorkItem[] = [
  {
    id: 2,
    workType: 'Газоблок ўрнатиш',
    workTypeId: 2,
    workCode: 'WRK-002',
    categoryName: 'Перегорoдка',
    unit: 'м³',
    unitId: 2,
    amount: 50,
    moneyType: 'UZS',
    moneyTypeId: 1,
    unitPrice: 0,
    status: 'IN_PROGRESS',
    buildingName: 'Объект 1',
    buildingId: 1,
    buildingSectionName: '2-бўлим',
    buildingSectionId: 2,
    start: new Date().toISOString(),
    end: new Date().toISOString(),
    comment: null,
    progress: 40,
    completedAmount: 20,
    totalAmount: 50,
  },
];

const mockFinished: BoardWorkItem[] = [
  {
    id: 3,
    workType: 'Бўёқ ишлари',
    workTypeId: 3,
    workCode: 'WRK-003',
    categoryName: 'Отделка',
    unit: 'м²',
    unitId: 3,
    amount: 80,
    moneyType: 'UZS',
    moneyTypeId: 1,
    unitPrice: 0,
    status: 'FINISHED',
    buildingName: 'Объект 2',
    buildingId: 2,
    buildingSectionName: '1-бўлим',
    buildingSectionId: 1,
    start: new Date().toISOString(),
    end: new Date().toISOString(),
    comment: null,
    progress: 100,
    completedAmount: 80,
    totalAmount: 80,
  },
];

const TasksBoardPage = () => {
  const [filters, setFilters] = useState<BoardFiltersType>({});
  const [selectedWork, setSelectedWork] = useState<BoardWorkItem | null>(null);
  const [moveModalOpen, setMoveModalOpen] = useState(false);

  const hasActiveFilters = useMemo(() => {
    return !!(
      filters.search ||
      filters.buildingId ||
      filters.buildingSectionId ||
      filters.workCategoryId ||
      filters.startDate ||
      filters.endDate
    );
  }, [filters]);

  const handleClearFilters = () => {
    setFilters({});
  };

  const handleCardClick = (work: BoardWorkItem) => {
    // Har qanday ustundagi karta uchun MoveToProgressModal ochiladi
    setSelectedWork(work);
    setMoveModalOpen(true);
  };

  const handleMoveToProgress = async (data: MoveToProgressRequest) => {
    try {
      await moveToProgress(data);
      // TODO: Refresh board data
      setMoveModalOpen(false);
      setSelectedWork(null);
    } catch (error) {
      console.error('Error moving to progress:', error);
      throw error;
    }
  };

  const totalCount =
    mockCreated.length + mockInProgress.length + mockFinished.length;

  return (
    <div className="h-full flex flex-col bg-slate-50">
      {/* Header */}
      <div className="border-b bg-white/90 backdrop-blur px-5 py-3 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-900">
            Ишлар доскаси
          </h1>
          <p className="mt-0.5 text-xs text-slate-500">
            Яратилган, жараёнда ва якунланган ишлар ҳолатини бошқариш.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700">
            Жами карточкалар: {totalCount}
          </span>
        </div>
      </div>

      {/* Filters */}
      <BoardFilters
        filters={filters}
        onFiltersChange={setFilters}
        onClearFilters={handleClearFilters}
        hasActiveFilters={hasActiveFilters}
      />

      {/* Oddiy, API-siz Kanban UI (static ma'lumotлар bilan) */}
      <div className="flex-1 overflow-hidden px-4 pb-4 pt-3">
        <KanbanBoard
          created={mockCreated}
          inProgress={mockInProgress}
          finished={mockFinished}
          onCardClick={handleCardClick}
          onCardMenuClick={() => {}}
        />
      </div>

      {/* MoveToProgressModal - har bir kartaga bosilganda ochiladi */}
      {selectedWork && (
        <MoveToProgressModal
          open={moveModalOpen}
          onOpenChange={(open) => {
            setMoveModalOpen(open);
            if (!open) {
              setSelectedWork(null);
            }
          }}
          work={selectedWork}
          onConfirm={handleMoveToProgress}
        />
      )}
    </div>
  );
};

export default TasksBoardPage;

