// src/app/App.tsx
import { RouterProvider } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { router } from "./router";

// React Query client setup
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 5 * 60 * 1000, // 5 minut - ma'lumotlar yangi deb hisoblanadi
      gcTime: 10 * 60 * 1000, // 10 minut - cache'da saqlanadi (eski cacheTime)
      refetchOnWindowFocus: false, // Oyna fokus bo'lganda avtomatik refetch qilmaslik
      retry: 1, // Xatolik bo'lsa 1 marta qayta urinish
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  );
}
