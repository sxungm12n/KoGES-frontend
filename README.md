# KoGES-frontend

KoGES 코호트 코드북 검색 UI (React + Vite). Vercel 에 배포되고, 검색 API 는 Vercel 서버리스 프록시(`api/[...path].ts`)를 거쳐
Hugging Face **Private** Space 를 호출합니다.

| 레포 | 역할 |
|------|------|
| **KoGES-frontend** | UI (Vercel) — https://ko-ge-smart.vercel.app |
| [KoGES-backend](https://github.com/sxungm12n/KoGES-backend) | 검색 API (HF Space) |
| [KoGES-test](https://github.com/sxungm12n/KoGES-test) | API 테스트 · 검색 품질 평가 · BGE 평가 환경 |

> 2026-12 정리: `KoGESmart` 를 이 레포로 이름을 바꿨습니다. 코드가 같던 `KogesService-frontend` 는 여기로 합쳤습니다.

## 배포

Vercel 프로젝트 `ko-ge-smart` 가 이 레포에 GitHub 연동되어 있어 **`main` push 마다 자동으로 프로덕션 배포**됩니다.
(예전 GitHub Actions 배포 워크플로는 `VERCEL_TOKEN` 이 없어 매번 실패했기 때문에 삭제했습니다.)

Vercel Environment Variables:

| 이름 | 값 |
|------|-----|
| `HF_API_URL` | 백엔드 Space 주소 (끝에 `/` 나 `/api` 없이). 서비스 백엔드: `https://<HF_USER>-kogesservice.hf.space` |
| `HF_TOKEN` | HF 토큰 (Read 이상) — Private Space 호출용 |
| `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | 로그인 · 평가 로그 (선택) |
| `VITE_ADMIN_EMAILS` | 관리자 화면 접근 이메일 (쉼표 구분) |
| `VITE_API_URL` | **비워 둠** (같은 출처 `/api` 프록시 사용) |

`HF_API_URL` 만 바꾸면 프론트 코드 수정 없이 붙는 백엔드를 바꿀 수 있습니다.

## 로컬

```bash
cp .env.example .env.local
npm ci
npm run dev      # /api → localhost:1032 프록시. 백엔드는 `uvicorn app:app --port 1032` 로 띄우기
npm run build
```
