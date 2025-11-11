# 1. Build bosqichi
FROM node:20-alpine AS build

WORKDIR /app

# dependencieslarni o‘rnatish
COPY package*.json ./
RUN npm install

# qolgan fayllarni konteynerga nusxalash
COPY . .

# React build
RUN npm run build

# 2. Nginx orqali serve bosqichi
FROM nginx:stable-alpine

# Nginx konfiguratsiyasini konteyner ichiga nusxalash
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Build qilingan fayllarni nginx static papkasiga nusxalash
COPY --from=build /app/dist-dev /usr/share/nginx/html

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]
