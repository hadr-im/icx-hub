import { Router } from 'express';
import { DashboardController } from '../controllers/DashboardController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

/**
 * @openapi
 * tags:
 *   name: Dashboards
 *   description: My, Team/Global and BD dashboards (spec §10)
 * /dashboard/me:
 *   get:
 *     tags: [Dashboards]
 *     summary: The caller's own figures
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: from, schema: { type: string, example: '2026-11-01' } }
 *       - { in: query, name: to, schema: { type: string, example: '2026-11-30' } }
 * /dashboard/department/{code}:
 *   get:
 *     tags: [Dashboards]
 *     summary: A department's figures and member leaderboard, or one member's with ownerId
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: code, required: true, schema: { type: string, enum: [igv, igt] } }
 *       - { in: query, name: ownerId, schema: { type: string } }
 *       - { in: query, name: from, schema: { type: string } }
 *       - { in: query, name: to, schema: { type: string } }
 * /dashboard/bd:
 *   get:
 *     tags: [Dashboards]
 *     summary: Validation queue and throughput, status and closing breakdowns (BD, LCP, Admin)
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: department, schema: { type: string, enum: [igv, igt] } }
 *       - { in: query, name: from, schema: { type: string } }
 *       - { in: query, name: to, schema: { type: string } }
 */
router.get('/me', authMiddleware, DashboardController.mine);
router.get('/department/:code', authMiddleware, DashboardController.department);
router.get('/bd', authMiddleware, DashboardController.bd);

export default router;
