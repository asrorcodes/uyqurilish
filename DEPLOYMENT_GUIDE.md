# 🚀 Deployment Qo'llanmasi

## 📋 Umumiy Ma'lumot

Loyiha 3 ta muhitda ishlaydi:
- **Development** (`dev` branch) → Port 5174
- **Test** (`test` branch) → Port 5175
- **Production** (`main` branch) → Port 80

Har bir branch'ga push qilgandan keyin, GitLab CI/CD avtomatik ravishda:
1. ✅ Application build qiladi
2. ✅ Docker image yaratadi
3. ✅ Container'ni deploy qiladi
4. ✅ Health check qiladi

---

## 🎯 Tez Boshlash

### Development Branch'ga Deploy

```bash
# 1. Dev branch'ga o'tish
git checkout dev

# 2. O'zgarishlarni commit qilish
git add .
git commit -m "feat: yangi o'zgarishlar"

# 3. Push qilish (avtomatik deploy)
git push origin dev
```

**URL:** `http://your-server-ip:5174` 🚀

### Test Branch'ga Deploy

```bash
# 1. Test branch'ga o'tish
git checkout test

# 2. Dev branch'dan o'zgarishlarni olish (agar kerak bo'lsa)
git merge dev

# 3. Push qilish (avtomatik deploy)
git push origin test
```

**URL:** `http://your-server-ip:5175` 🚀

### Production Branch'ga Deploy

```bash
# 1. Main branch'ga o'tish
git checkout main

# 2. Test branch'dan o'zgarishlarni olish (tavsiya etiladi)
git merge test

# 3. Push qilish
git push origin main

# 4. GitLab'da manual deploy qilish
# Project → CI/CD → Pipelines → build_and_deploy_prod → Play button
```

**URL:** `https://your-domain.com` yoki `http://your-server-ip:80` 🚀

---

## 📖 Batafsil Qo'llanma

### 1️⃣ Development Branch'ga Deploy

#### 1.1. Branch'ga O'tish

```bash
# Hozirgi branch'ni ko'rish
git branch

# Dev branch'ga o'tish
git checkout dev

# Yoki yangi branch yaratish
git checkout -b dev
```

#### 1.2. O'zgarishlarni Qo'shish

```bash
# O'zgarishlarni ko'rish
git status

# Barcha o'zgarishlarni qo'shish
git add .

# Yoki faqat ma'lum fayllarni
git add src/features/example/Example.tsx
```

#### 1.3. Commit Qilish

```bash
# Commit qilish
git commit -m "feat: yangi feature qo'shildi"
# yoki
git commit -m "fix: bug tuzatildi"
# yoki
git commit -m "refactor: kod refaktor qilindi"
```

#### 1.4. Push Qilish va Deploy

```bash
# Remote'ga push qilish
git push origin dev

# Yoki birinchi marta push qilayotgan bo'lsangiz
git push -u origin dev
```

**Natija:**
- ✅ GitLab CI/CD avtomatik ishlaydi
- ✅ `build_dev` job build qiladi
- ✅ `deploy_dev` job deploy qiladi
- ✅ Container `erp-frontend-dev` nomi bilan ishga tushadi
- ✅ Port 5174 da mavjud bo'ladi

**Tekshirish:**
```bash
# Container ishlayotganini tekshirish
docker ps | grep erp-frontend-dev

# Log'larni ko'rish
docker logs erp-frontend-dev

# Browser'da ochish
# http://your-server-ip:5174
```

---

### 2️⃣ Test Branch'ga Deploy

#### 2.1. Test Branch'ni Yaratish (Agar Yo'q Bo'lsa)

```bash
# Test branch'ni yaratish
git checkout -b test

# Yoki mavjud test branch'ga o'tish
git checkout test
```

#### 2.2. Dev Branch'dan O'zgarishlarni Olish

```bash
# Test branch'ga o'tish
git checkout test

# Dev branch'dan merge qilish
git merge dev

# Yoki faqat oxirgi commit'larni olish
git cherry-pick <commit-hash>
```

#### 2.3. Push Qilish va Deploy

```bash
# Remote'ga push qilish
git push origin test
```

**Natija:**
- ✅ GitLab CI/CD avtomatik ishlaydi
- ✅ `build_test` job build qiladi
- ✅ `deploy_test` job deploy qiladi
- ✅ Container `erp-frontend-test` nomi bilan ishga tushadi
- ✅ Port 5175 da mavjud bo'ladi

