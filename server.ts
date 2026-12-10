import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import {
  LUNA_BRAND,
  generateCampaignHandler,
  generatePosterHandler,
  syncCatalogHandler,
} from './server/geminiHandlers.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PRODUCTION = process.env.NODE_ENV === 'production';

const app = express();
app.use(express.json({ limit: '16mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, brand: LUNA_BRAND.name });
});

app.post('/api/sync-catalog', async (req: Request, res: Response) => {
  const result = await syncCatalogHandler(req.body);
  res.status(result.status).json(result.body);
});

app.post('/api/generate-campaign', async (req: Request, res: Response) => {
  const result = await generateCampaignHandler(req.body);
  res.status(result.status).json(result.body);
});

app.post('/api/generate-poster', async (req: Request, res: Response) => {
  const result = await generatePosterHandler(req.body);
  res.status(result.status).json(result.body);
});

async function startServer() {
  if (!IS_PRODUCTION) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      const indexFile = path.resolve(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`LUNA AI Marketing & Video Studio server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
