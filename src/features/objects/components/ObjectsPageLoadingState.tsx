/**
 * Obyektlar sahifasi – dastlabki yuklanish holati (spinner).
 */
import { memo } from 'react';

export const ObjectsPageLoadingState = memo(function ObjectsPageLoadingState() {
  return (
    <div className="w-full h-96 flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4" />
        <p className="text-gray-600">Yuklanmoqda...</p>
      </div>
    </div>
  );
});
