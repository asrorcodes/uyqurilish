# Deployment Qo'llanmasi

## 📋 Umumiy Ma'lumot

Loyiha 3 ta muhitda ishlaydi:
- **Development** (`dev` branch) → Port 5174
- **Test** (`test` branch) → Port 5175
- **Production** (`main` branch) → Port 80

## 🚀 Test Branch'ga Chiqarish

### 1. Test Branch'ni Yaratish (Agar Yo'q Bo'lsa)

```bash
# Hozirgi branch'ni ko'rish
git branch

# Test branch'ni yaratish va o'tish
git checkout -b test

# Yoki mavjud test branch'ga o'tish
git checkout test
```

### 2. O'zgarishlarni Test Branch'ga O'tkazish

#### Variant A: Dev Branch'dan Test Branch'ga Merge Qilish

```bash
# Test branch'ga o'tish
git checkout test

# Dev branch'dan o'zgarishlarni olish
git merge dev

# Yoki faqat oxirgi commit'larni olish
git cherry-pick <commit-hash>
```

#### Variant B: To'g'ridan-to'g'ri Test Branch'da Ishlash

```bash
# Test branch'ga o'tish
git checkout test

# O'zgarishlarni qilish
# ... kod o'zgarishlari ...

# O'zgarishlarni commit qilish
git add .
git commit -m "feat: test branch'ga yangi o'zgarishlar"
```

### 3. Test Branch'ni Push Qilish

```bash
# Test branch'ni remote'ga push qilish
git push origin test

# Yoki birinchi marta push qilayotgan bo'lsangiz
git push -u origin test
```

### 4. Pipeline Avtomatik Ishlaydi

Test branch'ga push qilgandan keyin, GitLab CI/CD avtomatik ravishda:
1. ✅ Docker image build qiladi (`build:test` mode'da)
2. ✅ Container'ni deploy qiladi (port 5175)
3. ✅ Health check qiladi

**URL:** `http://your-server-ip:5175`

## 📝 Boshqa Branch'lar

### Development Branch'ga Chiqarish

```bash
# Dev branch'ga o'tish
git checkout dev

# O'zgarishlarni commit qilish
git add .
git commit -m "feat: yangi o'zgarishlar"

# Push qilish
git push origin dev
```

**URL:** `http://your-server-ip:5174`

### Production Branch'ga Chiqarish

```bash
# Main branch'ga o'tish
git checkout main

# Test branch'dan merge qilish (tavsiya etiladi)
git merge test

# Yoki to'g'ridan-to'g'ri o'zgarishlar
git add .
git commit -m "feat: production'ga yangi o'zgarishlar"

# Push qilish
git push origin main
```

**Eslatma:** Production deploy **manual** - GitLab'da pipeline'ni qo'lda ishga tushirish kerak!

**URL:** `https://your-domain.com` yoki `http://your-server-ip:80`

## 🔄 Workflow (Ish Oqimi)

### Tavsiya Etilgan Workflow:

```
1. Feature Branch → Development
   git checkout -b feature/new-feature
   # ... ishlash ...
   git checkout dev
   git merge feature/new-feature
   git push origin dev
   → Avtomatik deploy (port 5174)

2. Development → Test
   git checkout test
   git merge dev
   git push origin test
   → Avtomatik deploy (port 5175)

3. Test → Production (Manual)
   git checkout main
   git merge test
   git push origin main
   → GitLab'da manual deploy qilish
   → Deploy (port 80)
```

## 🛠️ Foydali Buyruqlar

### Branch'lar Holatini Ko'rish

```bash
# Barcha branch'larni ko'rish
git branch -a

# Remote branch'larni ko'rish
git branch -r

# Branch'lar orasidagi farqni ko'rish
git diff dev test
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
```

### Container'larni Qayta Ishga Tushirish

```bash
# Container'ni qayta ishga tushirish
docker restart erp-frontend-test

# Container'ni to'xtatish
docker stop erp-frontend-test

# Container'ni o'chirish
docker rm erp-frontend-test
```

## 🐛 Muammolarni Hal Qilish

### Pipeline Ishlamayapti

```bash
# Branch'ni tekshirish
git branch

# Remote'ga push qilinganini tekshirish
git log origin/test

# GitLab'da pipeline'ni ko'rish
# Project → CI/CD → Pipelines
```

### Container Ishlamayapti

```bash
# Container log'larini ko'rish
docker logs erp-frontend-test

# Container'ni qayta ishga tushirish
docker restart erp-frontend-test

# Image'ni tekshirish
docker images | grep erp-frontend
```

### Port Band

```bash
# Port'ni ishlatayotgan process'ni topish
sudo lsof -i :5175

# Process'ni to'xtatish
sudo kill -9 <PID>
```

## 📊 Pipeline Status

GitLab'da pipeline holatini ko'rish:
- **Project** → **CI/CD** → **Pipelines**
- Yoki **Project** → **CI/CD** → **Jobs**

## ✅ Tekshirish

Deploy qilingandan keyin:

1. **Container ishlayotganini tekshirish:**
   ```bash
   docker ps | grep erp-frontend-test
   ```

2. **URL'ni tekshirish:**
   - Browser'da: `http://your-server-ip:5175`
   - Yoki: `curl http://your-server-ip:5175`

3. **Log'larni ko'rish:**
   ```bash
   docker logs erp-frontend-test
   ```

## 🎯 Tez Boshlash

Test branch'ga chiqarish uchun:

```bash
# 1. Test branch'ga o'tish
git checkout test

# 2. Dev branch'dan o'zgarishlarni olish (agar kerak bo'lsa)
git merge dev

# 3. Push qilish
git push origin test

# 4. Pipeline avtomatik ishlaydi!
```

**URL:** `http://your-server-ip:5175` 🚀



