import type { UserModel } from '../generated/prisma/models';

export interface PublicUser {
  id: string;
  email: string;
  name: string;
  role: UserModel['role'];
  isActive: boolean;
  createdAt: Date;
}

export function toPublicUser(user: UserModel): PublicUser {
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    isActive: user.isActive,
    createdAt: user.createdAt,
  };
}
