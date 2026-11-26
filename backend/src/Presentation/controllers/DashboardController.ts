import { Request, Response } from 'express';
import { dashboardUseCase } from '../../Infrastructure/container';
import { AppError } from '../../Application/errors/AppError';

function handleError(res: Response, err: unknown): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
  } else {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
}

const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() ? v.trim() : undefined);

export class DashboardController {
  // GET /dashboard/me?from&to
  static async mine(req: Request, res: Response): Promise<void> {
    try {
      res.json(await dashboardUseCase.mine(req.user!, { from: str(req.query['from']), to: str(req.query['to']) }));
    } catch (err) {
      handleError(res, err);
    }
  }

  // GET /dashboard/department/:code?from&to&ownerId
  static async department(req: Request, res: Response): Promise<void> {
    try {
      res.json(
        await dashboardUseCase.department(req.user!, String(req.params['code']), {
          from: str(req.query['from']),
          to: str(req.query['to']),
          ownerId: str(req.query['ownerId']),
        }),
      );
    } catch (err) {
      handleError(res, err);
    }
  }

  // GET /dashboard/bd?from&to&department
  static async bd(req: Request, res: Response): Promise<void> {
    try {
      res.json(
        await dashboardUseCase.bd(req.user!, {
          from: str(req.query['from']),
          to: str(req.query['to']),
          department: str(req.query['department']),
        }),
      );
    } catch (err) {
      handleError(res, err);
    }
  }
}
