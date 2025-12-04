import { memo, useCallback, useRef, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { KanbanCard } from './KanbanCard';
import type { BoardWorkItem, BoardStatus } from '../types';

interface KanbanColumnProps {
  status: BoardStatus;
  title: string;
  works: BoardWorkItem[];
  onCardClick?: (work: BoardWorkItem) => void;
  onCardMenuClick?: (work: BoardWorkItem) => void;
  onAddNew?: () => void;
  onDrop?: (work: BoardWorkItem, newStatus: BoardStatus, insertIndex?: number) => void;
  canDrop?: boolean;
}

export const KanbanColumn = memo(({
  status,
  title,
  works,
  onCardClick,
  onCardMenuClick,
  onAddNew,
  onDrop,
  canDrop = false,
}: KanbanColumnProps) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [dragOverIndex, setDragOverIndex] = useState<number | null>(null);
  const [draggedWorkId, setDraggedWorkId] = useState<number | null>(null);
  const [ghostHeight, setGhostHeight] = useState<number | null>(null);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    if (!canDrop) return;
    
    // Olib kelinayotgan kartочканинг статусини текшимиз:
    // Агар бу колонка CREATED бўлса ва dragged.status !== 'CREATED' бўлса,
    // умуман drop'га рухсат бермаймиз (highlight ҳам чиқмайди).
    const rawForStatus = e.dataTransfer.getData('application/json');
    if (rawForStatus) {
      try {
        const draggedWork = JSON.parse(rawForStatus) as BoardWorkItem;
        if (status === 'CREATED' && draggedWork.status !== 'CREATED') {
          return;
        }
      } catch {
        const workIdStr = e.dataTransfer.getData('workId');
        if (status === 'CREATED' && workIdStr) {
          const w = works.find((w) => w.id === Number(workIdStr));
          if (w && w.status !== 'CREATED') {
            return;
          }
        }
      }
    }

    e.preventDefault();
    e.stopPropagation();
    
    const container = containerRef.current;
    if (!container) return;

    // Get the dragged work ID
    const raw = e.dataTransfer.getData('application/json');
    let workId: number | null = null;
    try {
      const work = JSON.parse(raw) as BoardWorkItem;
      workId = work.id;
      setDraggedWorkId(workId);
    } catch {
      const workIdStr = e.dataTransfer.getData('workId');
      if (workIdStr) {
        workId = Number(workIdStr);
        setDraggedWorkId(workId);
      }
    }

    // Find the drop position
    const cards = Array.from(container.querySelectorAll('[data-card-index]'));
    let insertIndex = cards.length;

    for (let i = 0; i < cards.length; i++) {
      const card = cards[i] as HTMLElement;
      const rect = card.getBoundingClientRect();
      const cardMiddle = rect.top + rect.height / 2;
      
      if (e.clientY < cardMiddle) {
        insertIndex = i;
        break;
      }
    }

    // Ghost-card balandligini haqiqiy kartadan o'lchaymiz
    if (cards.length > 0) {
      const refCardEl =
        insertIndex < cards.length
          ? (cards[insertIndex] as HTMLElement)
          : (cards[cards.length - 1] as HTMLElement);
      const rect = refCardEl.getBoundingClientRect();
      setGhostHeight(rect.height);
    } else {
      setGhostHeight(null);
    }

    setDragOverIndex(insertIndex);
  }, [canDrop, status, works]);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    // Only clear if we're leaving the container, not just moving between children
    const container = containerRef.current;
    if (!container) return;
    
    const rect = container.getBoundingClientRect();
    const x = e.clientX;
    const y = e.clientY;
    
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) {
      setDragOverIndex(null);
      setDraggedWorkId(null);
      setGhostHeight(null);
    }
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setDragOverIndex(null);
    setDraggedWorkId(null);
    setGhostHeight(null);
    
    if (!canDrop || !onDrop) return;

    const raw = e.dataTransfer.getData('application/json');
    if (!raw) return;

    try {
      const work = JSON.parse(raw) as BoardWorkItem;

      // IN_PROGRESS/FINISHED -> CREATED: drop'ni блоклаймиз
      if (status === 'CREATED' && work.status !== 'CREATED') {
        return;
      }

      const insertIndex = dragOverIndex !== null ? dragOverIndex : undefined;
      
      // If dropping in the same column, pass insertIndex for reordering
      if (work.status === status) {
        onDrop(work, status, insertIndex);
      } else {
        onDrop(work, status);
      }
    } catch {
      const workId = e.dataTransfer.getData('workId');
      const work = works.find((w) => w.id === Number(workId));
      if (!work) return;

      // IN_PROGRESS/FINISHED -> CREATED: block
      if (status === 'CREATED' && work.status !== 'CREATED') {
        return;
      }

      const insertIndex = dragOverIndex !== null ? dragOverIndex : undefined;
      if (work.status === status) {
        onDrop(work, status, insertIndex);
      } else {
        onDrop(work, status);
      }
    }
  }, [canDrop, onDrop, works, status, dragOverIndex]);

  const handleDragStart = useCallback((e: React.DragEvent, work: BoardWorkItem) => {
    e.dataTransfer.setData('workId', String(work.id));
    e.dataTransfer.setData('application/json', JSON.stringify(work));
    e.dataTransfer.effectAllowed = 'move';
    setDraggedWorkId(work.id);

    // Drag start'da karta elementiga dragging atributини қўшамиз (визуал эффект учун)
    const target = e.currentTarget as HTMLElement;
    requestAnimationFrame(() => {
      target
        .querySelector('[data-dragging]')
        ?.setAttribute('data-dragging', 'true');
    });
  }, []);

  return (
    <div className="flex-1 min-w-[320px] flex flex-col">
      {/* Column header */}
      <div className="flex items-center justify-between mb-3 px-2">
        <div className="flex items-center gap-2">
          <h2 className="text-[13px] font-semibold text-gray-700 tracking-wide uppercase">
            {title}
          </h2>
          <span className="inline-flex items-center justify-center rounded-full bg-gray-200 text-gray-700 text-xs font-semibold min-w-[24px] h-6">
            {works.length}
          </span>
        </div>
      </div>

      {/* Cards container (drop zone) */}
      <div
        ref={containerRef}
        className={`
          flex-1 rounded-2xl border px-2.5 py-3 space-y-2 overflow-y-auto transition-all
          ${
            dragOverIndex !== null && canDrop
              ? 'bg-blue-50/80 border-blue-400 border-2 shadow-inner'
              : 'bg-gray-50 border-gray-200 border-dashed'
          }
        `}
        onDragOver={canDrop ? handleDragOver : undefined}
        onDragLeave={canDrop ? handleDragLeave : undefined}
        onDrop={canDrop ? handleDrop : undefined}
      >
        {works.map((work, index) => (
          <div key={work.id} className="relative">
            {/* Drop indicator - ghost card (before card) */}
            {dragOverIndex === index && draggedWorkId !== work.id && (
              <div
                className="mb-2 mx-1 rounded-xl border border-blue-300 bg-blue-50/60 p-3 animate-pulse flex flex-col justify-between"
                style={{ height: ghostHeight ?? 96 }}
              >
                <div className="h-3 w-32 bg-blue-200 rounded" />
                <div className="h-2 w-40 bg-blue-100 rounded" />
                <div className="h-2 w-24 bg-blue-100 rounded" />
              </div>
            )}

            <div
              data-card-index={index}
              draggable={true}
              onDragStart={(e) => handleDragStart(e, work)}
              className={`transition-opacity ${
                draggedWorkId === work.id ? 'opacity-50' : 'opacity-100'
              }`}
            >
              <KanbanCard
                work={work}
                onCardClick={onCardClick}
                onMenuClick={onCardMenuClick}
              />
            </div>
            {/* Drop indicator - ghost card after last card */}
            {dragOverIndex === works.length && index === works.length - 1 && (
              <div
                className="mt-2 mx-1 rounded-xl border border-blue-300 bg-blue-50/60 p-3 animate-pulse flex flex-col justify-between"
                style={{ height: ghostHeight ?? 96 }}
              >
                <div className="h-3 w-32 bg-blue-200 rounded" />
                <div className="h-2 w-40 bg-blue-100 rounded" />
                <div className="h-2 w-24 bg-blue-100 rounded" />
              </div>
            )}
          </div>
        ))}
        
        {/* Drop indicator - ghost card when column is empty */}
        {works.length === 0 && dragOverIndex === 0 && (
          <div
            className="mx-1 rounded-xl border border-blue-300 bg-blue-50/60 p-3 animate-pulse flex flex-col justify-between"
            style={{ height: ghostHeight ?? 96 }}
          >
            <div className="h-3 w-32 bg-blue-200 rounded" />
            <div className="h-2 w-40 bg-blue-100 rounded" />
            <div className="h-2 w-24 bg-blue-100 rounded" />
          </div>
        )}
      </div>

      {/* Add new button */}
      {onAddNew && (
        <Button
          variant="ghost"
          className="w-full mt-3 justify-start px-2 text-gray-500 hover:text-gray-900 hover:bg-transparent text-sm font-medium"
          onClick={onAddNew}
        >
          <Plus className="size-4 mr-2" />
          Янги қўшиш
        </Button>
      )}
    </div>
  );
});

KanbanColumn.displayName = 'KanbanColumn';

