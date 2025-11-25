# Build stage
FROM node:20-alpine AS builder
WORKDIR /app

# Copy package files
COPY package*.json ./

# Install dependencies
RUN npm ci --only=production=false

# Copy source code
COPY . .

# Build argument for mode (production, development, test)
# CI/CD'da VITE_ENV yuboriladi, lekin biz BUILD_MODE ni qabul qilamiz
ARG BUILD_MODE=production
ARG VITE_ENV=production
ENV BUILD_MODE=${VITE_ENV:-$BUILD_MODE}

# Build the application
# Vite mode'ga qarab build qilish
RUN if [ "$BUILD_MODE" = "test" ]; then \
      npm run build:test; \
    elif [ "$BUILD_MODE" = "development" ]; then \
      npm run build:dev; \
    else \
      npm run build; \
    fi

# Copy built files to a common dist folder based on build mode
RUN if [ "$BUILD_MODE" = "test" ]; then \
      cp -r /app/dist-test /app/dist; \
    else \
      cp -r /app/dist-dev /app/dist; \
    fi

# Run stage
FROM nginx:alpine

# Copy built files from builder (always from /app/dist)
COPY --from=builder /app/dist /usr/share/nginx/html

# Copy nginx configuration for SPA routing
# nginx.conf faylini ishlatish (agar mavjud bo'lsa)
COPY nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