**Tekshirish:**
```bash
# Container ishlayotganini tekshirish
docker ps | grep erp-frontend-test

# Log'larni ko'rish
docker logs erp-frontend-test

# Browser'da ochish
# http://your-server-ip:5175
```

---

### 3️⃣ Production Branch'ga Deploy

#### 3.1. Main Branch'ga O'tish

```bash
# Main branch'ga o'tish
git checkout main

# Eng so'nggi o'zgarishlarni olish
git pull origin main
```

#### 3.2. Test Branch'dan Merge Qilish

```bash
# Test branch'dan merge qilish (tavsiya etiladi)
git merge test

# Yoki to'g'ridan-to'g'ri o'zgarishlar (ehtiyotkorlik bilan!)
git add .
git commit -m "feat: production'ga yangi o'zgarishlar"
```

#### 3.3. Push Qilish

```bash
# Remote'ga push qilish
git push origin main
```

#### 3.4. Manual Deploy

Production deploy **manual** - GitLab'da qo'lda ishga tushirish kerak:

1. **GitLab'ga kirish:**
   - Project → CI/CD → Pipelines

2. **Pipeline'ni topish:**
   - Eng so'nggi pipeline'ni toping (main branch uchun)

3. **Deploy Job'ni ishga tushirish:**
   - `build_and_deploy_prod` job'ni toping
   - **Play** button'ni bosing

**Natija:**
- ✅ `build_prod` job build qiladi
- ✅ `deploy_prod` job deploy qiladi (manual)
- ✅ Container `erp-frontend-prod` nomi bilan ishga tushadi
- ✅ Port 80 da mavjud bo'ladi

**Tekshirish:**
```bash
# Container ishlayotganini tekshirish
docker ps | grep erp-frontend-prod

# Log'larni ko'rish
docker logs erp-frontend-prod

# Browser'da ochish
# https://your-domain.com yoki http://your-server-ip:80
```

---

## 🔄 Tavsiya Etilgan Workflow

### Standart Workflow:

```
1. Feature Branch → Development
   ├─ git checkout -b feature/new-feature
   ├─ # ... ishlash ...
   ├─ git checkout dev
   ├─ git merge feature/new-feature
   └─ git push origin dev
      → Avtomatik deploy (port 5174)

2. Development → Test
   ├─ git checkout test
   ├─ git merge dev
   └─ git push origin test
      → Avtomatik deploy (port 5175)

3. Test → Production (Manual)
   ├─ git checkout main
   ├─ git merge test
   ├─ git push origin main
   └─ GitLab'da manual deploy
      → Deploy (port 80)
```

### Tezkor Workflow (Agar Test Kerak Emas):

```
1. Development → Production
   ├─ git checkout main
   ├─ git merge dev
   ├─ git push origin main
   └─ GitLab'da manual deploy
      → Deploy (port 80)
```

---

## 🛠️ Foydali Buyruqlar

### Branch'lar Holatini Ko'rish

```bash
# Barcha branch'larni ko'rish
git branch -a

# Remote branch'larni ko'rish
git branch -r

# Branch'lar orasidagi farqni ko'rish
git diff dev test
git diff test main

# Branch'lar tarixini ko'rish
git log --oneline --graph --all
```

### Container'lar Holatini Tekshirish

```bash
# Barcha container'larni ko'rish
docker ps -a

# Faqat erp-frontend container'larini ko'rish
docker ps -a | grep erp-frontend

# Container log'larini ko'rish
docker logs erp-frontend-dev
docker logs erp-frontend-test
docker logs erp-frontend-prod

# Real-time log'larni ko'rish
docker logs -f erp-frontend-dev
```

### Container'larni Boshqarish

```bash
# Container'ni qayta ishga tushirish
docker restart erp-frontend-dev
docker restart erp-frontend-test
docker restart erp-frontend-prod

# Container'ni to'xtatish
docker stop erp-frontend-dev

# Container'ni o'chirish
docker rm erp-frontend-dev

# Container va image'ni birga o'chirish
docker rm -f erp-frontend-dev
docker rmi erp-frontend:dev-latest
```

### Image'larni Tekshirish

```bash
# Barcha image'larni ko'rish
docker images

# Faqat erp-frontend image'larini ko'rish
docker images | grep erp-frontend

# Image'ni o'chirish
docker rmi erp-frontend:dev-latest
```

---

## 🐛 Muammolarni Hal Qilish

### Pipeline Ishlamayapti

```bash
# Branch'ni tekshirish
git branch

# Remote'ga push qilinganini tekshirish
git log origin/dev
git log origin/test
git log origin/main

# GitLab'da pipeline'ni ko'rish
# Project → CI/CD → Pipelines
```

