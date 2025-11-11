# Dockerfile
# 1. Build bosqichi
FROM node:20-alpine AS build

WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm run build

# 2. Nginx orqali serve bosqichi
FROM nginx:stable-alpine

# React (SPA) routing uchun nginx konfiguratsiyasi
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Build qilingan fayllarni nginx static papkasiga nusxalash
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]