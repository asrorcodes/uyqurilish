// src/features/auth/pages/LoginPage.tsx
import { useEffect, useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { PhoneNumberInput } from "@/components/common/inputs/PhoneNumberInput";
import { Eye, EyeOff } from "lucide-react";
import { getFirstAllowedRoute } from "@/shared/config/routePermissions";

export default function LoginPage() {
  const { login, loading, error, accessToken, user } = useAuthStore();
  const [username, setUsername] = useState("+998000000000");
  const [password, setPassword] = useState("admin123");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (accessToken && user && user.roles && user.roles.length > 0) {
      // User'ning birinchi ruxsatli sahifasini topish
      const firstAllowedRoute = getFirstAllowedRoute(user.roles);
      if (firstAllowedRoute) {
        navigate(firstAllowedRoute);
      } else {
        // Agar hech qanday ruxsatli sahifa topilmasa, default route'ga yuborish
        navigate("/employees");
      }
    }
  }, [accessToken, user, navigate]);

  // Telefon raqamni tozalash funksiyasi
  const cleanPhoneNumber = (phone: string): string => {
    // Barcha raqam bo'lmagan belgilarni olib tashlash
    const digits = phone.replace(/\D/g, "");
    
    // Agar 998 bilan boshlansa, 998 ni olib tashlash
    if (digits.startsWith("998")) {
      const phoneDigits = digits.slice(3);
      // Agar 9 ta raqam bo'lsa, +998 qo'shish
      if (phoneDigits.length === 9) {
        return `+998${phoneDigits}`;
      }
      // Agar kam bo'lsa, faqat raqamlarni qaytarish
      return phoneDigits ? `+998${phoneDigits}` : "";
    }
    
    // Agar +998 bilan boshlansa yoki faqat raqamlar bo'lsa
    if (digits.length === 9) {
      return `+998${digits}`;
    }
    
    // Agar 12 ta raqam bo'lsa (998XXXXXXXXX), uni +998XXXXXXXXX ga o'girish
    if (digits.length === 12 && digits.startsWith("998")) {
      return `+${digits}`;
    }
    
    // Boshqa holatlar uchun to'g'ridan-to'g'ri qaytarish
    return phone.trim();
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    // Telefon raqamni tozalash
    const cleanedUsername = cleanPhoneNumber(username);
    await login(cleanedUsername, password);
  };

  return (
    <div className="flex items-center justify-center">
      <div className="w-full max-w-sm border rounded-xl p-6 shadow-sm bg-white">
        <h1 className="text-2xl font-semibold mb-4 text-center">Тизимга кириш</h1>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="text-sm font-medium">Телефон рақам</label>
            <PhoneNumberInput
              value={username}
              onChange={setUsername}
              inputProps={{ required: true }}
            />
          </div>
          <div>
            <label className="text-sm font-medium">Пароль</label>
            <div className="relative">
              <Input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
                tabIndex={-1}
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>

          {error && <p className="text-red-500 text-sm">{error}</p>}

          <Button type="submit" className="w-full bg-[#635bff] hover:bg-[#7200e0] text-white" disabled={loading}>
            {loading ? "Юкланмоqда..." : "Тизимга кириш"}
          </Button>
        </form>
      </div>
    </div>
  );
}