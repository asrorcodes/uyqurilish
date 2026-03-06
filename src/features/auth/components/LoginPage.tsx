// src/features/auth/pages/LoginPage.tsx
import { useEffect, useState } from 'react';
import { useAuthStore } from '../store/useAuthStore';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useNavigate } from 'react-router-dom';
import { PhoneNumberInput } from '@/components/common/inputs/PhoneNumberInput';
import {
  Box,
  ChartLine,
  Check,
  Eye,
  EyeOff,
  Lock,
  Phone,
  Pointer,
} from 'lucide-react';
import { getFirstAllowedRoute } from '@/shared/config/routePermissions';
import { Label } from '@/components/ui/label';

export default function LoginPage() {
  const { login, loading, error, accessToken, user, clearError } = useAuthStore();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [checkbox, setCheckbox] = useState(false);
  const navigate = useNavigate();

  // Sahifa ochilganda eski xatolikni tozalash — "Кириш" bosilmasdan "Login failed" ko‘rinmasin
  useEffect(() => {
    clearError?.();
  }, [clearError]);

  useEffect(() => {
    if (accessToken && user && user.roles && user.roles.length > 0) {
      // User'ning birinchi ruxsatli sahifasini topish
      const firstAllowedRoute = getFirstAllowedRoute(user.roles);
      if (firstAllowedRoute) {
        navigate(firstAllowedRoute);
      } else {
        // Agar hech qanday ruxsatli sahifa topilmasa, default route'ga yuborish
        navigate('/employees');
      }
    }
  }, [accessToken, user, navigate]);

  // Telefon raqamni tozalash funksiyasi
  const cleanPhoneNumber = (phone: string): string => {
    // Barcha raqam bo'lmagan belgilarni olib tashlash
    const digits = phone.replace(/\D/g, '');

    // Agar 998 bilan boshlansa, 998 ni olib tashlash
    if (digits.startsWith('998')) {
      const phoneDigits = digits.slice(3);
      // Agar 9 ta raqam bo'lsa, +998 qo'shish
      if (phoneDigits.length === 9) {
        return `+998${phoneDigits}`;
      }
      // Agar kam bo'lsa, faqat raqamlarni qaytarish
      return phoneDigits ? `+998${phoneDigits}` : '';
    }

    // Agar +998 bilan boshlansa yoki faqat raqamlar bo'lsa
    if (digits.length === 9) {
      return `+998${digits}`;
    }

    // Agar 12 ta raqam bo'lsa (998XXXXXXXXX), uni +998XXXXXXXXX ga o'girish
    if (digits.length === 12 && digits.startsWith('998')) {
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
    <div className="min-h-screen flex flex-col lg:flex-row">
      <div className="bg-white w-full lg:w-[42%] min-h-screen p-8 md:p-12 lg:p-16 xl:p-20 flex flex-col justify-center">
        <div className="max-w-md w-full mx-auto space-y-8">
          <div className="flex flex-col gap-y-3">
            <div className="flex items-center justify-start gap-4">
              <div className="w-12 h-12 flex items-center justify-center rounded-xl bg-violet-600">
                <Box size={25} className="text-white" />
              </div>
              <h2 className="text-3xl font-bold">BuildERP</h2>
            </div>
            <span className="text-sm font-normal text-gray-500">
              Ақллироқ қуринг. Самарали бошқаринг.
            </span>
          </div>

          <div className="flex flex-col gap-y-2">
            <h3 className="text-3xl font-bold">Хуш келибсиз</h3>
            <span className="text-sm font-normal text-gray-500">
              Ҳисобингизга кириш учун маълумотларингизни киритинг
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5 border-b pb-6">
            <div>
              <label className="text-sm font-semibold block mb-2">
                Телефон рақам
              </label>
              <div className="w-full border border-gray-300 rounded-lg flex items-center px-3 py-3 gap-2">
                <Phone size={20} className="text-gray-400" />
                <PhoneNumberInput
                  value={username}
                  onChange={setUsername}
                  inputProps={{ required: true, autoComplete: 'username tel' }}
                  className="flex-1 outline-none border-none text-sm focus:outline-none focus:ring-0 focus:border-transparent "
                />
              </div>
            </div>

            <div>
              <label className="text-sm font-semibold block mb-2">Пароль</label>
              <div className="w-full border border-gray-300 rounded-lg flex items-center px-3 py-3 gap-2">
                <Lock size={20} className="text-gray-400" />
                <Input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Паролингизни киритинг"
                  required
                  autoComplete="current-password"
                  className="border-none text-sm"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            <div className="hidden items-center justify-between">
              <span className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="remember"
                  checked={checkbox}
                  onChange={(e) => setCheckbox(e.target.checked)}
                  className="w-4 h-4 rounded border-gray-300 cursor-pointer accent-violet-600"
                />
                <Label htmlFor="remember">Мени эслаб қол</Label>
              </span>
              <span className="text-sm font-semibold text-violet-600 cursor-pointer hover:text-violet-700">
                Паролни унитдизми?
              </span>
            </div>

            {error && <p className="text-red-500 text-sm">{error}</p>}

            <Button
              type="submit"
              className="w-full bg-violet-600 hover:bg-violet-700 text-white py-3"
              disabled={loading}
            >
              {loading ? 'Юкланмоqда...' : 'Кириш'}
            </Button>
          </form>

          <div className="text-center text-sm font-normal">
            Демо версия керакми?{' '}
            <a
              target="link"
              href="http://t.me/odi1ov"
              className="text-violet-600 font-semibold cursor-pointer hover:text-violet-700"
            >
              Боғланиш
            </a>
          </div>
        </div>
      </div>
      <div
        className="hidden lg:flex flex-col items-center justify-center w-full lg:w-[58%] min-h-screen p-12"
        style={{
          background:
            'linear-gradient(135deg, #6d28d9 30%, #a855f7 50%, #6d28d9 70%)',
        }}
      >
        <div className="max-w-2xl w-full flex flex-col items-center xl:gap-6">
          <div className="w-32 h-32 flex items-center justify-center border-2 border-pink-300/30 rounded-3xl bg-pink-400/20">
            <ChartLine size={70} className="text-white" />
          </div>

          <h2 className="text-center text-3xl xl:text-4xl 2xl:text-5xl font-bold text-white leading-tight">
            Бизнесингизни осон бошқаринг
          </h2>

          <p className="text-center text-base xl:text-lg font-normal text-white/90 leading-relaxed px-4">
            BuildERP сизга кучли корпоратив воситалар ёрдамида қурилиш
            операцияларини соддалаштириш, самарадорликни ошириш ва бизнесингизни
            ривожлантиришга ёрдам беради.
          </p>

          <div className="flex flex-col items-start gap-4 xl:gap-2 w-full max-w-xl">
            <div className="flex items-center justify-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-pink-400/20 flex items-center justify-center flex-shrink-0">
                <Check size={24} className="text-white" />
              </div>
              <span className="text-base font-normal text-white/95 flex items-center gap-1">
                Сметани юқланг, қолганини босиш(click <Pointer size={15} />)
                орқали бошқаринг
              </span>
            </div>
            <div className="flex items-center justify-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-pink-400/20 flex items-center justify-center flex-shrink-0">
                <Check size={24} className="text-white" />
              </div>
              <span className="text-base font-normal text-white/95">
                Автоматлаштирилган иш жараёнини бошқариш
              </span>
            </div>
            <div className="flex items-center justify-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-pink-400/20 flex items-center justify-center flex-shrink-0">
                <Check size={24} className="text-white" />
              </div>
              <span className="text-base font-normal text-white/95">
                Реал вақт режимида таҳлил ва ҳисобот бериш
              </span>
            </div>
          </div>

          <div className="flex justify-center items-start gap-8 mt-4">
            <div className="flex flex-col items-center">
              <h4 className="text-4xl font-bold text-white">2</h4>
              <p className="text-sm font-normal text-indigo-200 mt-1">
                Компаниялар
              </p>
            </div>
            <div className="flex flex-col items-center">
              <h4 className="text-4xl font-bold text-white">4+</h4>
              <p className="text-sm font-normal text-indigo-200 mt-1">
                Объектлар
              </p>
            </div>
            <div className="flex flex-col items-center">
              <h4 className="text-4xl font-bold text-white">90%</h4>
              <p className="text-sm font-normal text-indigo-200 mt-1 text-center">
                Тизимдан фойдаланиш вақти
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

{
  /*
    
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
    
    */
}
