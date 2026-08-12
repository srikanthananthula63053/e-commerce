import type { Role } from '../../generated/prisma/enums';
import type { CartModel } from '../../generated/prisma/models';

declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        role: Role;
      };
      cart?: CartModel;
    }
  }
}

export {};
