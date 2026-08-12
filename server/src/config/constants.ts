export const API_VERSION = 'v1';
export const API_PREFIX = `/api/${API_VERSION}`;

export const ACCESS_TOKEN_TTL = '15m';
export const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days
export const PASSWORD_RESET_TTL_MS = 60 * 60 * 1000; // 1 hour

export const REFRESH_COOKIE_NAME = 'refreshToken';
export const REFRESH_COOKIE_PATH = `${API_PREFIX}/auth`;

export const CART_COOKIE_NAME = 'cartToken';
export const CART_COOKIE_PATH = `${API_PREFIX}`;
export const GUEST_CART_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days
