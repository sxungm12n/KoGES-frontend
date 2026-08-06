# KoGES Frontend (Vercel) — Private

GitHub: https://github.com/sxungm12n/KoGESmart (Private)  
API 저장소: https://github.com/sxungm12n/KoGESmart-api (Private)

React + Vite UI. 검색 API는 Hugging Face **Private** Space를 Vercel 서버리스 프록시로 호출합니다.

## 자동 배포 (GitHub push → Vercel)

**방법 A — Vercel이 GitHub를 직접 연동 (권장)**  
1. https://vercel.com/new → Import `sxungm12n/KoGESmart`  
2. Root Directory: `.`  
3. Environment Variables:
   - `HF_API_URL` = `https://<HF_USER>-<SPACE>.hf.space`
   - `HF_TOKEN` = HF 토큰 (Read 이상)
   - `VITE_API_URL` = **삭제/비움** (동일 출처 `/api` 프록시 사용)
4. Deploy 이후 **main push마다 자동 배포**
5. (권장) Settings → **Deployment Protection** 켜기

**방법 B — GitHub Actions** (`.github/workflows/deploy-vercel.yml`)  
Repo → Settings → Secrets and variables → Actions:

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
