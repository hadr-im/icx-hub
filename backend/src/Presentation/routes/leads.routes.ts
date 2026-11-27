import { Router } from 'express';
import { LeadController } from '../controllers/LeadController';
import { authMiddleware } from '../middlewares/authMiddleware';
import { validateDto } from '../middlewares/validate';
import {
  AddCommentDto,
  CreateLeadDto,
  DuplicateCheckDto,
  ReassignLeadsDto,
  ReassignLeadDto,
  SetValidationDto,
  UpdateLeadDto,
} from '../../Application/dtos/lead/LeadDtos';

const router = Router();

/*
  No role middleware here on purpose: who may do what with a lead depends on
  the lead (its owner, its department), so every check is made in
  LeadAccessPolicy once the lead is loaded.
*/

/**
 * @openapi
 * tags:
 *   name: Leads
 *   description: The CRM
 */

/**
 * @openapi
 * /leads/mine:
 *   get:
 *     tags: [Leads]
 *     summary: The caller's own CRM, newest first
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: query, name: search, schema: { type: string } }
 *       - { in: query, name: status, schema: { type: string } }
 *       - { in: query, name: field, schema: { type: string } }
 *       - { in: query, name: validated, schema: { type: string, enum: ['true', 'false'] } }
 *       - { in: query, name: page, schema: { type: integer } }
 *       - { in: query, name: pageSize, schema: { type: integer } }
 */
router.get('/mine', authMiddleware, LeadController.listMine);

/**
 * @openapi
 * /leads/department/{code}:
 *   get:
 *     tags: [Leads]
 *     summary: A department's CRM (igv | igt)
 *     description: Its team leaders and VP, BD, the LCP and the Admin.
 *     security: [{ bearerAuth: [] }]
 *     parameters:
 *       - { in: path, name: code, required: true, schema: { type: string, enum: [igv, igt] } }
 *       - { in: query, name: ownerId, schema: { type: string } }
 *       - { in: query, name: ownerLeft, schema: { type: string, enum: ['true'] } }
 *       - { in: query, name: search, schema: { type: string } }
 *       - { in: query, name: status, schema: { type: string } }
 *       - { in: query, name: field, schema: { type: string } }
 *       - { in: query, name: validated, schema: { type: string, enum: ['true', 'false'] } }
 * /leads/department/{code}/owners:
 *   get:
 *     tags: [Leads]
 *     summary: Everyone owning leads in the department, leavers included
 *     security: [{ bearerAuth: [] }]
 */
router.get('/department/:code', authMiddleware, LeadController.listDepartment);
router.get('/department/:code/owners', authMiddleware, LeadController.listOwners);

/**
 * @openapi
 * /leads/duplicate-check:
 *   post:
 *     tags: [Leads]
 *     summary: What the Add dialog asks before saving
 *     description: |
 *       `contacts` — leads already holding one of these phones or emails (a warning: the save may go ahead).
 *       `similar` — leads with the same or a close name (a warning too).
 *     security: [{ bearerAuth: [] }]
 */
router.post('/duplicate-check', authMiddleware, validateDto(DuplicateCheckDto), LeadController.checkDuplicates);

/**
 * @openapi
 * /leads/reassign:
 *   post:
 *     tags: [Leads]
 *     summary: Reassign several of a leaver's leads to one person (department TL or VP)
 *     description: "`{ leadIds: string[], toOwnerId }`"
 *     security: [{ bearerAuth: [] }]
 */
router.post('/reassign', authMiddleware, validateDto(ReassignLeadsDto), LeadController.reassignMany);

/**
 * @openapi
 * /leads:
 *   post:
 *     tags: [Leads]
 *     summary: Add a lead to the caller's CRM
 *     security: [{ bearerAuth: [] }]
 *     responses:
 *       201: { description: Created }
 *       409: { description: A phone or email already belongs to another lead }
 */
router.post('/', authMiddleware, validateDto(CreateLeadDto), LeadController.create);

/**
 * @openapi
 * /leads/{id}:
 *   get:
 *     tags: [Leads]
 *     summary: One lead, with what the caller may do with it
 *     security: [{ bearerAuth: [] }]
 *   patch:
 *     tags: [Leads]
 *     summary: Edit a lead (owner only; tracking fields only once validated)
 *     security: [{ bearerAuth: [] }]
 */
router.get('/:id', authMiddleware, LeadController.get);
router.patch('/:id', authMiddleware, validateDto(UpdateLeadDto), LeadController.update);

/**
 * @openapi
 * /leads/{id}:
 *   delete:
 *     tags: [Leads]
 *     summary: Delete a lead (owner only, only while unvalidated)
 *     security: [{ bearerAuth: [] }]
 * /leads/{id}/owner:
 *   put:
 *     tags: [Leads]
 *     summary: Reassign a lead whose owner has left (department TL or VP)
 *     description: "`allOfOwner: true` moves every lead the leaver had in the department."
 *     security: [{ bearerAuth: [] }]
 */
router.delete('/:id', authMiddleware, LeadController.delete);
router.put('/:id/owner', authMiddleware, validateDto(ReassignLeadDto), LeadController.reassign);

/**
 * @openapi
 * /leads/{id}/validation:
 *   put:
 *     tags: [Leads]
 *     summary: Validate or un-validate a lead (BD, the department VP, the LCP)
 *     security: [{ bearerAuth: [] }]
 */
router.put('/:id/validation', authMiddleware, validateDto(SetValidationDto), LeadController.setValidation);

/**
 * @openapi
 * /leads/{id}/comments:
 *   get:
 *     tags: [Leads]
 *     summary: Comments on a lead, oldest first
 *     security: [{ bearerAuth: [] }]
 *   post:
 *     tags: [Leads]
 *     summary: Comment on a lead
 *     security: [{ bearerAuth: [] }]
 */
router.get('/:id/comments', authMiddleware, LeadController.listComments);
router.post('/:id/comments', authMiddleware, validateDto(AddCommentDto), LeadController.addComment);

export default router;
