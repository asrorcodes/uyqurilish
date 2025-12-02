import { MoreVertical, Calendar, CheckSquare2, ChevronUp } from 'lucide-react';
import type { BoardWorkItem } from '../types';

interface KanbanCardProps {
  work: BoardWorkItem;
  onCardClick?: (work: BoardWorkItem) => void;
  onMenuClick?: (work: BoardWorkItem) => void;
}

export const KanbanCard = ({ work, onCardClick, onMenuClick }: KanbanCardProps) => {
  const formatDate = (dateString: string) => {
    if (!dateString) return '-';
    const date = new Date(dateString);
    return date.toLocaleDateString('uz-UZ', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  const getProgressColor = (progress: number) => {
    if (progress === 100) return 'bg-green-500';
    if (progress > 0) return 'bg-blue-500';
    return 'bg-gray-300';
  };

  const progress = work.progress || 0;
  const completedAmount = work.completedAmount || 0;
  const totalAmount = work.totalAmount || work.amount || 0;

  // Get user initial
  const getUserInitial = (name?: string) => {
    if (!name) return '?';
    return name.charAt(0).toUpperCase();
  };

  // Category color mapping
  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      Пол: 'bg-amber-50 text-amber-700 border-amber-200',
      Отделка: 'bg-sky-50 text-sky-700 border-sky-200',
      Перегорoдка: 'bg-violet-50 text-violet-700 border-violet-200',
    };
    return colors[category] || 'bg-gray-100 text-gray-700 border-gray-200';
  };

  return (
    <div
      className="group relative bg-white rounded-xl border border-transparent shadow-sm p-3 mb-3 cursor-pointer transition-all hover:shadow-md hover:border-blue-300 hover:-translate-y-0.5"
      onClick={() => onCardClick?.(work)}
    >
      {/* Top meta row: issue key + priority + avatar badge */}
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-xs text-gray-500">
          <CheckSquare2 className="size-4 text-blue-500" />
          {work.workCode && (
            <span className="font-medium tracking-tight text-gray-700">
              {work.workCode}
            </span>
          )}
          {totalAmount > 0 && (
            <span className="ml-1 inline-flex items-center justify-center rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-semibold text-gray-700">
              {Math.round(totalAmount)}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1">
          {/* Priority indicator (static demo) */}
          <span className="inline-flex items-center justify-center rounded-md bg-gray-100 px-1.5 py-0.5 text-[11px] font-semibold text-gray-700">
            <ChevronUp className="size-3 text-orange-500 mr-0.5" />
            High
          </span>
        </div>
      </div>

      {/* Title row */}
      <div className="flex items-start justify-between mb-2">
        <div className="flex-1 min-w-0 pr-4">
          <h3 className="font-semibold text-sm text-gray-900 leading-snug line-clamp-2">
            {work.workType}
          </h3>
        </div>
        <button
          onClick={(e) => {
            e.stopPropagation();
            onMenuClick?.(work);
          }}
          className="ml-2 rounded-full p-1 text-gray-400 opacity-0 transition-opacity group-hover:opacity-100 hover:bg-gray-100 hover:text-gray-600"
        >
          <MoreVertical className="size-4" />
        </button>
      </div>

      {/* Progress bar - faqat "Яратилди" (CREATED) bo'limida ko'rsatiladi */}
      {work.status === 'CREATED' && (
        <div className="mb-2">
          <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
            <div
              className={`h-full ${getProgressColor(progress)} transition-all`}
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
      <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
        {work.bossName && (
          <div className="flex items-center gap-1">
            <div className="size-6 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[10px] font-semibold shadow-sm">
              {getUserInitial(work.bossName)}
            </div>
            <span className="truncate max-w-[80px]">{work.bossName}</span>
          </div>
        )}
        <div className="flex items-center gap-1">
          <Calendar className="size-3" />
          <span>{formatDate(work.end)}</span>
        </div>
      </div>

      {/* Category tag */}
      {work.categoryName && (
        <div className="mt-2">
          <span
            className={`inline-block px-2 py-1 rounded text-xs font-medium border ${getCategoryColor(
              work.categoryName
            )}`}
          >
            {work.categoryName}
          </span>
        </div>
      )}
    </div>
  );
};

