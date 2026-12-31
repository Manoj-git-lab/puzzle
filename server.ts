import express, { type Request, type Response } from 'express';
import { getApp, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { verifyRunChain, type ServerRouteSubmission } from './src/game/verifyOrder.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Read public Firebase project ID for stateless ID token verification (no IAM required).
function readProjectId(): string {
  if (typeof process.env.FIREBASE_PROJECT_ID === 'string' && process.env.FIREBASE_PROJECT_ID.trim()) {
    return process.env.FIREBASE_PROJECT_ID.trim();
  }
  try {
    const raw = fs.readFileSync(path.join(__dirname, 'firebase-applet-config.json'), 'utf8');
    const parsed = JSON.parse(raw) as { projectId?: string };
    return typeof parsed.projectId === 'string' ? parsed.projectId : '';
  } catch {
    return '';
  }
}

const projectId = readProjectId();
const adminApp = getApps().length
  ? getApp()
  : initializeApp(projectId ? { projectId } : undefined);
const adminAuth = getAuth(adminApp);

async function verifyCallerToken(req: Request): Promise<{ uid: string; emailVerified: boolean } | null> {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length).trim();
  if (!token) return null;
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    return { uid: decoded.uid, emailVerified: Boolean(decoded.email_verified) };
  } catch {
    return null;
  }
}

async function startServer() {
  const app = express();
  const isProd = process.env.NODE_ENV === 'production';

  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '128kb' }));

  const RATE_WINDOW_MS = 60_000;
  const RATE_MAX_REQUESTS = 60;
  const rateBuckets = new Map<string, { count: number; resetAt: number }>();

  function isRateLimited(ip: string): boolean {
    const now = Date.now();
    if (rateBuckets.size > 500) {
      for (const [key, bucket] of rateBuckets.entries()) {
        if (bucket.resetAt <= now) rateBuckets.delete(key);
      }
    }
    const existing = rateBuckets.get(ip);
    if (!existing || existing.resetAt <= now) {
      rateBuckets.set(ip, { count: 1, resetAt: now + RATE_WINDOW_MS });
      return false;
    }
    existing.count += 1;
    return existing.count > RATE_MAX_REQUESTS;
  }

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  // Server-side route validation & score recalculation for both live completions and guest migration.
  app.post('/api/verify-routes', async (req: Request, res: Response) => {
    const clientIp = req.ip || req.socket.remoteAddress || 'unknown';
    if (isRateLimited(clientIp)) {
      res.status(429).json({ error: 'Too many requests. Please wait a moment and try again.' });
      return;
    }

    const caller = await verifyCallerToken(req);
    if (!caller) {
      res.status(401).json({ error: 'Please sign in to verify routes.' });
      return;
    }

    const rawRuns = (req.body as { runs?: unknown })?.runs;
    if (!Array.isArray(rawRuns) || rawRuns.length === 0 || rawRuns.length > 100) {
      res.status(400).json({ error: 'Provide between 1 and 100 puzzle runs to verify.' });
      return;
    }

    const hasInvalidEntry = rawRuns.some(
      (entry) =>
        !entry ||
        typeof entry !== 'object' ||
        Array.isArray(entry) ||
        typeof (entry as { levelId?: unknown }).levelId !== 'string' ||
        (entry as { levelId: string }).levelId.trim().length === 0
    );
    if (hasInvalidEntry) {
      res.status(400).json({ error: 'Each puzzle run must be an object with a valid levelId.' });
      return;
    }

    const { verifiedRuns, rejected, unlockedLevelNumbers } = verifyRunChain(
      rawRuns as ServerRouteSubmission[]
    );

    res.json({
      uid: caller.uid,
      emailVerified: caller.emailVerified,
      verifiedRuns,
      rejected,
      unlockedLevelNumbers,
    });
  });

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
        watch: null,
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get(/.*/, (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`RouteRiddle server running on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start RouteRiddle server:', err);
  process.exit(1);
});
