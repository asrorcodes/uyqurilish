import { useQuery } from "@tanstack/react-query";
import { getAccountantStaffs } from "../api/accountantsApi";
import type { StaffsResponse } from "../types";

interface UseStaffsParams {
  page: number;
  size: number;
  search?: string;
  buildingId?: string | number;
}

export const useStaffs = ({
  page,
  size,
  search,
  buildingId,
}: UseStaffsParams) => {
  return useQuery<StaffsResponse, Error>({
    queryKey: ["accountant-staffs", { page, size, search, buildingId }],
    queryFn: () => getAccountantStaffs({ page, size, search, buildingId }),
    staleTime: 1000 * 60 * 5, // 5 minutes
  });
};
