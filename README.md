# 한 번만: GitHub Secrets에 값을 넣으면 main push → 자동 배포됩니다.
#
# Vercel (Settings → Environment Variables 아님. GitHub repo Secrets)
#   VERCEL_TOKEN       https://vercel.com/account/tokens
#   VERCEL_ORG_ID      `npx vercel link` 후 .vercel/project.json 의 orgId
#   VERCEL_PROJECT_ID  같은 파일의 projectId
#
# 또는 Vercel Dashboard → Add New Project → GitHub 저장소 KoGESmart Import
# (이 경우 Actions 없이도 push만으로 배포됩니다. Root Directory = .)
#
# API 주소:
#   Vercel Project → Settings → Environment Variables
#   VITE_API_URL = https://<HF_USER>-kogesmart.hf.space

# KoGES Frontend (Vercel)

GitHub: https://github.com/sxungm12n/KoGESmart  
API 저장소: https://github.com/sxungm12n/KoGESmart-api

React + Vite UI. 검색 API는 Hugging Face Spaces 백엔드를 호출합니다.

## 자동 배포 (GitHub push → Vercel)

**방법 A — Vercel이 GitHub를 직접 연동 (권장)**  
1. https://vercel.com/new → Import `sxungm12n/KoGESmart`  
2. Root Directory: `.` (비워도 됨)  
3. Environment Variable: `VITE_API_URL` = HF Space URL  
4. Deploy 이후 **main push마다 자동 배포**

**방법 B — GitHub Actions** (`.github/workflows/deploy-vercel.yml`)  
Repo → Settings → Secrets and variables → Actions 에 아래 3개 추가:

| Secret | 얻는 곳 |
|--------|---------|
| `VERCEL_TOKEN` | https://vercel.com/account/tokens |
| `VERCEL_ORG_ID` | `npx vercel link` → `.vercel/project.json` orgId |
| `VERCEL_PROJECT_ID` | 같은 파일 projectId |

## 로컬

```bash
cp .env.example .env.local
npm ci
npm run dev
```
