// src/features/auth/pages/LoginPage.tsx
import { useEffect, useState } from "react";
import { useAuthStore } from "../store/useAuthStore";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useNavigate } from "react-router-dom";
import { PhoneNumberInput } from "@/components/common/inputs/PhoneNumberInput";
import { Eye, EyeOff } from "lucide-react";

export default function LoginPage() {
  const { login, loading, error, accessToken } = useAuthStore();
  const [username, setUsername] = useState("+998905555555");
  const [password, setPassword] = useState("string");
  const [showPassword, setShowPassword] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (accessToken) {
      navigate("/employees");
    }
  }, [accessToken, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await login(username, password);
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
