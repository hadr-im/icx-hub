import { Router } from 'express';
import { ApplicationController } from '../controllers/ApplicationController';
import { authMiddleware } from '../middlewares/authMiddleware';

const router = Router();

/**
 * @openapi
 * tags:
 *   name: Applications
 *   description: Incoming applications from EXPA (spec §11)
 * /applications/{code}:
 *   get:
 *     tags: [Applications]
 *     summary: Applicants of a department (igv | igt), every status, newest first
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: code, required: true, schema: { type: string, enum: [igv, igt] } }
 *       - { in: query, name: search, schema: { type: string } }
 *       - { in: query, name: status, schema: { type: string } }
 *       - { in: query, name: product, schema: { type: string, enum: [GV, GTA, GTE] } }
 *       - { in: query, name: country, schema: { type: string }, description: Home MC as listed by /options }
 *       - { in: query, name: lc, schema: { type: string }, description: Home LC as listed by /options }
 *       - { in: query, name: project, schema: { type: string }, description: GV project }
 *       - { in: query, name: approvedFrom, schema: { type: string, example: '2026-11-01' } }
 *       - { in: query, name: approvedTo, schema: { type: string, example: '2026-11-30' } }
 * /applications/{code}/options:
 *   get:
 *     tags: [Applications]
 *     summary: Countries, LCs and GV projects to filter by (page=applicants|approved)
 *     security: [{ bearerAuth: [] }]
 * /applications/{code}/approved:
 *   get:
 *     tags: [Applications]
 *     summary: Approved, realized, finished and completed EPs (TL, VP, LCP, Admin)
 *     security: [{ bearerAuth: [] }]
 * /applications/item/{id}/member:
 *   put:
 *     tags: [Applications]
 *     summary: Assign the member who follows an approved EP (department TL / VP)
 *     security: [{ bearerAuth: [] }]
 * /applications/item/{id}/comments:
 *   get:
 *     tags: [Applications]
 *     summary: Comments on an approved EP
 *     security: [{ bearerAuth: [] }]
 *   post:
 *     tags: [Applications]
 *     summary: Comment on an approved EP
 *     security: [{ bearerAuth: [] }]
 */
router.put('/item/:id/member', authMiddleware, ApplicationController.assign);
router.get('/item/:id/comments', authMiddleware, ApplicationController.comments);
router.post('/item/:id/comments', authMiddleware, ApplicationController.addComment);
router.get('/:code/approved', authMiddleware, ApplicationController.approved);
router.get('/:code/options', authMiddleware, ApplicationController.options);
router.get('/:code', authMiddleware, ApplicationController.applicants);

export default router;
