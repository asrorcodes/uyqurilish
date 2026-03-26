import { MultiSelectEditableCombobox } from "@/components/common/multi-select-editable-combobox";
import type { TagItem } from "../types/index";

interface TagCellProps {
  tags: TagItem[];
  allTags: TagItem[];
  isEditing: boolean;
  onTagChange: (tagIds: string[]) => void;
}

const tagColors = [
  { bg: "bg-orange-100", text: "text-orange-700" },
  { bg: "bg-yellow-100", text: "text-yellow-700" },
  { bg: "bg-pink-100", text: "text-pink-700" },
  { bg: "bg-purple-100", text: "text-purple-700" },
  { bg: "bg-blue-100", text: "text-blue-700" },
];

export const TagCell = ({
  tags,
  allTags,
  isEditing,
  onTagChange,
}: TagCellProps) => {
  const currentTags = tags || [];

  if (isEditing) {
    // Find custom tags (tags that are not in the tags list)
    const customTags = currentTags.filter((t) => {
      const matchingTag = allTags.find(
        (opt) => opt.id === t.id || opt.id === t.tag?.id
      );
      return !matchingTag;
    });

    // Add custom tags to options for this row
    const customTagOptions = customTags.map((t) => ({
      label: t.name,
      value: t.name, // Use name as value for custom tags
    }));

    // Standard tag options
    const tagOptions = allTags
      .filter((t) => t.id !== null)
      .map((t) => ({
        label: t.name || (t.id !== null ? t.id.toString() : ""),
        value: t.id !== null ? t.id.toString() : "",
      }));

    // Combine standard tagOptions with custom tag options
    const allTagOptions = [...tagOptions, ...customTagOptions];

    // Convert current tags to IDs/names for MultiSelectEditableCombobox
    const currentTagIds = currentTags.map((t) => {
      // Try to find tag by matching ID in tags list
      const matchingTag = allTags.find(
        (opt) => (t.id !== null && opt.id === t.id) || opt.id === t.tag?.id
      );
      if (matchingTag && matchingTag.id !== null)
        return matchingTag.id.toString();
      // If not found in tags list, use the tag name (custom tag)
      return t.name;
    });

    return (
      <div className="w-full">
        <MultiSelectEditableCombobox
          values={currentTagIds}
          options={allTagOptions}
          onChange={onTagChange}
          placeholder="Teg tanlang"
          allowCustomValue={true}
        />
      </div>
    );
  }

  if (currentTags.length === 0) {
    return <span className="text-gray-400 italic text-xs">-</span>;
  }

  const firstTag = currentTags[0];
  if (!firstTag) return null;

  const colorIndex =
    firstTag.id !== null ? firstTag.id % tagColors.length : 0;
  const color = tagColors[colorIndex];

  return (
    <div
      className="flex gap-1 flex-wrap max-w-[180px]"
      title={currentTags.map((tag) => tag.name).join(", ")}
    >
      <span
        className={`px-2 py-0.5 ${color.bg} ${color.text} rounded text-xs font-medium whitespace-nowrap`}
      >
        {firstTag.name.slice(0, 15)}
      </span>
      <span>{currentTags.length > 1 ? `+${currentTags.length - 1}` : ""}</span>
    </div>
  );
};

