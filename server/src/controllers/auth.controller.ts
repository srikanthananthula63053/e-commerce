import type { Request, Response } from 'express';
import * as authService from '../services/auth.service';
import { success } from '../utils/apiResponse';
import { env } from '../config/env';
import {
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH,
  REFRESH_TOKEN_TTL_MS,
} from '../config/constants';
import { AppError } from '../utils/AppError';

const cookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: REFRESH_COOKIE_PATH,
};

function setRefreshCookie(res: Response, token: string): void {
  res.cookie(REFRESH_COOKIE_NAME, token, { ...cookieOptions, maxAge: REFRESH_TOKEN_TTL_MS });
}

function clearRefreshCookie(res: Response): void {
  res.clearCookie(REFRESH_COOKIE_NAME, cookieOptions);
}

export async function register(req: Request, res: Response): Promise<void> {
  const result = await authService.register(req.body);
  setRefreshCookie(res, result.refreshToken);
  res.status(201).json(success({ user: result.user, accessToken: result.accessToken }));
}

export async function login(req: Request, res: Response): Promise<void> {
  const result = await authService.login(req.body);
  setRefreshCookie(res, result.refreshToken);
  res.json(success({ user: result.user, accessToken: result.accessToken }));
}

export async function refresh(req: Request, res: Response): Promise<void> {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];

  if (!rawToken) {
    throw new AppError(401, 'MISSING_REFRESH_TOKEN', 'No refresh token was provided');
  }

  const result = await authService.refresh(rawToken);
  setRefreshCookie(res, result.refreshToken);
  res.json(success({ user: result.user, accessToken: result.accessToken }));
}

export async function logout(req: Request, res: Response): Promise<void> {
  const rawToken = req.cookies?.[REFRESH_COOKIE_NAME];
  await authService.logout(rawToken);
  clearRefreshCookie(res);
  res.json(success({ message: 'Logged out' }));
}

export async function me(req: Request, res: Response): Promise<void> {
  const user = await authService.me(req.user!.id);
  res.json(success({ user }));
}

export async function forgotPassword(req: Request, res: Response): Promise<void> {
  const result = await authService.forgotPassword(req.body.email);
  res.json(success(result));
}

export async function resetPassword(req: Request, res: Response): Promise<void> {
  const result = await authService.resetPassword(req.body);
  res.json(success(result));
}
