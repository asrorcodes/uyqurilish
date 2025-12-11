import axios, { AxiosError } from 'axios';
import type { InternalAxiosRequestConfig } from 'axios';

export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://84.247.139.7:8081/api/v1',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  const token = localStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Response interceptor
let isRefreshing = false;
let failedQueue: Array<{
  resolve: (value?: any) => void;
  reject: (error?: any) => void;
}> = [];

const processQueue = (
  error: AxiosError | null,
  token: string | null = null
) => {
  failedQueue.forEach((prom) => {
    if (error) {
      prom.reject(error);
    } else {
      prom.resolve(token);
    }
  });

  failedQueue = [];
};

api.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as InternalAxiosRequestConfig & {
      _retry?: boolean;
    };

    // MUHIM: Login endpoint uchun interceptor ishlamasligi kerak
    if (
      originalRequest.url?.includes('/auth') &&
      originalRequest.method === 'post'
    ) {
      return Promise.reject(error);
    }

    // 401 xatosi va retry qilinmagan
    if (error.response?.status === 401 && !originalRequest._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then((token) => {
            if (originalRequest.headers) {
              originalRequest.headers.Authorization = `Bearer ${token}`;
            }
            return api(originalRequest);
          })
          .catch((err) => {
            return Promise.reject(err);
          });
      }

      originalRequest._retry = true;
      isRefreshing = true;

      const authStorage = localStorage.getItem('auth-storage');
      if (!authStorage) {
        isRefreshing = false;
        processQueue(error, null);

        // TUZATILDI: Faqat login sahifasida bo'lmasak redirect qilish
        if (!window.location.pathname.includes('/auth')) {
          localStorage.clear();
          sessionStorage.clear();
          window.location.href = '/auth';
        }
        return Promise.reject(error);
      }

      try {
        const authData = JSON.parse(authStorage);
        const refreshToken = authData?.state?.refreshToken;

        if (!refreshToken) {
          throw new Error('No refresh token');
        }

        const refreshResponse = await axios.post(
          `${
            import.meta.env.VITE_API_URL || 'http://84.247.139.7:8081/api/v1'
          }/auth/tokens`,
          { token: refreshToken },
          {
            headers: {
              'Content-Type': 'application/json',
            },
          }
        );

        const newAccessToken = refreshResponse.data.data.accessToken;
        const newRefreshToken = refreshResponse.data.data.refreshToken;

        localStorage.setItem('token', newAccessToken);

        if (authData?.state) {
          authData.state.accessToken = newAccessToken;
          authData.state.refreshToken = newRefreshToken;
          localStorage.setItem('auth-storage', JSON.stringify(authData));
        }

        if (originalRequest.headers) {
          originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;
        }

        isRefreshing = false;
        processQueue(null, newAccessToken);

        return api(originalRequest);
      } catch (refreshError) {
        isRefreshing = false;
        processQueue(refreshError as AxiosError, null);

        // TUZATILDI: Faqat login sahifasida bo'lmasak redirect qilish
        if (!window.location.pathname.includes('/auth')) {
          localStorage.clear();
          sessionStorage.clear();
          window.location.href = '/auth';
        }

        return Promise.reject(refreshError);
      }
    }

    return Promise.reject(error);
  }
);
