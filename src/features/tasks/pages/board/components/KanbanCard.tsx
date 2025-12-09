import { memo, useMemo, useCallback, useState } from 'react';
import { MoreVertical, Calendar, Copy, Archive, Trash2 } from 'lucide-react';
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from '@/components/ui/popover';
import type { BoardWorkItem } from '../types';
import {
  formatDate,
  getProgressColor,
  getUserInitial,
  getCategoryColor,
} from '../utils/kanbanCardUtils';

interface KanbanCardProps {
  work: BoardWorkItem;
  onCardClick?: (work: BoardWorkItem) => void;
  onDuplicate?: (work: BoardWorkItem) => void;
  onArchive?: (work: BoardWorkItem) => void;
  onDelete?: (work: BoardWorkItem) => void;
}

export const KanbanCard = memo(
  ({
    work,
    onCardClick,
    onDuplicate,
    onArchive,
    onDelete,
  }: KanbanCardProps) => {

    const [menuOpen, setMenuOpen] = useState(false);

    // Memoize computed values
    const progress = useMemo(() => work.progress || 0, [work.progress]);
    const completedAmount = useMemo(
      () => work.completedAmount || 0,
      [work.completedAmount]
    );
    const totalAmount = useMemo(
      () => work.totalAmount || work.amount || 0,
      [work.totalAmount, work.amount]
    );

    // Use createdAt for IN_PROGRESS and FINISHED, end for CREATED
    const dateToFormat = work.status === 'CREATED' ? work.end : work.createdAt;
    const formattedDate = useMemo(
      () => formatDate(dateToFormat || ''),
      [dateToFormat]
    );
    const progressColor = useMemo(() => getProgressColor(progress), [progress]);
    const categoryColor = useMemo(
      () => getCategoryColor(work.categoryName),
      [work.categoryName]
    );
    const userInitial = useMemo(
      () => getUserInitial(work.bossName),
      [work.bossName]
    );

    // Memoize handlers
    const handleCardClick = useCallback(() => {
      onCardClick?.(work);
    }, [onCardClick, work]);

    const handleMenuClick = useCallback((e: React.MouseEvent) => {
      e.stopPropagation();
      setMenuOpen(true);
    }, []);

    const handleDuplicate = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        setMenuOpen(false);
        onDuplicate?.(work);
      },
      [onDuplicate, work]
    );

    const handleArchive = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        setMenuOpen(false);
        onArchive?.(work);
      },
      [onArchive, work]
    );

    const handleDelete = useCallback(
      (e: React.MouseEvent) => {
        e.stopPropagation();
        setMenuOpen(false);
        onDelete?.(work);
      },
      [onDelete, work]
    );

    // Different heights for different statuses
    const cardHeight = useMemo(() => {
      if (work.status === 'CREATED') return '150px';
      return '100px'; // IN_PROGRESS and FINISHED
    }, [work.status]);

    return (
      <div
        className="group relative bg-white rounded-xl border border-transparent shadow-sm p-3 mb-3 cursor-pointer transition-all hover:shadow-md hover:border-blue-300 hover:-translate-y-0.5 data-[dragging=true]:opacity-70 data-[dragging=true]:shadow-lg data-[dragging=true]:-translate-y-0.5 flex flex-col"
        style={{ height: cardHeight }}
        onClick={handleCardClick}
        data-dragging={false}
      >
        {/* Top meta row: issue key */}
        <div className="flex items-center justify-between mb-2">
          <div className="w-full flex items-center justify-between gap-2 text-xs text-gray-500">
            <div className="flex items-center gap-2">
              <span className="font-medium tracking-tight text-gray-700">
                {work.workCode}
              </span>
              {work.status === 'CREATED' ? (
                <h3 className="font-semibold text-sm text-gray-900 leading-snug line-clamp-2">
                  {work.workType}
                </h3>
              ) : (
                <h3 className="font-semibold text-sm text-gray-900 leading-snug">
                  {work.workType}
                  {work.unit && ` | ${work.unit}`}
                  {work.amount &&
                    work.amount > 0 &&
                    ` | ${work.amount.toLocaleString('uz-UZ')}`}
                  {work.progress !== undefined && work.progress !== null && (
                    <>
                      {' | '}
                      {work.status === 'IN_PROGRESS' ? '💰' : '💰'}{' '}
                      {work.progress.toFixed(0)}%
                    </>
                  )}
                </h3>
              )}
            </div>
            <Popover open={menuOpen} onOpenChange={setMenuOpen}>
              <PopoverTrigger asChild>
                <button
                  onClick={handleMenuClick}
                  className="ml-2 rounded-full p-1 text-gray-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-gray-100 hover:text-gray-600 flex-shrink-0"
                >
                  <MoreVertical className="size-4" />
                </button>
              </PopoverTrigger>
              <PopoverContent className="w-48 p-1" align="end">
                <div className="flex flex-col">
                  <button
                    onClick={handleDuplicate}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded transition-colors"
                  >
                    <Copy className="h-4 w-4 text-gray-500" />
                    <span>Дубликат қилиш</span>
                  </button>
                  <button
                    onClick={handleArchive}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-gray-700 hover:bg-gray-100 rounded transition-colors"
                  >
                    <Archive className="h-4 w-4 text-gray-500" />
                    <span>Архивлаш</span>
                  </button>
                  <button
                    onClick={handleDelete}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-red-600 hover:bg-red-50 rounded transition-colors"
                  >
                    <Trash2 className="h-4 w-4 text-red-600" />
                    <span>Ўчириш</span>
                  </button>
                </div>
              </PopoverContent>
            </Popover>
          </div>
        </div>

        {/* Progress bar - faqat "Яратилди" (CREATED) bo'limida ko'rsatiladi */}
        {work.status === 'CREATED' && (
          <div className="flex-1 min-h-0 flex flex-col justify-center mb-2">
            <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
              <div
                className={`h-full ${progressColor} transition-all`}
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-1 flex items-center justify-between text-[11px] text-gray-500">
              <span>
                {completedAmount}/{totalAmount} {work.unit}
              </span>
              <span>{progress}%</span>
            </div>
          </div>
        )}

        {/* Assigned user and due date */}
        <div className="flex items-center justify-between text-xs text-gray-600 mb-1 flex-shrink-0">
          {work.bossName && (
            <div className="flex items-center gap-1">
              <div className="size-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-semibold shadow-sm">
                {userInitial}
              </div>
              <span className="truncate max-w-[80px]">{work.bossName}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Calendar className="size-3" />
            <span>{formattedDate}</span>
            <span
              className={`inline-block px-2 py-1 rounded text-xs font-medium border ${categoryColor}`}
            >
              {work.categoryName}
            </span>
          </div>
        </div>
      </div>
    );
  }
);

KanbanCard.displayName = 'KanbanCard';
