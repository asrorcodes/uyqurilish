# GitLab Runner Muammolarni Hal Qilish

## Muammo
Job `pending` holatida qolmoqda, tag'lar ishlamayapti.

## Yechim 1: Runner'ni Tekshirish

Server'da quyidagi buyruqlarni bajaring:

```bash
# 1. Runner'lar holatini ko'rish
sudo gitlab-runner list

# 2. Runner'lar ishlayotganini tekshirish
sudo gitlab-runner status

# 3. Runner'lar log'larini ko'rish
sudo gitlab-runner --debug run
```

## Yechim 2: config.toml ni To'g'ri Sozlash

```bash
# 1. config.toml ni ko'rish
sudo cat /etc/gitlab-runner/config.toml

# 2. config.toml ni tahrirlash
sudo nano /etc/gitlab-runner/config.toml
```

`frontend-runner` uchun quyidagicha bo'lishi kerak:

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
  tags = ["asror", "frontend", "frontend-runner", "docker"]
  run_untagged = true  # ⭐ MUHIM: Bu true bo'lishi kerak!
  locked = false
```

**Muhim o'zgarishlar:**
- `run_untagged = true` - tag'siz job'larni ham qabul qilish
- `tags = ["asror", "frontend", "frontend-runner", "docker"]` - barcha tag'lar
- `privileged = true` - Docker-in-Docker uchun kerak

Keyin:

```bash
# 3. GitLab Runner'ni qayta yuklash
sudo gitlab-runner restart

# 4. Tekshirish
sudo gitlab-runner list
sudo gitlab-runner verify
```

## Yechim 3: GitLab Web Interface orqali

1. GitLab → Settings → CI/CD → Runners
2. Runner'ni toping (`#50697599 (xg1_-8bg)`)
3. Edit (pencil icon) ni bosing
4. **"Run untagged jobs"** checkbox'ni belgilang ⭐
5. Tags bo'limida `asror`, `frontend`, `frontend-runner` tag'larini qo'shing
6. Save changes

## Yechim 4: Runner'ni Qayta Ishga Tushirish

```bash
# Runner'ni to'xtatish
sudo gitlab-runner stop

# Runner'ni qayta ishga tushirish
sudo gitlab-runner start

# Yoki qayta yuklash
sudo gitlab-runner restart
```

## Yechim 5: Runner'ni Qayta Register Qilish

Agar yuqoridagi usullar ishlamasa:

```bash
# 1. Eski runner'ni o'chirish
sudo gitlab-runner unregister \
  --name "frontend-runner" \
  --token "glrt-xg1_-8bgnl__h4z78rOIsm86MQpwOjE4djhpYwp0OjMKdTpnOXhhdBg.01.1j1hl7bbz"

# 2. GitLab'dan yangi registration token oling:
# Settings → CI/CD → Runners → Expand → "Set up a specific runner manually"

# 3. Yangi runner'ni register qilish
sudo gitlab-runner register \
  --non-interactive \
  --url "https://gitlab.com/" \
  --registration-token "YOUR_NEW_REGISTRATION_TOKEN" \
  --executor "docker" \
  --docker-image "docker:27-dind" \
  --docker-privileged \
  --description "frontend-runner" \
  --tag-list "asror,frontend,frontend-runner,docker" \
  --run-untagged="true" \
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

## Eng Oson Yechim ⭐

**GitLab Web Interface orqali:**
1. Settings → CI/CD → Runners
2. Runner'ni toping va Edit ni bosing
3. **"Run untagged jobs"** checkbox'ni belgilang
4. Save changes

Bu eng oson va tez usul!

