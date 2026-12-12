import type { RequestHandler, Response } from 'express';
import type { z } from 'zod';
import {
  AppError,
  ValidationError,
  type AuthFunc,
  type ControllerFunc,
  type ValidatorFunc,
} from './types';

export function writeSuccess(res: Response, status: number, body: unknown): void {
  res.status(status).json(body);
}

export function writeError(
  res: Response,
  status: number,
  code: string,
  message: string,
  fields?: Record<string, string>,
): void {
  res.status(status).json({ error: { code, message, fields } });
}

/** Maps an error to its response. It never logs: the caller logs at its own line. */
export function writeFailure(res: Response, err: unknown): void {
  if (err instanceof AppError) {
    writeError(res, err.status, err.code, err.message, err.fields);
    return;
  }
  writeError(res, 500, 'internal_error', 'unable to process request');
}

/** Runs auth, then validator, then controller. Anything thrown reaches the last-resort handler. */
export function responseHandler<T>(
  auth: AuthFunc | null,
  controller: ControllerFunc<T>,
  validator: ValidatorFunc<T>,
): RequestHandler {
  return async (req, res) => {
    if (auth) await auth(req);
    const payload = validator(req);
    await controller(req, res, payload);
  };
}

export function validate<S extends z.ZodType>(
  schema: S,
  input: unknown,
  message: string,
): z.infer<S> {
  const result = schema.safeParse(input ?? {});
  if (result.success) return result.data;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) fields[issue.path.join('.') || 'body'] ??= issue.message;
  throw new ValidationError(message, fields);
}
