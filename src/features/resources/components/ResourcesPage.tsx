/**
 * Resurslar sahifasi: URL ?tab= orqali bitta tab tanlanadi (material | instrument | technique).
 * Har bir tab lazy yuklanadi; tanlangan bitta komponent (Materials, Instruments, Technologies) render qilinadi.
 */
import { lazy, Suspense, useMemo } from "react";
import { useResourcesTab } from "../hooks/useResourcesTab";
import { ResourcesPageLoadingState } from "./ResourcesPageLoadingState";

const Materials = lazy(() =>
  import("../pages/materials/components/Materials")
);
const Instruments = lazy(() =>
  import("../pages/instruments/components/Instruments")
);
const Technologies = lazy(() =>
  import("../pages/technologies/components/Technologies")
);

const ResourcesPage = () => {
  const { tab } = useResourcesTab();

  const content = useMemo(() => {
    switch (tab) {
      case "material":
        return (
          <Suspense fallback={<ResourcesPageLoadingState />}>
            <Materials />
          </Suspense>
        );
      case "instrument":
        return (
          <Suspense fallback={<ResourcesPageLoadingState />}>
            <Instruments />
          </Suspense>
        );
      case "technique":
        return (
          <Suspense fallback={<ResourcesPageLoadingState />}>
            <Technologies />
          </Suspense>
        );
      default:
        return null;
    }
  }, [tab]);

  return <div>{content}</div>;
};

export default ResourcesPage;
