/**
 * Resurslar sahifasi – tab kontenti lazy yuklanishida Suspense fallback (spinner).
 */
import { memo } from "react";

export const ResourcesPageLoadingState = memo(
  function ResourcesPageLoadingState() {
    return (
      <div className="flex items-center justify-center p-8 min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
          <p className="text-gray-600 text-sm">Юкланмоқда...</p>
        </div>
      </div>
    );
  }
);
