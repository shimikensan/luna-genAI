import type { IncomingMessage, ServerResponse } from 'http';
import { generateCampaignHandler } from '../server/geminiHandlers.js';

interface VercelRequest extends IncomingMessage {
  method?: string;
  body?: unknown;
}

interface VercelResponse extends ServerResponse {
  status(code: number): VercelResponse;
  json(body: unknown): void;
}

export const config = {
  api: {
    bodyParser: {
      sizeLimit: '16mb',
    },
  },
};

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed' });
    return;
  }

  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      res.status(400).json({ error: 'Dữ liệu gửi lên không đúng định dạng JSON.' });
      return;
    }
  }

  const result = await generateCampaignHandler(body);
  res.status(result.status).json(result.body);
}
