import { Request, Response } from 'express';
import { departmentUseCase } from '../../Infrastructure/container';
import { AppError } from '../../Application/errors/AppError';

function handleError(res: Response, err: unknown): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({ message: err.message });
  } else {
    console.error(err);
    res.status(500).json({ message: 'Internal server error' });
  }
}

export class DepartmentController {
  /*
    GET /departments/:id/members

    Active people in a department. Who may ask about which department is
    decided in DepartmentUseCase, not here.
  */
  static async getMembers(req: Request, res: Response): Promise<void> {
    try {
      const members = await departmentUseCase.getMembers(req.user!, String(req.params['id']));
      res.status(200).json({ data: members, count: members.length });
    } catch (err) {
      handleError(res, err);
    }
  }
}
