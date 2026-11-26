import { NextFunction, Request, Response, Router } from 'express';
import { timingSafeEqual } from 'crypto';
import { syncApplicationsUseCase } from '../../Infrastructure/container';

/*
  Scheduled jobs, called by an external scheduler (cron-job.org) — a
  serverless host has no long-lived process to run them.

  Auth: CRON_SECRET, as `Authorization: Bearer <secret>` or `?secret=<secret>`
  for schedulers that cannot set headers. Without the variable the routes
  refuse to run rather than defaulting open.
*/
const router = Router();

function authoriseCron(req: Request, res: Response, next: NextFunction): void {
  const expected = process.env['CRON_SECRET'];
  if (!expected) {
    res.status(503).json({ error: 'CRON_SECRET is not configured' });
    return;
  }
  const header = req.get('authorization') ?? '';
  const supplied = (header.startsWith('Bearer ') ? header.slice(7) : '') || String(req.query['secret'] ?? '');
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (!supplied || a.length !== b.length || !timingSafeEqual(a, b)) {
    res.status(401).json({ error: 'Unauthorized' });
    return;
  }
  next();
}

router.use(authoriseCron);

/*
  Every 30 minutes. ?full=1 re-reads the whole season instead of starting
  from the watermark — after a restore, or to be sure nothing was missed.
*/
router.all('/sync-applications', async (req: Request, res: Response) => {
  try {
    const full = req.query['full'] === '1' || req.query['full'] === 'true';
    const result = await syncApplicationsUseCase.execute(full);
    console.log('[Cron] sync-applications', JSON.stringify(result));
    res.json({ job: 'sync-applications', ...result });
  } catch (err) {
    console.error('[Cron] sync-applications failed:', err);
    res.status(500).json({ job: 'sync-applications', error: 'Sync failed' });
  }
});

export default router;