**Yechim:**
- GitLab'da pipeline'ni tekshiring
- Job log'larini ko'rib chiqing
- Runner'ning ishlayotganini tekshiring

### Container Ishlamayapti

```bash
# Container holatini tekshirish
docker ps -a | grep erp-frontend-dev

# Container log'larini ko'rish
docker logs erp-frontend-dev

# Container'ni qayta ishga tushirish
docker restart erp-frontend-dev
```

**Yechim:**
- Container log'larini tekshiring
- Port bandligini tekshiring
- Image'ning to'g'ri build qilinganini tekshiring

### Port Band

```bash
# Port'ni ishlatayotgan process'ni topish
sudo lsof -i :5174
sudo lsof -i :5175
sudo lsof -i :80

# Process'ni to'xtatish
sudo kill -9 <PID>

# Yoki container'ni to'xtatish
docker stop erp-frontend-dev
```

### Build Xatosi

```bash
# Build log'larini ko'rish
# GitLab → CI/CD → Pipelines → Job → Logs

# Local'da build qilib tekshirish
npm run build:dev
npm run build:test
npm run build
```

### Deploy Xatosi

```bash
# Container log'larini ko'rish
docker logs erp-frontend-dev

# Container'ni qayta ishga tushirish
docker restart erp-frontend-dev

# Image'ni qayta build qilish
# GitLab'da pipeline'ni qayta ishga tushirish
```

---

## 📊 Pipeline Status

### GitLab'da Pipeline'ni Ko'rish

1. **Project** → **CI/CD** → **Pipelines**
   - Barcha pipeline'larni ko'rish
   - Pipeline holatini tekshirish

2. **Project** → **CI/CD** → **Jobs**
   - Barcha job'larni ko'rish
   - Job holatini tekshirish
   - Job log'larini ko'rish

3. **Project** → **CI/CD** → **Runners**
   - Runner holatini tekshirish
   - Runner'ning ishlayotganini tekshirish

### Pipeline Job'lari

- **`build_dev`** - Development build
- **`deploy_dev`** - Development deploy
- **`build_test`** - Test build
- **`deploy_test`** - Test deploy
- **`build_prod`** - Production build
- **`deploy_prod`** - Production deploy (manual)

---

## ✅ Deploy Qilingandan Keyin Tekshirish

### 1. Container Ishlayotganini Tekshirish

```bash
# Development
docker ps | grep erp-frontend-dev

# Test
docker ps | grep erp-frontend-test

# Production
docker ps | grep erp-frontend-prod
```

### 2. URL'ni Tekshirish

```bash
# Development
curl http://your-server-ip:5174

# Test
curl http://your-server-ip:5175

# Production
curl http://your-server-ip:80
# yoki
curl https://your-domain.com
```

### 3. Log'larni Ko'rish

```bash
# Development
docker logs erp-frontend-dev

# Test
docker logs erp-frontend-test

# Production
docker logs erp-frontend-prod
```

### 4. Browser'da Tekshirish

- **Development:** `http://your-server-ip:5174`
- **Test:** `http://your-server-ip:5175`
- **Production:** `https://your-domain.com` yoki `http://your-server-ip:80`

---

## 🎯 Tez Reference

### Development Deploy

```bash
git checkout dev
git add .
git commit -m "feat: yangi o'zgarishlar"
git push origin dev
# → http://your-server-ip:5174
```

### Test Deploy

```bash
git checkout test
git merge dev
git push origin test
# → http://your-server-ip:5175
```

### Production Deploy

```bash
git checkout main
git merge test
git push origin main
# GitLab'da manual deploy
# → https://your-domain.com
```

---

## 📝 Eslatmalar

1. **Production deploy manual** - GitLab'da qo'lda ishga tushirish kerak
2. **Test branch'ga deploy qilishdan oldin** - Development'da test qiling
3. **Production'ga deploy qilishdan oldin** - Test'da test qiling
4. **Container log'larini** - Muammo bo'lsa, log'larni tekshiring
5. **Pipeline status'ni** - GitLab'da doim tekshiring

---

## 🔗 Foydali Linklar

- **GitLab Project:** `https://gitlab.com/crm-tech-soft/erp-frontend`
- **CI/CD Pipelines:** `https://gitlab.com/crm-tech-soft/erp-frontend/-/pipelines`
- **CI/CD Jobs:** `https://gitlab.com/crm-tech-soft/erp-frontend/-/jobs`

---

**Muvaffaqiyatli deploy! 🚀**
