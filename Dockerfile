# 1. Build stage
FROM node:20-alpine AS build

WORKDIR /app

# Dependencies o'rnatish
COPY package*.json ./
RUN npm install

# Qolgan fayllarni nusxalash
COPY . .

# React build
RUN npm run build

# 2. Run stage (nginx o‘rniga Node + vite preview)
FROM node:20-alpine

WORKDIR /app

# build fayllar va package.json ni nusxalash
COPY package*.json ./
RUN npm install --global serve vite
COPY --from=build /app/dist-dev ./dist

# PORT environment
ENV PORT=3000
EXPOSE 3000

# Run vite preview
CMD ["vite", "preview", "--port", "3000", "--host"]
