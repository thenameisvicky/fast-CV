import type { CookieOptions, Request, Response } from 'express';
import {
  REFRESH_COOKIE,
  REFRESH_COOKIE_PATH,
  REFRESH_TOKEN_DAYS,
  SESSION_HEADER,
} from './constants';
import type { TokenResponse } from './types';

const cookieOptions = (secure: boolean): CookieOptions => ({
  httpOnly: true,
  secure,
  sameSite: 'strict',
  path: REFRESH_COOKIE_PATH,
});

export function wantsCookie(req: Request): boolean {
  return req.header(SESSION_HEADER) === 'cookie';
}

export function readRefreshCookie(req: Request): string | undefined {
  if (!wantsCookie(req)) return undefined;
  const prefix = `${REFRESH_COOKIE}=`;
  const pair = (req.headers.cookie ?? '').split('; ').find((p) => p.startsWith(prefix));
  return pair?.slice(prefix.length);
}

export function setRefreshCookie(
  req: Request,
  res: Response,
  tokens: TokenResponse,
  secure: boolean,
): TokenResponse | Omit<TokenResponse, 'refresh_token'> {
  if (!wantsCookie(req)) return tokens;
  const { refresh_token, ...body } = tokens;
  res.cookie(REFRESH_COOKIE, refresh_token, {
    ...cookieOptions(secure),
    maxAge: REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000,
  });
  return body;
}

export function clearRefreshCookie(req: Request, res: Response, secure: boolean): void {
  if (wantsCookie(req)) res.clearCookie(REFRESH_COOKIE, cookieOptions(secure));
}
