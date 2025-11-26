# GitLab Runner Sozlash Yo'riqnomasi

## Muammo
Job `pending` holatida qolmoqda, chunki `frontend` tag'li runner topilmayapti.

## Yechim

### 1-variant: config.toml ni to'g'ridan-to'g'ri o'zgartirish

```bash
# config.toml ni ko'rish
sudo cat /etc/gitlab-runner/config.toml

# frontend-runner uchun tag qo'shish
sudo nano /etc/gitlab-runner/config.toml
```

`config.toml` da `frontend-runner` uchun quyidagicha bo'lishi kerak:

```toml
[[runners]]
  name = "frontend-runner"
  url = "https://gitlab.com/"
  token = "glrt-xg1_-8bgnl__h4z78rOIsm86MQpwOjE4djhpYwp0OjMKdTpnOXhhdBg.01.1j1hl7bbz"
  executor = "docker"
  [runners.docker]
    image = "node:20-alpine"
  [runners.custom_build_dir]
  tags = ["frontend", "frontend-runner", "docker"]
  run_untagged = true
  locked = false
```

Keyin:
```bash
# GitLab Runner'ni qayta yuklash
sudo gitlab-runner restart
```

### 2-variant: Runner'ni qayta register qilish (eski runner'ni o'chirib)

```bash
# Eski runner'ni o'chirish (token bilan)
sudo gitlab-runner unregister --name "frontend-runner" --token "glrt-xg1_-8bgnl__h4z78rOIsm86MQpwOjE4djhpYwp0OjMKdTpnOXhhdBg.01.1j1hl7bbz"

# Yangi runner'ni register qilish
sudo gitlab-runner register \
  --non-interactive \
  --url "https://gitlab.com/" \
  --registration-token "YOUR_PROJECT_REGISTRATION_TOKEN" \
  --executor "docker" \
  --docker-image "docker:27-dind" \
  --description "frontend-runner" \
  --tag-list "frontend,frontend-runner,docker" \
  --run-untagged="true" \
  --locked="false"
```

**Eslatma:** `YOUR_PROJECT_REGISTRATION_TOKEN` o'rniga GitLab project Settings → CI/CD → Runners bo'limidan olingan token'ni qo'ying.

### 3-variant: Frontend runner'ni o'chirib, yangi qilish

```bash
# Eski frontend runner'ni o'chirish (shell executor)
sudo gitlab-runner unregister --name "frontend" --token "glrt-HO_3JU68g2_hHbXZkbBKxm86MQpwOjE4djhpYwp0OjMKdTpkNTZichg.01.1j1sowkc3"

# frontend-runner ni frontend tag'i bilan sozlash
sudo nano /etc/gitlab-runner/config.toml
```

## Tekshirish

```bash
# Runner'lar holatini ko'rish
sudo gitlab-runner list

# Runner'lar ishlayotganini tekshirish
sudo gitlab-runner status

# Runner'lar log'larini ko'rish
sudo gitlab-runner --debug run
```

## Eng oson yechim

Agar `frontend-runner` allaqachon ishlayotgan bo'lsa, faqat `config.toml` da tag qo'shish kifoya:

```bash
sudo nano /etc/gitlab-ci.yml/config.toml
```

`frontend-runner` uchun `tags = ["frontend", "frontend-runner", "docker"]` qo'shing va saqlang.

Keyin:
```bash
sudo gitlab-runner restart
```

