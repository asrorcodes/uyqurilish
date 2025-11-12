import type { TagItem } from "../types/index";

export const processTagChange = (
  currentTags: TagItem[],
  newTagIds: string[],
  allAvailableTags: TagItem[]
): TagItem[] => {
  // Convert current tags to IDs/names for comparison
  const currentTagIds = currentTags.map((t) => {
    // Try to find tag by ID first
    const tagById = allAvailableTags.find(
      (opt) => (t.id !== null && opt.id === t.id) || opt.id === t.tag?.id
    );
    if (tagById && tagById.id !== null) return tagById.id.toString();
    // If not found, it's a custom tag - use name
    return t.name;
  });

  // Find added and removed tags
  const addedIds = newTagIds.filter((id) => !currentTagIds.includes(id));
  const removedIds = currentTagIds.filter((id) => !newTagIds.includes(id));

  // Remove tags
  let newTags = currentTags.filter((t) => {
    // Find matching tag ID or name
    const tagById = allAvailableTags.find(
      (opt) => (t.id !== null && opt.id === t.id) || opt.id === t.tag?.id
    );
    const tagId =
      tagById && tagById.id !== null ? tagById.id.toString() : t.name;
    return !removedIds.includes(tagId);
  });

  // Add new tags
  addedIds.forEach((tagId) => {
    // Check if it's an existing tag from the tags list (by ID)
    const existingTag = allAvailableTags.find(
      (t) => t.id !== null && t.id.toString() === tagId
    );

    if (existingTag && existingTag.id !== null) {
      // Add existing tag
      if (
        !newTags.find(
          (t) =>
            (t.id !== null && t.id === existingTag.id) ||
            (t.tag && t.tag.id === existingTag.id)
        )
      ) {
        newTags.push(existingTag);
      }
    } else {
      // Check if it's an existing custom tag (by name)
      const existingCustomTag = newTags.find((t) => {
        const tagById = allAvailableTags.find(
          (opt) => (t.id !== null && opt.id === t.id) || opt.id === t.tag?.id
        );
        return !tagById && t.name === tagId;
      });

      if (!existingCustomTag) {
        // Create new custom tag
        const newTag: TagItem = {
          id: null,
          name: tagId,
          tag: null,
        };
        newTags.push(newTag);
      }
    }
  });

  return newTags;
};

