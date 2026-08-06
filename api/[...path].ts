import type { VercelRequest, VercelResponse } from '@vercel/node';

/**
 * Private HF Space 프록시.
 * 브라우저에는 HF_TOKEN을 노출하지 않고, 서버에서 Authorization 헤더를 붙인다.
 *
 * Vercel Env:
 *   HF_API_URL = https://<user>-<space>.hf.space  (끝에 / 없이)
 *   HF_TOKEN   = Hugging Face token (Read 이상)
 *
 * 프론트는 VITE_API_URL 을 비우고 동일 출처 /api/* 를 호출한다.
 */
export default async function handler(req: VercelRequest, res: VercelResponse) {
  const base = (process.env.HF_API_URL || '').replace(/\/$/, '');
  const token = process.env.HF_TOKEN || '';

  if (!base) {
    return res.status(500).json({ error: 'HF_API_URL is not configured' });
  }

  const parts = req.query.path;
  const subpath = Array.isArray(parts) ? parts.join('/') : String(parts || '');
  const target = new URL(`${base}/api/${subpath}`);

  for (const [key, value] of Object.entries(req.query)) {
    if (key === 'path' || value == null) continue;
    if (Array.isArray(value)) {
      value.forEach((v) => target.searchParams.append(key, v));
    } else {
      target.searchParams.append(key, value);
    }
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const upstream = await fetch(target.toString(), {
      method: 'GET',
      headers,
    });
    const body = await upstream.text();
    const contentType = upstream.headers.get('content-type') || 'application/json';
    res.setHeader('Content-Type', contentType);
    res.status(upstream.status).send(body);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'proxy failed';
    res.status(502).json({ error: message });
  }
}
