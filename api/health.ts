import type { IncomingMessage, ServerResponse } from 'http';
import { LUNA_BRAND } from '../server/geminiHandlers.js';

interface VercelResponse extends ServerResponse {
  status(code: number): VercelResponse;
  json(body: unknown): void;
}

export default function handler(_req: IncomingMessage, res: VercelResponse) {
  res.status(200).json({ ok: true, brand: LUNA_BRAND.name, runtime: 'vercel' });
}
