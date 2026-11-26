import { Request, Response } from 'express';
import { applicationUseCase } from '../../Infrastructure/container';
import { AppError } from '../../Application/errors/AppError';
import { ApplicationRecord } from '../../Domain/types/Application';

function handleError(res: Response, err: unknown): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
  } else {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
}

const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined);
const int = (v: unknown): number | undefined => {
  const n = Number(str(v));
  return Number.isInteger(n) && n > 0 ? n : undefined;
};
const iso = (d: Date | null) => (d ? d.toISOString() : null);

function toJson(a: ApplicationRecord) {
  return {
    ...a,
    appliedAt: a.appliedAt.toISOString(),
    dateApproved: iso(a.dateApproved),
    dateRealized: iso(a.dateRealized),
    experienceStartDate: iso(a.experienceStartDate),
    experienceEndDate: iso(a.experienceEndDate),
    assignedAt: iso(a.assignedAt),
  };
}

function options(req: Request) {
  return {
    search: str(req.query['search']),
    status: str(req.query['status']),
    product: str(req.query['product']),
    country: str(req.query['country']),
    lc: str(req.query['lc']),
    project: str(req.query['project']),
    approvedFrom: str(req.query['approvedFrom']),
    approvedTo: str(req.query['approvedTo']),
    page: int(req.query['page']),
    pageSize: int(req.query['pageSize']),
  };
}

export class ApplicationController {
  // GET /applications/:code
  static async applicants(req: Request, res: Response): Promise<void> {
    try {
      const page = await applicationUseCase.listApplicants(req.user!, String(req.params['code']), options(req));
      res.json({ ...page, data: page.data.map(toJson) });
    } catch (err) {
      handleError(res, err);
    }
  }

  // GET /applications/:code/approved
  static async approved(req: Request, res: Response): Promise<void> {
    try {
      const page = await applicationUseCase.listApproved(req.user!, String(req.params['code']), options(req));
      res.json({ ...page, data: page.data.map(toJson) });
    } catch (err) {
      handleError(res, err);
    }
  }

  // GET /applications/:code/mine
  static async mine(req: Request, res: Response): Promise<void> {
    try {
      const page = await applicationUseCase.listMine(req.user!, String(req.params['code']), options(req));
      res.json({ ...page, data: page.data.map(toJson) });
    } catch (err) {
      handleError(res, err);
    }
  }

  // PATCH /applications/item/:id/tracking  { contacted?, processGroup?, …, notes? }
  static async tracking(req: Request, res: Response): Promise<void> {
    try {
      const b = (req.body ?? {}) as Record<string, unknown>;
      const keys = ['contacted', 'processGroup', 'moralInterview', 'technicalInterview', 'task', 'introVideo', 'notes'];
      const changes = Object.fromEntries(keys.filter((k) => k in b).map((k) => [k, b[k]]));
      res.json(toJson(await applicationUseCase.updateTracking(req.user!, String(req.params['id']), changes)));
    } catch (err) {
      handleError(res, err);
    }
  }

  // GET /applications/:code/options?page=applicants|approved
  static async options(req: Request, res: Response): Promise<void> {
    try {
      const page = req.query['page'] === 'approved' ? 'approved' : 'applicants';
      res.json(await applicationUseCase.filterOptions(req.user!, String(req.params['code']), page));
    } catch (err) {
      handleError(res, err);
    }
  }

  // PUT /applications/item/:id/member  { memberId | null }
  static async assign(req: Request, res: Response): Promise<void> {
    try {
      const memberId = typeof req.body?.memberId === 'string' && req.body.memberId ? req.body.memberId : null;
      res.json(toJson(await applicationUseCase.assignMember(req.user!, String(req.params['id']), memberId)));
    } catch (err) {
      handleError(res, err);
    }
  }

  // GET /applications/item/:id/comments
  static async comments(req: Request, res: Response): Promise<void> {
    try {
      const list = await applicationUseCase.listComments(req.user!, String(req.params['id']));
      res.json({ data: list.map((c) => ({ ...c, createdAt: c.createdAt.toISOString() })) });
    } catch (err) {
      handleError(res, err);
    }
  }

  // POST /applications/item/:id/comments  { body }
  static async addComment(req: Request, res: Response): Promise<void> {
    try {
      const body = typeof req.body?.body === 'string' ? req.body.body.slice(0, 2000) : '';
      const c = await applicationUseCase.addComment(req.user!, String(req.params['id']), body);
      res.status(201).json({ ...c, createdAt: c.createdAt.toISOString() });
    } catch (err) {
      handleError(res, err);
    }
  }
}
