// src/app/layouts/AuthLayout.tsx
import { Outlet } from "react-router-dom";

export default function AuthLayout() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-gray-50 dark:bg-gray-900">
      <div className="w-full max-w-md p-6 rounded-lg bg-white shadow-lg dark:bg-gray-800">
        <Outlet /> {/* Login / Register sahifalari shu yerda render bo‘ladi */}
      </div>
    </div>
  );
}
