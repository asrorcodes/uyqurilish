# ========================
# 1-BOSQICH: Build (Node.js)
# ========================
FROM node:20-alpine AS builder

# Ishchi papka
WORKDIR /app

# package.json va package-lock.json ni nusxalash (cache uchun)
# package-lock.json aniq ko'rsatilgan, chunki npm ci uchun kerak
COPY package.json package-lock.json* ./

# Barcha dependency'larni o'rnatish (devDependencies ham kerak, chunki build qilamiz)
# package-lock.json mavjud bo'lsa npm ci, aks holda npm install
RUN if [ -f package-lock.json ]; then \
      npm ci; \
    else \
      echo "Warning: package-lock.json not found, using npm install"; \
      npm install; \
    fi

# Butun loyihani nusxalash
COPY . .

# CI/CD orqali keladigan argumentlar
ARG BUILD_MODE=production
ARG VITE_ENV=production

# Muhit o‘zgaruvchilari (Vite .env fayllarini to‘g‘ri o‘qishi uchun)
ENV VITE_ENV=${VITE_ENV}
ENV NODE_ENV=production

# To'g'ri build komandasini tanlash
RUN echo "Building in mode: $BUILD_MODE" && \
    if [ "$BUILD_MODE" = "development" ]; then \
      npm run build:dev && \
      ls -la /app/dist-dev || (echo "Build failed! dist-dev not found!" && exit 1); \
    elif [ "$BUILD_MODE" = "test" ]; then \
      npm run build:test && \
      ls -la /app/dist-test || (echo "Build failed! dist-test not found!" && exit 1); \
    else \
      npm run build && \
      ls -la /app/dist || (echo "Build failed! dist not found!" && exit 1); \
    fi

# Build output papkasini umumiy /app/dist ga ko'chirish
RUN if [ "$BUILD_MODE" = "development" ]; then \
      cp -r /app/dist-dev /app/dist && \
      echo "Copied dist-dev to dist"; \
    elif [ "$BUILD_MODE" = "test" ]; then \
      cp -r /app/dist-test /app/dist && \
      echo "Copied dist-test to dist"; \
    else \
      echo "Production build already in /app/dist"; \
    fi && \
    ls -la /app/dist || (echo "Final dist directory not found!" && exit 1)

# ========================
# 2-BOSQICH: Production (Nginx – juda kichik image: ~25-35 MB)
# ========================
FROM nginx:alpine

# Build natijasini nginx papkasiga ko'chirish
# Har qanday holatda ham /app/dist dan nusxalanadi
COPY --from=builder /app/dist /usr/share/nginx/html

# SPA routing uchun custom nginx config (React Router ishlaydi!)
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Port
EXPOSE 80

# Nginx’ni foreground’da ishga tushirish
CMD ["nginx", "-g", "daemon off;"]