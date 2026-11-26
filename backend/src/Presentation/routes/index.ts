import { Router } from 'express';
import authRoutes from './auth.routes';
import usersRoutes from './users.routes';
import departmentsRoutes from './departments.routes';
import leadsRoutes from './leads.routes';

const router = Router();

router.get('/health', (_req, res) => res.json({ status: 'ok', app: 'icx-hub' }));

router.use('/auth', authRoutes);
router.use('/users', usersRoutes);
router.use('/departments', departmentsRoutes);
router.use('/leads', leadsRoutes);

export default router;
