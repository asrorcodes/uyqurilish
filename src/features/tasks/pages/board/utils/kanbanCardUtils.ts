// Utility functions for KanbanCard - extracted to prevent recreation
import React from "react";

export const formatDate = (dateString: string): string => {
  if (!dateString) return "-";
  const date = new Date(dateString);
  // Format: "11.11.2025" (DD.MM.YYYY)
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const year = date.getFullYear();
  const yearStr = String(year).slice(2);
  return `${day}.${month}.${yearStr}`;
};

export const getProgressColor = (progress: number): string => {
  if (progress === 100) return "bg-green-500";
  if (progress > 0) return "bg-blue-500";
  return "bg-gray-300";
};

export const getUserInitial = (name?: string): string => {
  if (!name) return "?";

  return name
    .split(" ")
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
};

export const getCategoryColor = (category: string): string => {
  const colors: Record<string, string> = {
    Пол: "bg-amber-50 text-amber-700 border-amber-200",
    Отделка: "bg-sky-50 text-sky-700 border-sky-200",
    Перегорoдка: "bg-violet-50 text-violet-700 border-violet-200",
  };
  return colors[category] || "bg-gray-100 text-gray-700 border-gray-200";
};

/**
 * Highlights search query in text
 * @param text - The text to highlight
 * @param searchQuery - The search query to highlight
 * @returns JSX element with highlighted text
 */
export const highlightText = (
  text: string,
  searchQuery?: string,
): React.ReactNode => {
  if (!searchQuery || !text) {
    return text;
  }

  const query = searchQuery.trim();
  if (!query) {
    return text;
  }

  // Escape special regex characters
  const escapedQuery = query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`(${escapedQuery})`, "gi");
  const parts = text.split(regex);

  return parts.map((part, index) => {
    // Check if this part matches the query (case-insensitive)
    const partRegex = new RegExp(`^${escapedQuery}$`, "i");
    if (partRegex.test(part)) {
      return React.createElement(
        "mark",
        {
          key: index,
          className: "bg-yellow-300 text-gray-900 font-semibold px-0.5 rounded",
        },
        part,
      );
    }
    return React.createElement("span", { key: index }, part);
  });
};
