import { api } from "@/shared/lib/axios";

// PUT - Favorite ni yangilash (resurs turi uchun yulduzcha)
export const updateFavorite = async (
  type: string,
  id: number,
  isFavorite: boolean
): Promise<void> => {
  await api.put(
    "/favorites",
    undefined,
    {
      params: {
        isFavorite,
        type,
        id,
      },
    }
  );
};
