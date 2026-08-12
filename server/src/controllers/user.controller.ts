import type { Request, Response } from 'express';
import * as userService from '../services/user.service';
import { success } from '../utils/apiResponse';

export async function list(req: Request, res: Response): Promise<void> {
  const search = typeof req.query.search === 'string' ? req.query.search : undefined;
  const users = await userService.listUsers(search);
  res.json(success({ users }));
}

export async function setActive(req: Request, res: Response): Promise<void> {
  const user = await userService.setUserActive(req.user!.id, req.params.id, req.body.isActive);
  res.json(success({ user }));
}
