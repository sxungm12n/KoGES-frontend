# KoGES Frontend (Vercel)

GitHub: https://github.com/sxungm12n/KoGESmart  
API 저장소: https://github.com/sxungm12n/KoGESmart-api

React + Vite UI. 검색 API는 Hugging Face Spaces 백엔드를 호출합니다.

## 로컬

```bash
cp .env.example .env.local
# .env.local 의 VITE_API_URL 을 비우면 Vite 프록시 → localhost:1032
npm ci
npm run dev
```

## Vercel 배포

1. GitHub에 **이 `frontend/` 폴더만** 올리거나, 모노레포에서 Vercel Root Directory = `frontend`
2. Environment Variable:
   - `VITE_API_URL` = Hugging Face Space URL (끝 `/` 없이)  
     예: `https://USERNAME-kogesmart.hf.space`
3. Deploy (Framework Preset: Vite, Output: `dist`)

`vercel.json`에 SPA 라우팅 rewrite가 포함되어 있습니다.

## 환경 변수

| 변수 | 설명 |
|------|------|
| `VITE_API_URL` | 백엔드 origin. 비우면 상대경로 `/api/...` (로컬 프록시용) |
