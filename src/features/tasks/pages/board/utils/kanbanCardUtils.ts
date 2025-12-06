// Utility functions for KanbanCard - extracted to prevent recreation

export const formatDate = (dateString: string): string => {
  if (!dateString) return '-';
  const date = new Date(dateString);
  // Format: "11.11.2025" (DD.MM.YYYY)
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}.${month}.${year}`;
};

export const getProgressColor = (progress: number): string => {
  if (progress === 100) return 'bg-green-500';
  if (progress > 0) return 'bg-blue-500';
  return 'bg-gray-300';
};

export const getUserInitial = (name?: string): string => {
  if (!name) return '?';
  return name.charAt(0).toUpperCase();
};

export const getCategoryColor = (category: string): string => {
  const colors: Record<string, string> = {
    Пол: 'bg-amber-50 text-amber-700 border-amber-200',
    Отделка: 'bg-sky-50 text-sky-700 border-sky-200',
    Перегорoдка: 'bg-violet-50 text-violet-700 border-violet-200',
  };
  return colors[category] || 'bg-gray-100 text-gray-700 border-gray-200';
};

