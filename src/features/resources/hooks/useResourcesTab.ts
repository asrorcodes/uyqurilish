/**
 * Resurslar sahifasi tab – URL ?tab= dan o‘qiydi va URL o‘zgarganda state ni yangilaydi.
 */
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";

export type ResourcesTab = "material" | "instrument" | "technique";

const VALID_TABS: ResourcesTab[] = ["material", "instrument", "technique"];

export const useResourcesTab = () => {
  const [searchParams] = useSearchParams();
  const tabFromUrl = searchParams.get("tab") as ResourcesTab | null;
  const [tab, setTab] = useState<ResourcesTab>(tabFromUrl || "material");

  useEffect(() => {
    if (tabFromUrl && VALID_TABS.includes(tabFromUrl)) {
      setTab(tabFromUrl);
    }
  }, [tabFromUrl]);

  return { tab, setTab };
};
