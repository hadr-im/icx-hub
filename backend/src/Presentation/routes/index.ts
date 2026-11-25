import { Router } from 'express';

const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok', app: 'icx-hub' }));

export default router;
