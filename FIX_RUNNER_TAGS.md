# GitLab Runner Tag'larni Tuzatish

## Muammo
Runner'da faqat `asror` tag'i bor, lekin job `frontend` va `frontend-runner` tag'larini qidirayapti.

## Yechim 1: GitLab Web Interface (ENG OSON) ⭐

1. GitLab'da project'ingizga kiring
2. **Settings** → **CI/CD** → **Runners** ga o'ting
3. Runner'ni toping (`#50697599 (xg1_-8bg)`)
4. **Edit** (pencil icon) ni bosing
5. **Tags** bo'limida:
   - `asror` tag'ini o'chiring (agar kerak bo'lmasa)
   - `frontend` tag'ini qo'shing
   - `frontend-runner` tag'ini qo'shing
   - `docker` tag'ini qo'shing (ixtiyoriy)
6. **Save changes** ni bosing

Bu eng oson va xavfsiz usul!

## Yechim 2: config.toml ni To'g'ridan-to'g'ri O'zgartirish

Server'da quyidagi buyruqlarni bajaring:

```bash
# 1. config.toml ni ko'rish
sudo cat /etc/gitlab-runner/config.toml

# 2. config.toml ni tahrirlash
sudo nano /etc/gitlab-runner/config.toml
```

`frontend-runner` uchun quyidagicha o'zgartiring:

```toml
[[runners]]
  name = "frontend-runner"
  url = "https://gitlab.com/"
  token = "glrt-xg1_-8bgnl__h4z78rOIsm86MQpwOjE4djhpYwp0OjMKdTpnOXhhdBg.01.1j1hl7bbz"
  executor = "docker"
  [runners.docker]
    image = "docker:27-dind"
    privileged = true
    volumes = ["/cache"]
  tags = ["frontend", "frontend-runner", "docker"]
  run_untagged = false
  locked = false
```

**Muhim o'zgarishlar:**
- `tags = ["frontend", "frontend-runner", "docker"]` - tag'larni qo'shing
- `privileged = true` - Docker-in-Docker uchun kerak
- `image = "docker:27-dind"` - Docker build uchun
- `run_untagged = false` - faqat tag'langan job'larni ishlatish

Keyin:

```bash
# 3. GitLab Runner'ni qayta yuklash
sudo gitlab-runner restart

# 4. Tekshirish
sudo gitlab-runner list
sudo gitlab-runner verify
```

## Yechim 3: Runner'ni Qayta Register Qilish

Agar yuqoridagi usullar ishlamasa:

```bash
# 1. Eski runner'ni o'chirish (token bilan)
sudo gitlab-runner unregister \
  --name "frontend-runner" \
  --token "glrt-xg1_-8bgnl__h4z78rOIsm86MQpwOjE4djhpYwp0OjMKdTpnOXhhdBg.01.1j1hl7bbz"

# 2. GitLab'dan yangi registration token oling:
# Settings → CI/CD → Runners → Expand → "Set up a specific runner manually"
# Yoki project runner token'ni oling

# 3. Yangi runner'ni register qilish
sudo gitlab-runner register \
  --non-interactive \
  --url "https://gitlab.com/" \
  --registration-token "YOUR_NEW_REGISTRATION_TOKEN" \
  --executor "docker" \
  --docker-image "docker:27-dind" \
  --docker-privileged \
  --description "frontend-runner" \
  --tag-list "frontend,frontend-runner,docker" \
  --run-untagged="false" \
  --locked="false"
```

## Tekshirish

```bash
# Runner'lar holatini ko'rish
sudo gitlab-runner list

# Runner'lar ishlayotganini tekshirish
sudo gitlab-runner status

# Runner'lar log'larini ko'rish (real-time)
sudo gitlab-runner --debug run
```

## Qo'shimcha: .gitlab-ci.yml ni Soddalashtirish

Agar faqat bitta tag ishlatmoqchi bo'lsangiz, `.gitlab-ci.yml` da tag'larni bittaga kamaytirishingiz mumkin:

```yaml
tags:
  - frontend
```

Yoki `run_untagged = true` qilib, tag'larni umuman olib tashlash mumkin (lekin bu barcha job'lar uchun ishlaydi).

## Tavsiya

**Eng oson yechim:** GitLab web interface orqali tag'larni o'zgartirish (Yechim 1). Bu eng xavfsiz va tez usul.

