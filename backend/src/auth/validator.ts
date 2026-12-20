import type { Request } from 'express';
import { z } from 'zod';
import { validate } from '../infrastructure/http/responseHandler';
import { MAX_PASSWORD_LENGTH, MIN_PASSWORD_LENGTH } from './constants';
import type { LoginRequest, RefreshRequest, SignupRequest, SsoRequest } from './types';

const email = z.string().trim().toLowerCase().pipe(z.email('email is invalid'));
const password = z
  .string('password is required')
  .max(MAX_PASSWORD_LENGTH, `password must be at most ${MAX_PASSWORD_LENGTH} characters`);

export class AuthValidator {
  signup = (req: Request): SignupRequest =>
    validate(
      z.object({
        email,
        password: password.min(
          MIN_PASSWORD_LENGTH,
          `password must be at least ${MIN_PASSWORD_LENGTH} characters`,
        ),
        full_name: z.string().trim().max(200).optional(),
      }),
      req.body,
      'invalid signup payload',
    );

  login = (req: Request): LoginRequest =>
    validate(z.object({ email, password }), req.body, 'invalid login payload');

  sso = (req: Request): SsoRequest =>
    validate(
      z.object({
        provider: z.enum(['google', 'github'], 'provider must be google or github'),
        code: z.string().min(1).max(2000),
        code_verifier: z.string().min(43).max(128),
        redirect_uri: z.url().max(2000),
        nonce: z.string().min(8).max(200).optional(),
      }),
      req.body,
      'invalid sso payload',
    );

  refresh = (req: Request): RefreshRequest =>
    validate(
      z.object({ refresh_token: z.string().min(1).max(200).optional() }),
      req.body ?? {},
      'invalid refresh payload',
    );

  none = (_req: Request): void => undefined;
}
