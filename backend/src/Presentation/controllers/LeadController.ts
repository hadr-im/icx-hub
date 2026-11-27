import { Request, Response } from 'express';
import { leadUseCase } from '../../Infrastructure/container';
import { AppError } from '../../Application/errors/AppError';
import { LeadField, LeadStatus } from '../../Domain/enums/Lead';

function handleError(res: Response, err: unknown): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
  } else {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
}

const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v : undefined);
const int = (v: unknown): number | undefined => {
  const n = Number(str(v));
  return Number.isInteger(n) && n > 0 ? n : undefined;
};
const oneOf = <T extends string>(values: Record<string, T>, v: unknown): T | undefined => {
  const s = str(v);
  return s && (Object.values(values) as string[]).includes(s) ? (s as T) : undefined;
};

/*
  Thin HTTP adapter for the CRM. Every rule — who may see, edit or validate,
  what locks, what fills itself in — is in LeadUseCase and LeadAccessPolicy.
*/
export class LeadController {
  // GET /leads/mine
  static async listMine(req: Request, res: Response): Promise<void> {
    try {
      const q = req.query;
      const validated = q['validated'] === 'true' ? true : q['validated'] === 'false' ? false : undefined;
      const result = await leadUseCase.listMine(req.user!, {
        search: str(q['search']),
        status: oneOf(LeadStatus, q['status']),
        field: oneOf(LeadField, q['field']),
        validated,
        address: str(q['address']),
        page: int(q['page']),
        pageSize: int(q['pageSize']),
      });
      res.status(200).json(result);
    } catch (err) {
      handleError(res, err);
    }
  }

  // GET /leads/department/:code
  static async listDepartment(req: Request, res: Response): Promise<void> {
    try {
      const q = req.query;
      const validated = q['validated'] === 'true' ? true : q['validated'] === 'false' ? false : undefined;
      const result = await leadUseCase.listDepartment(req.user!, String(req.params['code']), {
        search: str(q['search']),
        status: oneOf(LeadStatus, q['status']),
        field: oneOf(LeadField, q['field']),
        validated,
        address: str(q['address']),
        ownerId: str(q['ownerId']),
        ownerLeft: q['ownerLeft'] === 'true' || undefined,
        page: int(q['page']),
        pageSize: int(q['pageSize']),
      });
      res.status(200).json(result);
    } catch (err) {
      handleError(res, err);
    }
  }

  // GET /leads/department/:code/owners
  static async listOwners(req: Request, res: Response): Promise<void> {
    try {
      const owners = await leadUseCase.listOwners(req.user!, String(req.params['code']));
      res.status(200).json({ data: owners });
    } catch (err) {
      handleError(res, err);
    }
  }

  // PUT /leads/:id/owner
  static async reassign(req: Request, res: Response): Promise<void> {
    try {
      res.status(200).json(await leadUseCase.reassign(req.user!, String(req.params['id']), req.body));
    } catch (err) {
      handleError(res, err);
    }
  }

  // POST /leads/reassign
  static async reassignMany(req: Request, res: Response): Promise<void> {
    try {
      res.status(200).json(await leadUseCase.reassignMany(req.user!, req.body));
    } catch (err) {
      handleError(res, err);
    }
  }

  // DELETE /leads/:id
  static async delete(req: Request, res: Response): Promise<void> {
    try {
      await leadUseCase.delete(req.user!, String(req.params['id']));
      res.status(204).end();
    } catch (err) {
      handleError(res, err);
    }
  }

  // POST /leads
  static async create(req: Request, res: Response): Promise<void> {
    try {
      const lead = await leadUseCase.create(req.user!, req.body);
      res.status(201).json(lead);
    } catch (err) {
      handleError(res, err);
    }
  }

  // POST /leads/duplicate-check
  static async checkDuplicates(req: Request, res: Response): Promise<void> {
    try {
      res.status(200).json(await leadUseCase.checkDuplicates(req.user!, req.body));
    } catch (err) {
      handleError(res, err);
    }
  }

  // GET /leads/:id
  static async get(req: Request, res: Response): Promise<void> {
    try {
      res.status(200).json(await leadUseCase.get(req.user!, String(req.params['id'])));
    } catch (err) {
      handleError(res, err);
    }
  }

  // PATCH /leads/:id
  static async update(req: Request, res: Response): Promise<void> {
    try {
      res.status(200).json(await leadUseCase.update(req.user!, String(req.params['id']), req.body));
    } catch (err) {
      handleError(res, err);
    }
  }

  // PUT /leads/:id/validation
  static async setValidation(req: Request, res: Response): Promise<void> {
    try {
      const lead = await leadUseCase.setValidation(req.user!, String(req.params['id']), req.body.validated);
      res.status(200).json(lead);
    } catch (err) {
      handleError(res, err);
    }
  }

  // GET /leads/:id/comments
  static async listComments(req: Request, res: Response): Promise<void> {
    try {
      const comments = await leadUseCase.listComments(req.user!, String(req.params['id']));
      res.status(200).json({ data: comments });
    } catch (err) {
      handleError(res, err);
    }
  }

  // POST /leads/:id/comments
  static async addComment(req: Request, res: Response): Promise<void> {
    try {
      const comment = await leadUseCase.addComment(req.user!, String(req.params['id']), req.body);
      res.status(201).json(comment);
    } catch (err) {
      handleError(res, err);
    }
  }
}
