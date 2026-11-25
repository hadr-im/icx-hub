import { UserRole } from '../Domain/enums/UserRole';

/*
  Extends Express's Request so `req.user` is typed once the auth middleware
  has run. Passport reads Express.User for OAuth as well.
*/
declare global {
  namespace Express {
    interface User {
      id: string;
      role: UserRole;
      departmentId: string | null;
    }
  }
}

export {};
