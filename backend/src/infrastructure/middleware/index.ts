import type { Request } from 'express';

/** Whether the auth middleware put a signed-in user (the principal) on this request. */
export function isAuthenticated(req: Request): boolean {
  return Boolean(req.user?.id);
}
