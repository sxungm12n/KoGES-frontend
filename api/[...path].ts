import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * Private HF Space 프록시 (/api/* → HF Space /api/*).
 *
 * Vercel Env:
 *   HF_API_URL = https://<user>-<space>.hf.space  (끝에 / 또는 /api 없이)
 *   HF_TOKEN   = Hugging Face token (Read 이상)
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  let base = (process.env.HF_API_URL || '').trim().replace(/\/$/, '');
  if (base.toLowerCase().endsWith('/api')) {
    base = base.slice(0, -4);
  }
  const token = (process.env.HF_TOKEN || '').trim();

  if (!base) {
    return res.status(500).json({ error: 'HF_API_URL is not configured' });
  }

  const incoming = new URL(req.url || '/', `https://${req.headers.host || 'localhost'}`);
  let pathname = incoming.pathname;

  // Vercel catch-all: req.url 이 /api/xxx 또는 /xxx(함수 상대) 둘 다일 수 있음
  const parts = req.query.path;
  if (parts) {
    const sub = Array.isArray(parts) ? parts.join('/') : String(parts);
    pathname = `/api/${sub.replace(/^\/+/, '')}`;
  } else if (!pathname.startsWith('/api/')) {
    pathname = `/api${pathname.startsWith('/') ? pathname : `/${pathname}`}`;
  }

  if (!pathname.startsWith('/api/') || pathname === '/api/') {
    return res.status(400).json({
      error: 'invalid api path',
      pathname,
      url: req.url,
      query: req.query,
    });
  }

  const target = new URL(`${base}${pathname}`);
  incoming.searchParams.forEach((value, key) => {
    if (key === 'path') return;
    target.searchParams.append(key, value);
  });

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const targetLabel = `${target.origin}${target.pathname}`;

  try {
    const upstream = await fetch(target.toString(), { method: 'GET', headers });
    const body = await upstream.text();
    const contentType = upstream.headers.get('content-type') || 'application/json';
    res.setHeader('Content-Type', contentType);
    res.setHeader('X-Proxy-Target', targetLabel);

    // 업스트림 404/에러를 그대로 두면 원인 파악이 어려워, JSON이면 메타를 덧붙임
    if (upstream.status === 404 && contentType.includes('application/json')) {
      try {
        const parsed = JSON.parse(body);
        return res.status(404).json({
          ...parsed,
          proxy_target: targetLabel,
          hint: 'HF_API_URL 끝에 /api 를 넣지 마세요. Space가 Private이면 HF_TOKEN도 필요합니다.',
        });
      } catch {
        /* fall through */
      }
    }

    res.status(upstream.status).send(body);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'proxy failed';
    res.status(502).json({ error: message, proxy_target: targetLabel });
  }
}
