import { useState, useCallback, useEffect, useRef } from 'react';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { authApi } from '../api/authApi';
import { useAppToast } from '@/components/common/toast';

interface ChangePasswordDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export const ChangePasswordDialog = ({
  open,
  onOpenChange,
}: ChangePasswordDialogProps) => {
  const toast = useAppToast();
  const [loading, setLoading] = useState(false);
  const [verifyToken, setVerifyToken] = useState<string | null>(null);

  // Form states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // Password visibility states
  const [showCurrentPassword, setShowCurrentPassword] = useState(false);
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Errors
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Token expiration timer
  const [timeLeft, setTimeLeft] = useState<number | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Timer cleanup
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, []);

  // Timer effect - token olingandan keyin 180 sekundlik countdown
  useEffect(() => {
    if (verifyToken) {
      setTimeLeft(180); // 180 sekund = 3 daqiqa

      timerRef.current = setInterval(() => {
        setTimeLeft((prev) => {
          if (prev === null || prev <= 1) {
            if (timerRef.current) {
              clearInterval(timerRef.current);
            }
            return 0;
          }
          return prev - 1;
        });
      }, 1000);
    } else {
      if (timerRef.current) {
        clearInterval(timerRef.current);
        timerRef.current = null;
      }
      setTimeLeft(null);
    }

    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current);
      }
    };
  }, [verifyToken]);

  // Timer tugaganda token expired
  useEffect(() => {
    if (timeLeft === 0 && verifyToken) {
      setVerifyToken(null);
      setNewPassword('');
      setConfirmPassword('');
      setErrors({});
      toast.error(
        'Vaqt tugadi',
        'Token muddati tugadi. Qayta parolni tasdiqlang.'
      );
    }
  }, [timeLeft, verifyToken, toast]);

  // Reset form when dialog closes
  const handleOpenChange = useCallback(
    (newOpen: boolean) => {
      if (!newOpen) {
        if (timerRef.current) {
          clearInterval(timerRef.current);
          timerRef.current = null;
        }
        setCurrentPassword('');
        setNewPassword('');
        setConfirmPassword('');
        setVerifyToken(null);
        setTimeLeft(null);
        setErrors({});
        setShowCurrentPassword(false);
        setShowNewPassword(false);
        setShowConfirmPassword(false);
      }
      onOpenChange(newOpen);
    },
    [onOpenChange]
  );

  // Password validation
  const validatePassword = useCallback((password: string): string[] => {
    const errors: string[] = [];
    if (password.length < 8) {
      errors.push('Kamida 8 ta belgi');
    }
    // if (!/[a-z]/.test(password)) {
    //   errors.push('Katta va kichik harflar');
    // }
    // if (!/[A-Z]/.test(password)) {
    //   errors.push('Katta va kichik harflar');
    // }
    // if (!/[0-9]/.test(password)) {
    //   errors.push('Kamida 1 ta raqam');
    // }
    // if (!/[!@#$%^&*]/.test(password)) {
    //   errors.push('Kamida 1 ta maxsus belgi (!@#$%^&*)');
    // }
    return errors;
  }, []);

  // Verify current password
  const handleVerifyPassword = useCallback(async () => {
    if (!currentPassword.trim()) {
      setErrors({ currentPassword: 'Ҳозирги парол киритиш шарт' });
      return;
    }

    setLoading(true);
    setErrors({});
    try {
      const response = await authApi.verifyPassword({
        password: currentPassword,
      });
      setVerifyToken(response.data.token);
      setErrors({});
    } catch (error: any) {
      const errorMessage = error.response?.data?.message || "Парол туғри эмас";
      setErrors({ currentPassword: errorMessage });
      toast.error('Хатолик', errorMessage);
    } finally {
      setLoading(false);
    }
  }, [currentPassword, toast]);

  // Change password
  const handleChangePassword = useCallback(async () => {
    const newErrors: Record<string, string> = {};

    if (!newPassword.trim()) {
      newErrors.newPassword = 'Янги парол киритиш шарт';
    } else {
      const validationErrors = validatePassword(newPassword);
      if (validationErrors.length > 0) {
        newErrors.newPassword = 'Парол талабларига жавоб бермайди';
      }
    }

    if (!confirmPassword.trim()) {
      newErrors.confirmPassword = 'Паролни тасдиқлаш шарт';
    } else if (newPassword !== confirmPassword) {
      newErrors.confirmPassword = 'Пароллар мос келмайди';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      return;
    }

    if (!verifyToken) {
      toast.error('Хатолик', 'Тасдиқлаш токени топилмади');
      return;
    }

    setLoading(true);
    setErrors({});
    try {
      await authApi.changePassword({
        token: verifyToken,
        password: newPassword,
      });
      toast.success('Муваффақиятли', "Парол муваффақиятли таҳрирланды");
      handleOpenChange(false);
    } catch (error: any) {
      const errorMessage =
        error.response?.data?.message || "Парол таҳрирлашда хатолик";
      toast.error('Хатолик', errorMessage);
      setErrors({ submit: errorMessage });
    } finally {
      setLoading(false);
    }
  }, [
    newPassword,
    confirmPassword,
    verifyToken,
    validatePassword,
    toast,
    handleOpenChange,
  ]);

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Паролни таҳрирлаш</DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Token expiration timer */}
          {timeLeft !== null && (
            <div className="flex items-center justify-end">
              <span
                className={`text-xs font-mono ${
                  timeLeft < 60 ? 'text-red-600' : 'text-gray-500'
                }`}
              >
                {Math.floor(timeLeft / 60)}:
                {(timeLeft % 60).toString().padStart(2, '0')}
              </span>
            </div>
          )}

          {/* Current password */}
          <div className="space-y-2">
            <Label htmlFor="currentPassword">
              Ҳозирги парол <span className="text-red-500">*</span>
            </Label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Input
                  id="currentPassword"
                  type={showCurrentPassword ? 'text' : 'password'}
                  placeholder="Ҳозирги паролни киритинг"
                  value={currentPassword}
                  onChange={(e) => {
                    setCurrentPassword(e.target.value);
                    if (errors.currentPassword) {
                      setErrors((prev) => {
                        const newErrors = { ...prev };
                        delete newErrors.currentPassword;
                        return newErrors;
                      });
                    }
                  }}
                  className={
                    errors.currentPassword ? 'border-red-500 pr-10' : 'pr-10'
                  }
                  disabled={loading || !!verifyToken}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrentPassword(!showCurrentPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  disabled={loading || !!verifyToken}
                >
                  {showCurrentPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
              <Button
                type="button"
                onClick={handleVerifyPassword}
                disabled={loading || !!verifyToken || !currentPassword.trim()}
                className="bg-[#635bff] hover:bg-[#7200e0] text-white whitespace-nowrap"
              >
                {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Текшириш
              </Button>
            </div>
            {errors.currentPassword && (
              <p className="text-sm text-red-500">{errors.currentPassword}</p>
            )}
          </div>

          {/* New password */}
          <div className="space-y-2">
            <Label htmlFor="newPassword">
              Янги парол <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <Input
                id="newPassword"
                type={showNewPassword ? 'text' : 'password'}
                placeholder="Янги паролни киритинг"
                value={newPassword}
                onChange={(e) => {
                  const value = e.target.value;
                  setNewPassword(value);
                  if (errors.newPassword) {
                    setErrors((prev) => {
                      const newErrors = { ...prev };
                      delete newErrors.newPassword;
                      return newErrors;
                    });
                  }
                  // newPassword o'zgarganda confirmPassword ni ham tekshirish
                  if (confirmPassword) {
                    if (value && confirmPassword && value !== confirmPassword) {
                      setErrors((prev) => ({
                        ...prev,
                        confirmPassword: 'Пароллар мос келмайди',
                      }));
                    } else {
                      setErrors((prev) => {
                        const newErrors = { ...prev };
                        delete newErrors.confirmPassword;
                        return newErrors;
                      });
                    }
                  }
                }}
                className={
                  errors.newPassword ? 'border-red-500 pr-10' : 'pr-10'
                }
                disabled={loading || !verifyToken}
              />
              <button
                type="button"
                onClick={() => setShowNewPassword(!showNewPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                disabled={loading || !verifyToken}
              >
                {showNewPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.newPassword && (
              <p className="text-sm text-red-500">{errors.newPassword}</p>
            )}
          </div>

          {/* Confirm password */}
          <div className="space-y-2">
            <Label htmlFor="confirmPassword">
              Янги паролни тасдиқланг <span className="text-red-500">*</span>
            </Label>
            <div className="relative">
              <Input
                id="confirmPassword"
                type={showConfirmPassword ? 'text' : 'password'}
                placeholder="Янги паролни такрорланг"
                value={confirmPassword}
                onChange={(e) => {
                  const value = e.target.value;
                  setConfirmPassword(value);
                  // Real-time validatsiya
                  if (value && newPassword && value !== newPassword) {
                    setErrors((prev) => ({
                      ...prev,
                      confirmPassword: 'Пароллар мос келмайди',
                    }));
                  } else {
                    setErrors((prev) => {
                      const newErrors = { ...prev };
                      delete newErrors.confirmPassword;
                      return newErrors;
                    });
                  }
                }}
                className={
                  errors.confirmPassword ? 'border-red-500 pr-10' : 'pr-10'
                }
                disabled={loading || !verifyToken}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                disabled={loading || !verifyToken}
              >
                {showConfirmPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            {errors.confirmPassword && (
              <p className="text-sm text-red-500">{errors.confirmPassword}</p>
            )}
          </div>

          {/* Password requirements */}
          {verifyToken && (
            <div className="bg-blue-50 border border-blue-200 rounded-md p-3 space-y-1">
              <p className="text-sm font-medium text-blue-900">
                Парол талаблари:
              </p>
              <ul className="text-xs text-blue-800 space-y-0.5">
                <li className={newPassword.length >= 8 ? 'text-green-600' : ''}>
                  {newPassword.length >= 8 ? '✓' : '•'} Минимал 8 та белги
                </li>
              </ul>
            </div>
          )}

          {errors.submit && (
            <p className="text-sm text-red-500">{errors.submit}</p>
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => {
              if (verifyToken) {
                setVerifyToken(null);
                setNewPassword('');
                setConfirmPassword('');
                setErrors({});
              } else {
                handleOpenChange(false);
              }
            }}
            disabled={loading}
          >
            {verifyToken ? 'Орқага' : 'Бекор қилиш'}
          </Button>
          {verifyToken && (
            <Button
              type="button"
              onClick={handleChangePassword}
              disabled={
                loading ||
                !newPassword.trim() ||
                !confirmPassword.trim() ||
                newPassword !== confirmPassword ||
                newPassword.length < 8
              }
              className="bg-[#635bff] hover:bg-[#7200e0] text-white"
            >
              {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Таҳрирлаш
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
