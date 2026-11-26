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
 * /applications/{code}/manual:
 *   get:
 *     tags: [Applications]
 *     summary: Manual applicants (offline process) — waiting, or linked with ?linked=true
 *     security: [{ bearerAuth: [] }]
 *   post:
 *     tags: [Applications]
 *     summary: Add a manual applicant (TL / VP of the department, LCP, Admin)
 *     security: [{ bearerAuth: [] }]
 * /applications/item/{id}/manual:
 *   patch:
 *     tags: [Applications]
 *     summary: Edit a manual applicant
 *     security: [{ bearerAuth: [] }]
 *   delete:
 *     tags: [Applications]
 *     summary: Delete a manual applicant (only while not linked)
 *     security: [{ bearerAuth: [] }]
 * /applications/item/{id}/link-candidates:
 *   get:
 *     tags: [Applications]
 *     summary: Manual applicants that can be linked to this EXPA applicant, by name
 * /applications/{code}/linkable:
 *   get:
 *     tags: [Applications]
 *     summary: EXPA applicants with no manual applicant linked yet, by name (?search=)
 *     security: [{ bearerAuth: [] }]
 * /applications/item/{id}/link:
 *   post:
 *     tags: [Applications]
 *     summary: Link a manual applicant ({ manualId }) — its member and tracking replace this one's
 *     security: [{ bearerAuth: [] }]
 *   delete:
 *     tags: [Applications]
 *     summary: Unlink — restores this applicant's own member and tracking
 *     security: [{ bearerAuth: [] }]
 * /applications/{code}/mine:
 *   get:
 *     tags: [Applications]
 *     summary: My Applicants — applicants assigned to the caller, until approval
 *     security: [{ bearerAuth: [] }]
 * /applications/item/{id}/tracking:
 *   patch:
 *     tags: [Applications]
 *     summary: Tracking by the assigned member (contacted, processGroup, moralInterview, technicalInterview·GT, task·GT, introVideo·GV, notes)
 *     security: [{ bearerAuth: [] }]
 * /applications/item/{id}/member:
 *   put:
 *     tags: [Applications]
 *     summary: Assign the member who follows an applicant or approved EP (TL / VP of the department, LCP, Admin)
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
router.patch('/item/:id/manual', authMiddleware, ApplicationController.updateManual);
router.delete('/item/:id/manual', authMiddleware, ApplicationController.deleteManual);
router.get('/item/:id/link-candidates', authMiddleware, ApplicationController.linkCandidates);
router.post('/item/:id/link', authMiddleware, ApplicationController.link);
router.delete('/item/:id/link', authMiddleware, ApplicationController.unlink);
router.patch('/item/:id/tracking', authMiddleware, ApplicationController.tracking);
router.get('/item/:id/comments', authMiddleware, ApplicationController.comments);
router.post('/item/:id/comments', authMiddleware, ApplicationController.addComment);
router.get('/:code/approved', authMiddleware, ApplicationController.approved);
router.get('/:code/options', authMiddleware, ApplicationController.options);
router.get('/:code/mine', authMiddleware, ApplicationController.mine);
router.get('/:code/manual', authMiddleware, ApplicationController.listManual);
router.get('/:code/linkable', authMiddleware, ApplicationController.linkable);
router.post('/:code/manual', authMiddleware, ApplicationController.createManual);
router.get('/:code', authMiddleware, ApplicationController.applicants);

export default router;
