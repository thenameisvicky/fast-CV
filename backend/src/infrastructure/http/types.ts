import type { NextFunction, Request, Response } from 'express';

/** Says whether the request may go on to the validator and the controller. */
export type AuthFunc = (req: Request) => boolean;

export type ValidatorFunc<T> = (req: Request) => T;

export type ControllerFunc<T> = (req: Request, res: Response, payload: T) => Promise<void> | void;

export type Middleware = (req: Request, res: Response, next: NextFunction) => void | Promise<void>;

export interface ErrorBody {
  code: string;
  message: string;
  fields?: Record<string, string>;
}

export interface ErrorResponse {
  error: ErrorBody;
}

export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
  ) {
    super(message);
    this.name = new.target.name;
  }
}

export class ValidationError extends AppError {
  constructor(message: string, fields?: Record<string, string>) {
    super(400, 'validation_error', message, fields);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message = 'authentication required', code = 'unauthorized') {
    super(401, code, message);
  }
}

export class PaymentRequiredError extends AppError {
  constructor(code: 'not_subscribed' | 'no_credits', message: string) {
    super(402, code, message);
  }
}

export class ForbiddenError extends AppError {
  constructor(message = 'forbidden', code = 'forbidden') {
    super(403, code, message);
  }
}

export class NotFoundError extends AppError {
  constructor(message = 'not found') {
    super(404, 'not_found', message);
  }
}

export class ConflictError extends AppError {
  constructor(code: string, message: string) {
    super(409, code, message);
  }
}

export class RateLimitedError extends AppError {
  constructor(message = 'too many requests') {
    super(429, 'rate_limited', message);
  }
}

export class UnavailableError extends AppError {
  constructor(message: string, code = 'managed_unavailable') {
    super(503, code, message);
  }
}
