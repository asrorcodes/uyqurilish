import type { ChiefCreateRequest } from "@/features/chiefs/types";

/** «Янги биргадир» formasi boshlang‘ich qiymatlari */
export function createEmptyChiefCreateForBrigadirSelect(
  buildingId: number | null,
): ChiefCreateRequest {
  return {
    fullName: "",
    phoneNumber: "",
    password: "default123@",
    buildingIds: buildingId ? [buildingId] : [],
    salary: null,
    moneyTypeId: 1,
    jobTitle: "",
    roles: [],
    comment: null,
  };
}
